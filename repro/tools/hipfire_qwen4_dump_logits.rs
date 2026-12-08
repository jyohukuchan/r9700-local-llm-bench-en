// SPDX-License-Identifier: Apache-2.0
// Full-vocab FP32 logits dumper for hipfire Qwen4-35B-A3B (R9700 engine benchmark).
//
// Builds cleanly as an example of `hipfire-arch-qwen4` (`--features lab`) without
// modifying any tracked files in the upstream `warpfront/hipfire` repository.
//
// Environment variables honored (standard hipfire runtime/config contract):
//   HIPFIRE_KV_MODE=bf16|fp8|q8|auto
//   HIPFIRE_PLE_FORMAT=q8|q4|auto
//   HIPFIRE_STATE_QUANT=auto|fp32
//   HIPFIRE_QWEN4_EXPERT_VRAM_LAYERS=auto|<N>
//   ROCR_VISIBLE_DEVICES=GPU-...

use hipfire_arch_qwen4::admit_hfqm_artifact_on;
use hipfire_arch_qwen4::bundle::Qwen4Bundle;
use hipfire_runtime::device_mesh::DeviceMesh;
use hipfire_runtime::hfq::{HfqFile, HfqModelSource};
use hipfire_runtime::model_source::{ModelSource as _, SourcePayload};
use hipfire_runtime::ple_sidecar::{resolve_and_attach_ple_rows, PleRowsOrigin, ResolvePolicy};
use hipfire_runtime::weight_store::{fulfill_manifest_from_payloads, WeightOrigin};
use rdna_compute::{DType, Gpu};
use serde::Deserialize;
use std::collections::BTreeSet;
use std::fs::{self, File};
use std::io::{BufWriter, Write};
use std::path::{Path, PathBuf};
use std::time::Instant;

const USAGE: &str = "\
usage: qwen4_dump_logits --model MODEL.hfq --cases CASES.json --out-dir DIR
                         [--chunk-size 512] [--max-seq 16384] [--case ID]... [--decode] [--help]

Reads benchmark cases.json ({\"cases\": [{\"id\": ..., \"token_ids\": [...]}]}) and writes
raw little-endian float32 full-vocab logits [N, vocab] to <DIR>/<id>.f32 plus
<DIR>/dump_manifest.json. Honor HIPFIRE_KV_MODE (bf16|fp8|q8|auto) and
HIPFIRE_PLE_FORMAT (q8|q4|auto) via environment variables.";

#[derive(Debug)]
struct Args {
    model: PathBuf,
    cases: PathBuf,
    out_dir: PathBuf,
    chunk_size: usize,
    max_seq: usize,
    only_cases: BTreeSet<String>,
    decode: bool,
}

#[derive(Debug, Deserialize)]
struct CasesFile {
    cases: Vec<CaseSpec>,
}

#[derive(Debug, Deserialize)]
struct CaseSpec {
    id: String,
    token_ids: Vec<u32>,
}

fn parse_args() -> Result<Option<Args>, String> {
    let mut it = std::env::args().skip(1);
    let mut model = None;
    let mut cases = None;
    let mut out_dir = None;
    let mut chunk_size: usize = 512;
    let mut max_seq: usize = 16384;
    let mut only_cases = BTreeSet::new();
    let mut decode = false;

    while let Some(flag) = it.next() {
        match flag.as_str() {
            "-h" | "--help" => {
                println!("{USAGE}");
                return Ok(None);
            }
            "--model" => {
                let v = it.next().ok_or("--model needs a value")?;
                model = Some(PathBuf::from(v));
            }
            "--cases" => {
                let v = it.next().ok_or("--cases needs a value")?;
                cases = Some(PathBuf::from(v));
            }
            "--out-dir" => {
                let v = it.next().ok_or("--out-dir needs a value")?;
                out_dir = Some(PathBuf::from(v));
            }
            "--chunk-size" => {
                let v = it.next().ok_or("--chunk-size needs a value")?;
                chunk_size = v
                    .parse::<usize>()
                    .map_err(|e| format!("--chunk-size: {e}"))?;
            }
            "--max-seq" => {
                let v = it.next().ok_or("--max-seq needs a value")?;
                max_seq = v.parse::<usize>().map_err(|e| format!("--max-seq: {e}"))?;
            }
            "--case" => {
                let v = it.next().ok_or("--case needs a value")?;
                only_cases.insert(v);
            }
            "--decode" => {
                decode = true;
            }
            other => return Err(format!("unknown argument: {other}\n{USAGE}")),
        }
    }

    let model = model.ok_or_else(|| format!("--model is required\n{USAGE}"))?;
    let cases = cases.ok_or_else(|| format!("--cases is required\n{USAGE}"))?;
    let out_dir = out_dir.ok_or_else(|| format!("--out-dir is required\n{USAGE}"))?;
    if chunk_size == 0 {
        return Err("--chunk-size must be > 0".into());
    }
    if max_seq == 0 {
        return Err("--max-seq must be > 0".into());
    }
    Ok(Some(Args {
        model,
        cases,
        out_dir,
        chunk_size,
        max_seq,
        only_cases,
        decode,
    }))
}

struct LoadedModel {
    gpu: Gpu,
    bundle: Qwen4Bundle,
    vocab: usize,
    ple_format_name: String,
    ple_origin: String,
    qsa_state: String,
    gdn_state: String,
}

fn load_model(path: &Path, max_seq: usize, chunk_size: usize) -> Result<LoadedModel, String> {
    hipfire_loader::prepare_host_memory_for(path);
    let mut gpu = Gpu::init().map_err(|e| e.to_string())?;

    let mut hfq = HfqFile::open(path).map_err(|e| format!("open HFQM {}: {e}", path.display()))?;
    let choice = resolve_and_attach_ple_rows(
        &mut hfq,
        path,
        hipfire_config::memory::ple_format(),
        &gpu.arch,
        ResolvePolicy {
            derive_missing_q4: false,
            progress: None,
        },
    )
    .map_err(|e| format!("qwen4 PLE rows: {e}"))?;

    let ple_format_name = choice.format.name().to_string();
    let ple_origin = match &choice.origin {
        PleRowsOrigin::Embedded => "embedded".to_string(),
        PleRowsOrigin::Sidecar(p) => p.display().to_string(),
    };

    let receipt = admit_hfqm_artifact_on(&hfq, Some(&gpu.arch))
        .map_err(|e| format!("qwen4 admission: {e}"))?;
    let trunk_overlay =
        hipfire_arch_qwen4::resolve_trunk_overlay(&hfq, path, &gpu.arch, &receipt.config)
            .map_err(|e| format!("qwen4 trunk overlay: {e}"))?;
    let hc8_sidecar = hipfire_arch_qwen4::resolve_hc8_sidecar(
        &hfq,
        path,
        gpu.flags.qwen4_hc8_enabled(),
        &receipt.config,
    )
    .map_err(|e| format!("qwen4 hc8 sidecar: {e}"))?;

    let scratch_mode = hipfire_arch_qwen4::artifact::source_forward_scratch_mode(
        &gpu,
        &hfq,
        &receipt.config,
        &receipt.manifest,
    )
    .map_err(|e| e.to_string())?;
    if gpu.is_uma() {
        hfq.drop_mmap();
    }

    let mesh = DeviceMesh::single().map_err(|e| format!("qwen4 mesh: {e}"))?;
    let expected = WeightOrigin::for_single(&mesh, &gpu);
    let npu_identity = hipfire_arch_qwen4::npu_trunk::model_index_identity(&hfq, &gpu.arch);
    let source = HfqModelSource::from_hfq(hfq);

    let state_format = hipfire_arch_qwen4::resolve_state_format(
        &hipfire_runtime::config::get().kv_mode,
        &std::env::var("HIPFIRE_STATE_QUANT").unwrap_or_default(),
        &gpu,
        &receipt.config,
    )?;
    let backend = hipfire_arch_qwen4::Qwen4KvBackend::automatic(&gpu);
    let vocab = receipt.config.vocab_size;
    let logits_reserve_bytes = (chunk_size as u64) * (vocab as u64) * 4;

    let weights = {
        use hipfire_arch_qwen4::expert_residency as residency;
        let mut weights = receipt.manifest.weights.clone();
        match residency::expert_vram_layers_from_env()? {
            Some(residency::ExpertVramLayers::Layers(layers)) => {
                if gpu.is_uma() {
                    return Err("host-mapped experts are only for discrete GPUs".into());
                }
                let moved = residency::place_routed_experts(&mut weights, layers);
                eprintln!(
                    "qwen4_dump_logits: routed experts: layers 0..{layers} in VRAM, {moved} tensors host-mapped"
                );
            }
            None | Some(residency::ExpertVramLayers::Auto) => {
                let recipe = &receipt.manifest.identity.recipe;
                let slab_recipe = matches!(
                    recipe,
                    hipfire_arch_qwen4::weights::Qwen4TierRecipe::FlashNextSlab { .. }
                );
                let bytes_of =
                    |entry: &hipfire_runtime::weight_manifest::WeightEntry| -> Option<u64> {
                        if let hipfire_arch_qwen4::weights::Qwen4TierRecipe::FlashNextSlab {
                            arenas,
                            ..
                        } = recipe
                        {
                            if entry
                                .name
                                .ends_with(hipfire_arch_qwen4::expert_arena::ARENA_SUFFIX)
                            {
                                return entry
                                    .layer
                                    .and_then(|layer| arenas.layer(layer))
                                    .map(|layer| layer.bytes as u64);
                            }
                        }
                        source
                            .tensor_data(&entry.name)
                            .map(|(_, bytes)| bytes.len() as u64)
                    };
                let vmm_granularity = match backend {
                    hipfire_arch_qwen4::Qwen4KvBackend::Vmm => gpu
                        .vmm_recommended_granularity()
                        .map_err(|e| format!("qwen4: VMM granularity: {e}"))?,
                    hipfire_arch_qwen4::Qwen4KvBackend::Legacy => 1,
                };
                if let Some(layers) = residency::incumbent_auto_resident_layers(
                    &gpu,
                    &receipt.config,
                    &weights,
                    &bytes_of,
                    backend,
                    max_seq,
                    vmm_granularity,
                    state_format,
                    scratch_mode,
                    residency::dedicated_slab_stage(
                        residency::expert_stage_placement_enabled(&gpu.arch),
                        slab_recipe,
                        false,
                    ),
                    logits_reserve_bytes,
                )? {
                    let moved = residency::place_routed_experts(&mut weights, layers);
                    eprintln!(
                        "qwen4_dump_logits: auto placement: layers 0..{layers} in VRAM, {moved} tensors host-mapped"
                    );
                }
            }
        }
        weights
    };

    let transaction = fulfill_manifest_from_payloads(
        &weights,
        &mesh,
        receipt.config.num_hidden_layers,
        &mut gpu,
        expected,
        |entry| {
            if let Some(payload) = hipfire_arch_qwen4::expert_arena::recipe_arena_payload(
                &source,
                &receipt.manifest.identity.recipe,
                entry,
            ) {
                return payload;
            }
            if entry.residency == hipfire_runtime::weight_manifest::WeightResidency::HostMapped {
                let (info, bytes) = source
                    .tensor_data(&entry.name)
                    .ok_or_else(|| format!("missing resident tensor '{}'", entry.name))?;
                return Ok(SourcePayload::Borrowed { info, bytes });
            }
            source
                .tensor_range(&entry.name)
                .map_err(|e| e.to_string())?
                .map(SourcePayload::Range)
                .ok_or_else(|| format!("missing tensor '{}'", entry.name))
        },
    )
    .map_err(|e| format!("qwen4 manifest fulfillment: {e}"))?;

    let mut bundle = Qwen4Bundle::assemble_with_ple_rows(
        receipt.config,
        &receipt.manifest.identity.recipe,
        transaction,
        &receipt.placements,
        &mut gpu,
        max_seq,
        receipt.ple,
        receipt.ple_rows,
        state_format,
        backend,
        None,
    )
    .map_err(|e| format!("qwen4 bundle assembly: {e}"))?;
    bundle.attach_npu_trunk_identity(npu_identity);
    if let Some(overlay) = trunk_overlay {
        bundle
            .attach_trunk_overlay(overlay)
            .map_err(|e| format!("qwen4 trunk overlay: {e}"))?;
    }
    if let Some(sidecar) = hc8_sidecar {
        bundle
            .attach_hc8_sidecar(sidecar)
            .map_err(|e| format!("qwen4 hc8 sidecar: {e}"))?;
    }
    bundle
        .attach_forward(&mut gpu, max_seq, scratch_mode)
        .map_err(|e| format!("qwen4 forward setup: {e}"))?;

    let resolved = bundle.state_format();
    let qsa_state = format!("{:?}", resolved.qsa);
    let gdn_state = format!("{:?}", resolved.gdn);
    eprintln!(
        "qwen4_dump_logits: loaded {} on {} (vocab={vocab}, max_seq={max_seq}, qsa={qsa_state}, gdn={gdn_state}, ple={ple_format_name} from {ple_origin})",
        path.display(),
        gpu.arch
    );

    Ok(LoadedModel {
        gpu,
        bundle,
        vocab,
        ple_format_name,
        ple_origin,
        qsa_state,
        gdn_state,
    })
}

fn write_f32_slice(writer: &mut BufWriter<File>, vals: &[f32]) -> Result<(), String> {
    if vals.iter().any(|v| !v.is_finite()) {
        return Err("non-finite logits encountered".into());
    }
    let bytes: &[u8] = unsafe {
        std::slice::from_raw_parts(vals.as_ptr() as *const u8, std::mem::size_of_val(vals))
    };
    writer
        .write_all(bytes)
        .map_err(|e| format!("write logits: {e}"))
}

fn main() -> Result<(), String> {
    let Some(args) = parse_args()? else {
        return Ok(());
    };

    let cases_text = fs::read_to_string(&args.cases)
        .map_err(|e| format!("read {}: {e}", args.cases.display()))?;
    let cases_file: CasesFile = serde_json::from_str(&cases_text)
        .map_err(|e| format!("parse {}: {e}", args.cases.display()))?;
    let selected: Vec<&CaseSpec> = cases_file
        .cases
        .iter()
        .filter(|c| args.only_cases.is_empty() || args.only_cases.contains(&c.id))
        .collect();
    if selected.is_empty() {
        return Err("no cases selected".into());
    }

    let max_case_len = selected
        .iter()
        .map(|c| c.token_ids.len())
        .max()
        .unwrap_or(0);
    let max_seq = args.max_seq.max(max_case_len + 64);

    fs::create_dir_all(&args.out_dir)
        .map_err(|e| format!("mkdir {}: {e}", args.out_dir.display()))?;

    let mut m = load_model(&args.model, max_seq, args.chunk_size)?;
    let logits_rows = if args.decode { 1 } else { args.chunk_size };
    let logits_buf = m
        .gpu
        .zeros(&[logits_rows * m.vocab], DType::F32)
        .map_err(|e| e.to_string())?;

    let mut manifest_cases = Vec::with_capacity(selected.len());
    for case in &selected {
        let t0 = Instant::now();
        let out_path = args.out_dir.join(format!("{}.f32", case.id));
        let file = File::create(&out_path)
            .map_err(|e| format!("create {}: {e}", out_path.display()))?;
        let mut writer = BufWriter::with_capacity(8 * 1024 * 1024, file);

        m.bundle
            .reset(&mut m.gpu)
            .map_err(|e| format!("reset ({}): {e}", case.id))?;

        if args.decode {
            let row_view = logits_buf.sub_offset(0, m.vocab);
            for &tok in &case.token_ids {
                m.bundle
                    .forward_token(&mut m.gpu, tok, &row_view, None)
                    .map_err(|e| format!("forward_token ({}): {e}", case.id))?;
                let row = m.gpu.download_f32(&row_view).map_err(|e| e.to_string())?;
                write_f32_slice(&mut writer, &row)?;
            }
        } else {
            for part in case.token_ids.chunks(args.chunk_size) {
                let slice_view = logits_buf.sub_offset(0, part.len() * m.vocab);
                m.bundle
                    .forward_chunk(&mut m.gpu, part, &slice_view, None)
                    .map_err(|e| format!("forward_chunk ({}): {e}", case.id))?;
                let rows = m.gpu.download_f32(&slice_view).map_err(|e| e.to_string())?;
                write_f32_slice(&mut writer, &rows)?;
            }
        }
        writer.flush().map_err(|e| format!("flush: {e}"))?;
        let elapsed_s = t0.elapsed().as_secs_f64();
        eprintln!(
            "qwen4_dump_logits: case={} tokens={} elapsed={:.2}s -> {}",
            case.id,
            case.token_ids.len(),
            elapsed_s,
            out_path.display()
        );
        manifest_cases.push(serde_json::json!({
            "id": case.id,
            "token_count": case.token_ids.len(),
            "shape": [case.token_ids.len(), m.vocab],
            "dtype": "f32",
            "file": out_path.display().to_string(),
            "elapsed_s": elapsed_s,
        }));
    }

    let manifest = serde_json::json!({
        "engine": "hipfire",
        "model": args.model.display().to_string(),
        "arch": m.gpu.arch.to_string(),
        "vocab": m.vocab,
        "kv_mode": hipfire_runtime::config::get().kv_mode,
        "qsa_state": m.qsa_state,
        "gdn_state": m.gdn_state,
        "ple_format": m.ple_format_name,
        "ple_origin": m.ple_origin,
        "route": if args.decode { "decode" } else { "chunk_prefill" },
        "chunk_size": args.chunk_size,
        "cases": manifest_cases,
    });
    let manifest_path = args.out_dir.join("dump_manifest.json");
    fs::write(
        &manifest_path,
        serde_json::to_string_pretty(&manifest).map_err(|e| e.to_string())?,
    )
    .map_err(|e| format!("write {}: {e}", manifest_path.display()))?;
    Ok(())
}
