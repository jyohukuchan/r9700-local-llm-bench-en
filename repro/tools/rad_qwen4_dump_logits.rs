// SPDX-License-Identifier: Apache-2.0
// Full-vocab FP32 logits dumper for metaspartan/RAD Qwen4-35B-A3B (R9700 benchmark).
//
// Builds cleanly as an example of `rad-core` without modifying any tracked files
// in the upstream `metaspartan/RAD` repository.
//
// Environment variables honored (standard rad-core runtime contract):
//   RAD_KV_CACHE=f16|tq4|tq3
//   RAD_HC_Q8=0|1
//   RAD_SCREEN_LM_HEAD=0
//   ROCR_VISIBLE_DEVICES=GPU-...

use anyhow::{bail, Context, Result};
use rad_core::StandardLlm;
use serde::Deserialize;
use std::collections::BTreeSet;
use std::fs::{self, File};
use std::io::{BufWriter, Write};
use std::path::PathBuf;
use std::time::Instant;

const USAGE: &str = "\
usage: rad_qwen4_dump_logits --model MODEL_DIR --cases CASES.json --out-dir DIR
                             [--max-ctx 16384] [--q8] [--case ID]... [--help]

Reads benchmark cases.json ({\"cases\": [{\"id\": ..., \"token_ids\": [...]}]}) and writes
raw little-endian float32 full-vocab logits [N, vocab] to <DIR>/<id>.f32 plus
<DIR>/dump_manifest.json. Honors RAD_KV_CACHE (f16|tq4|tq3), RAD_HC_Q8 (0|1),
and RAD_SCREEN_LM_HEAD (0) via environment variables.";

#[derive(Debug)]
struct Args {
    model: PathBuf,
    cases: PathBuf,
    out_dir: PathBuf,
    max_ctx: usize,
    prefer_q4: bool,
    only_cases: BTreeSet<String>,
}

#[derive(Debug, Deserialize)]
struct CasesFile {
    cases: Vec<CaseSpec>,
}

#[derive(Debug, Deserialize)]
struct CaseSpec {
    id: String,
    token_ids: Vec<i32>,
}

fn parse_args() -> Result<Option<Args>> {
    let mut it = std::env::args().skip(1);
    let mut model = None;
    let mut cases = None;
    let mut out_dir = None;
    let mut max_ctx: usize = 16384;
    let mut prefer_q4 = true;
    let mut only_cases = BTreeSet::new();

    while let Some(flag) = it.next() {
        match flag.as_str() {
            "-h" | "--help" => {
                println!("{USAGE}");
                return Ok(None);
            }
            "--model" => {
                let v = it.next().context("--model needs a value")?;
                model = Some(PathBuf::from(v));
            }
            "--cases" => {
                let v = it.next().context("--cases needs a value")?;
                cases = Some(PathBuf::from(v));
            }
            "--out-dir" => {
                let v = it.next().context("--out-dir needs a value")?;
                out_dir = Some(PathBuf::from(v));
            }
            "--max-ctx" => {
                let v = it.next().context("--max-ctx needs a value")?;
                max_ctx = v.parse::<usize>().context("--max-ctx must be an integer")?;
            }
            "--q8" => {
                prefer_q4 = false;
            }
            "--q4" => {
                prefer_q4 = true;
            }
            "--case" => {
                let v = it.next().context("--case needs a value")?;
                only_cases.insert(v);
            }
            other => bail!("unknown argument: {other}\n{USAGE}"),
        }
    }

    let model = model.with_context(|| format!("--model is required\n{USAGE}"))?;
    let cases = cases.with_context(|| format!("--cases is required\n{USAGE}"))?;
    let out_dir = out_dir.with_context(|| format!("--out-dir is required\n{USAGE}"))?;
    if max_ctx == 0 {
        bail!("--max-ctx must be > 0");
    }
    Ok(Some(Args {
        model,
        cases,
        out_dir,
        max_ctx,
        prefer_q4,
        only_cases,
    }))
}

fn write_f32_row<W: Write>(writer: &mut W, logits: &[f32]) -> Result<()> {
    let mut buf = Vec::with_capacity(logits.len() * 4);
    for &v in logits {
        buf.extend_from_slice(&v.to_le_bytes());
    }
    writer.write_all(&buf)?;
    Ok(())
}

fn main() -> Result<()> {
    let Some(args) = parse_args()? else {
        return Ok(());
    };

    let cases_text = fs::read_to_string(&args.cases)
        .with_context(|| format!("read cases file {}", args.cases.display()))?;
    let cases_file: CasesFile = serde_json::from_str(&cases_text)
        .with_context(|| format!("parse cases JSON {}", args.cases.display()))?;
    let selected: Vec<&CaseSpec> = cases_file
        .cases
        .iter()
        .filter(|c| args.only_cases.is_empty() || args.only_cases.contains(&c.id))
        .collect();
    if selected.is_empty() {
        bail!("no cases selected from {}", args.cases.display());
    }

    fs::create_dir_all(&args.out_dir)
        .with_context(|| format!("create out-dir {}", args.out_dir.display()))?;

    let max_case_len = selected.iter().map(|c| c.token_ids.len()).max().unwrap_or(0);
    let effective_ctx = args.max_ctx.max(max_case_len + 64);

    let t0 = Instant::now();
    rad_hip::set_device(0)
        .map_err(|code| anyhow::anyhow!("rad_hip::set_device(0) failed with error code {code}"))?;
    let mut engine = StandardLlm::load(&args.model, effective_ctx, args.prefer_q4)
        .with_context(|| format!("load RAD model {}", args.model.display()))?;
    let vocab = engine.cfg.vocab_size;
    let kv_env = std::env::var("RAD_KV_CACHE").unwrap_or_else(|_| "f16".to_string());
    eprintln!(
        "rad_qwen4_dump_logits: loaded in {:.2}s, vocab={}, max_ctx={}, prefer_q4={}, kv_cache={}, kv_tq_bits={}",
        t0.elapsed().as_secs_f64(),
        vocab,
        effective_ctx,
        args.prefer_q4,
        kv_env,
        engine.kv_tq_bits,
    );

    let mut manifest_cases = Vec::with_capacity(selected.len());
    for cs in selected {
        if cs.token_ids.is_empty() {
            bail!("case {} has empty token_ids", cs.id);
        }
        let ct0 = Instant::now();
        let out_file = args.out_dir.join(format!("{}.f32", cs.id));
        let file = File::create(&out_file)
            .with_context(|| format!("create {}", out_file.display()))?;
        let mut writer = BufWriter::with_capacity(4 * 1024 * 1024, file);

        engine.reset();
        let _ = engine
            .prefill(&cs.token_ids[..1])
            .with_context(|| format!("prefill pos 0 for case {}", cs.id))?;
        let row0 = engine
            .copy_logits()
            .with_context(|| format!("copy_logits pos 0 for case {}", cs.id))?;
        if row0.len() != vocab {
            bail!("case {} vocab mismatch: {} != {}", cs.id, row0.len(), vocab);
        }
        write_f32_row(&mut writer, &row0)?;

        for (idx, &tok) in cs.token_ids[1..].iter().enumerate() {
            let _ = engine
                .step(tok)
                .with_context(|| format!("step pos {} for case {}", idx + 1, cs.id))?;
            let row = engine
                .copy_logits()
                .with_context(|| format!("copy_logits pos {} for case {}", idx + 1, cs.id))?;
            write_f32_row(&mut writer, &row)?;
        }
        writer.flush()?;

        let elapsed = ct0.elapsed().as_secs_f64();
        eprintln!(
            "rad_qwen4_dump_logits: case={} rows={} elapsed={:.2}s ({:.1} tok/s)",
            cs.id,
            cs.token_ids.len(),
            elapsed,
            cs.token_ids.len() as f64 / elapsed.max(1e-6),
        );
        manifest_cases.push(serde_json::json!({
            "id": cs.id,
            "file": out_file.to_string_lossy(),
            "rows": cs.token_ids.len(),
            "vocab": vocab,
            "elapsed_sec": elapsed,
        }));
    }

    let manifest_path = args.out_dir.join("dump_manifest.json");
    let manifest = serde_json::json!({
        "engine": "rad",
        "vocab": vocab,
        "kv_cache": kv_env,
        "kv_tq_bits": engine.kv_tq_bits,
        "prefer_q4": args.prefer_q4,
        "cases": manifest_cases,
    });
    fs::write(&manifest_path, serde_json::to_string_pretty(&manifest)? + "\n")
        .with_context(|| format!("write {}", manifest_path.display()))?;
    Ok(())
}
