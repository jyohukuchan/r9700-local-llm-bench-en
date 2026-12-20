(() => {
  "use strict";

  const LANG = "en";

  const I18N_EN = {
    kvDeltaKldLabel: "ΔKLD vs Uncompressed KV",
    kvDeltaKldAxis: "ΔKLD vs Uncompressed KV (Lower is better)",
    kvDeltaKldHint: "0 = uncompressed baseline; negative means closer to BF16 reference",
    kvKld8kLabel: "8K Code KLD",
    kvKld8kAxis: "8K Code KLD vs BF16 Reference (Lower is better)",
    kvKld8kHint: "↓ Lower is closer to BF16 reference logits (weights + KV quantization)",
    kvTop1Label: "Top-1 Match (%)",
    kvTop1Axis: "8K Code Top-1 Match (%) (Higher is better)",
    kvTop1Hint: "↑ Higher top-1 token agreement with BF16 reference",
    metricPerUserLabel: "Per-user",
    metricPerUserAxis: "Per-user (tok/s/user)",
    metricPerUserHint: "Per-user (tok/s/user) · showing c=1 values",
    metricPerUserTitle: "Per-user generation speed (Per-User Throughput · tok/s/user)",
    metricTotalLabel: "Total Throughput",
    metricTotalAxis: "Total Throughput (tok/s = tok/s/user × c)",
    metricTotalHint: "Total Throughput (tok/s = tok/s/user × c) · showing c=16 values",
    metricTotalTitle: "Total Throughput (tok/s = tok/s/user × c)",
    metricToggleAria: "Decode metric switch",
    kvFmtHipfireBf16: "FP32 (flagged as bf16)",
    kvFmtRotg4K5V4: "Rotated 5-bit K / 4-bit V",
    kvFmtRotg4K4V4: "Rotated 4-bit K / 4-bit V",
    daysAgo: (d) => `${d}d ago`,
    compareSlotPendingTitle: "Automatically enabled once daily measurements accumulate",
    unmeasuredTag: "(Unmeasured)",
    publicPreviewBanner: (n) =>
      `Public build view (${n} private series hidden).`,
    privateSeriesTitle: "Private series",
    profilesSectionTitle: (tot) => `2. ${tot}-Config Throughput (R9700 1× / 2× / 4×)`,
    profilesSectionSub: (vis, tot) =>
      `Continuous Batching (c=1..16) · Non-speculative (AR) / MTP / DFlash2 · DFly2 · Showing ${vis} / ${tot} configs`,
    profilesMetricAria: "Config throughput metric switch",
    overlayNone: "Overlay: None",
    overlayList: (names) => `Overlay: ${names}`,
    kpiBestC1: "Peak Per-User Decode (c=1)",
    kpiBestC16: "Peak Total Throughput (c=16)",
    kpiBest128k: "Fastest 128Ki Long-Context Decode (AR)",
    kpiNoMatch: "No matching series",
    kpiVisibleProfiles: "Visible Configurations",
    kpiProfilesUnit: (n) => `/ ${n} configs`,
    kpiPrivateExcluded: (n) => ` · ${n} private hidden`,
    chartEmptySeries: "No series match the selected filters",
    profileChartAria: (model, gpu, axis) => `${model} ${gpu} Decode chart (${axis})`,
    peakTotalCallout: "Peak Total Throughput (c=16)",
    peakTotalCallout32: "Peak Total Throughput (c=32)",
    peakPerUserCallout: "Peak Per-user (c=1)",
    legendNoSeries: "No series selected",
    longCtxTitle: "Long-Context Performance",
    diffVs: (lbl) => `Δ vs ${lbl}`,
    cmdTabsAria: "Launch command selector",
    cmdCollapse: "Collapse",
    cmdExpand: "Expand",
    cmdCopy: "Copy",
    cmdCopied: "Copied",
    cmdToggleTitle: "Click to expand / collapse",
    reproLinkLabel: "Repro Kit & Configs",
    reproLinkTitle: "Open reproducibility kit (scripts, config templates, guide)",
    kvTierSvgAria: (model, ctx) => `${model} 3-tier KV cache TTFT comparison (${ctx})`,
    kvTierAxisLabel: "TTFT (log scale · lower is faster)",
    kvTierVsCold: "vs Cold",
    kvTierCtxHeader: (ctx, p, s, active) =>
      `${ctx} shared prefix (${p} tok + ${s} new tok)${active ? " · shown in chart" : ""}`,
    kvTierPrefixAria: "Shared prefix length selector",
    kvTierTableTitle: "Tiered Cache Comparison (128Ki / 16Ki)",
    kvTierSuffixNote: (s) => `+${s} new suffix tokens`,
    thTier: "Tier",
    thEffPrefill: "Effective Prefill (tok/s)",
    thSpeedupVsCold: "Speedup vs Cold",
    thRestoreBw: "Restore BW (GB/s)",
    thParity: "Parity",
    kvTierCmdTitle: "Example command (shelf-bench kv-tier)",
    kvTierSectionTitle: "3. KV Cache Tiering (VRAM / RAM / NVMe SSD)",
    kvTierSectionSub: "TTFT reduction, restore bandwidth, and output parity on 16Ki / 128Ki shared-prefix reuse",
    recomputeDash: "— (Recompute)",
    ttEffPrefill: (v) => `Effective Prefill: ${v} tok/s`,
    ttRestoreBw: (v) => `Restore BW: ${v}`,
    ttParity: (exact) => `Parity: ${exact ? "EXACT match" : "DIFF"}`,
    mtaParetoAria: (model) => `${model} Multi-Turn Agent Workload Pareto chart`,
    mtaParetoHint: "↗ Upper-right is better (Higher Throughput · Higher Interactivity)",
    mtaTtftLegendP50: "Top bar: P50 TTFT",
    mtaTtftLegendP90: "Bottom bar: P90 TTFT (tail latency)",
    mtaTtftAria: (model) => `${model} Multi-Turn Agent Workload P50 / P90 TTFT comparison`,
    mtaTtftAxisLabel: "P50 / P90 TTFT (log scale · lower is faster)",
    mtaViewAria: "Multi-Turn Agent chart view switch",
    mtaViewPareto: "Pareto Chart",
    mtaViewTtft: "P50 / P90 TTFT",
    mtaDisclaimer: "Synthetic multi-turn workload built in-house to simulate high KV-cache reuse patterns of long-context coding agents.",
    mtaTableTitle: (ov) => `Multi-Turn Agent Comparison (${ov}× VRAM Overflow)`,
    mtaFourModes: "4-mode comparison",
    thMode: "Mode",
    thTotalTps: "Total Throughput (tok/s)",
    thP90Interact: "P90 Interactivity (tok/s/u)",
    thHitRate: "Hit Rate (L1/L2/L3)",
    thRecomputeAvoided: "Re-Prefill Avoided",
    mtaPremiseTitle: "Workload / Hardware Premise",
    mtaCmdTitle: "Example command (shelf-bench multi-turn)",
    mtaCmdAria: "Multi-Turn Agent launch command selector",
    mtaSectionTitle: "4. Multi-Turn Agent Workload (12 sessions × 8 turns)",
    mtaSectionSub: "Synthetic multi-turn benchmark modeling high KV reuse in long-context coding-agent sessions",
    ttTotalTps: (lbl) => `Total Throughput (${lbl})`,
    ttP90Interact: (v) => `P90 Interactivity: ${v} tok/s/user`,
    ttRecomputeAvoided: (v) => `Re-Prefill Avoided: ${v}%`,
    engDecodeSvgAria: (model, axis) => `${model} Inference engine Decode comparison (${axis})`,
    engScatterAria: (model) => `${model} Model VRAM (excl. KV) vs KLD scatter plot with Pareto frontier`,
    engScatterYAxis: "KLD vs Official BF16 (Lower is better)",
    engScatterHint: "↙ Lower-left is better (Less VRAM · Higher Accuracy)",
    engScatterXAxis: "Model VRAM (excl. KV) [GiB] (Less is better)",
    serialQueueShort: "Serial queue",
    serialQueueDetected: "Serial queue detected",
    effParallelism: (v) => `Eff. parallelism ${v}×`,
    tipModelVram: (v) => `Measured model + runtime VRAM (excl. KV): ${v} GiB`,
    tipHostOffload: (t) => `Host RAM offload: ${t}`,
    tipHostRss: (v) => `Host RSS: ${v} GiB`,
    tipKvAvailVram: (v) => `VRAM available for KV cache pool on 32 GiB R9700: ${v} GiB`,
    tipSpeedKvFmt: (t) => `KV format during speed benchmark: ${t}`,
    engC16TotalCol: "c=16 Total (tok/s)",
    engParetoTitle: "Model VRAM (excl. KV) vs KLD vs Official BF16 (VRAM & Accuracy Pareto)",
    engParetoSub: (n, chain) => `Lower-left means less VRAM and higher accuracy. Dashed line connects the ${n} Pareto-optimal configurations (${chain}).`,
    engParetoLegendAria: "Pareto scatter legend",
    engParetoFrontier: "Pareto Frontier",
    engParetoOptimal: "Pareto Optimal",
    refBadge: (r) => `Ref: ${r}`,
    engCardTitle: (model, n, engCount = Math.max(1, n - 1)) => `${model} — ${n} Configurations (${engCount} Engines)`,
    shelfTotalCallout: "shelf Total Throughput (c=16)",
    shelfPerUserCallout: "shelf Per-user (c=1)",
    engSummaryClosed: (n) => `Show engine summary table (${n} configs)`,
    engSummaryOpen: (n) => `Hide engine summary table (${n} configs)`,
    engSummaryMeta: "Model VRAM (excl. KV) / KV Headroom / KLD / Top-1 / Speed · 32 GiB R9700 measured",
    thEngine: "Engine",
    thQuant: "Quantization",
    thModelVram: "Model VRAM (excl. KV)",
    thModelVramTitle: "Measured model weights + runtime + HIP context VRAM excluding KV cache",
    thKvAvailVram: "KV Headroom VRAM",
    thKvAvailVramTitle: "Actual VRAM available for the KV cache pool on 32 GiB R9700 (depends on launch config)",
    thKldVsBf16: "KLD vs BF16",
    engCmdSummary: (n, name) => `Launch commands (${n} configs: ${name} selected)`,
    engCmdTabsAria: "Engine launch command selector",
    engCmdNone: "No launch command recorded",
    kvqEmptyEngines: "Select at least 1 inference engine to display",
    kvqZeroLabel: "ΔKLD = 0 (Uncompressed KV baseline)",
    kvqChartAria: (model, metric) => `${model} KV quantization effective bpw vs ${metric} chart`,
    kvqXAxis: "Effective Bits per KV Element (bpw)",
    kvqTtEffBpw: (bpw, kb) => `Effective ${bpw} bpw · ${kb}`,
    kvqUncompressedTag: "Uncompressed",
    kvqQuantizedTag: "Quantized KV",
    kvqTtTitle: (bpw, n) => `KV Quant Accuracy · ${bpw} bpw${n > 1 ? ` (${n} configs)` : ""}`,
    rangeSep: "–",
    kvqChipLockedTitle: "At least 1 engine must remain visible",
    kvqChipToggleTitle: (name, active) => `${active ? "Hide" : "Show"} ${name} on chart`,
    rowCountAll: (n) => `${n} rows`,
    rowCountFiltered: (f, n) => `${f} / ${n} rows`,
    accOnlyBadge: "Accuracy only (no speed)",
    compareRefBadge: (r) => `Ref: ${r}`,
    kvqCardTitle: (model) => `KV Cache Quantization Accuracy — ${model}`,
    kvqChartTitle: "Effective KV Bit-Width (bpw) vs Accuracy",
    kvqChartSub:
      "X-axis is estimated from per-token storage bytes (uncompressed bits × format bytes ÷ same engine's uncompressed bytes). hipfire stores K/V in FP32 even when flagged bf16 (32-bit baseline); all other engines use 16-bit baselines. X/Y axis ranges auto-scale to selected engines.",
    kvqMetricAria: "KV accuracy Y-axis metric",
    kvqEngineLabel: "Engines",
    kvqPresetAria: "Engine quick presets",
    kvqPresetDefault: "Default (3)",
    kvqPresetAll: "All",
    kvqEngineStatus: (sel, tot, range) => `Showing ${sel} / ${tot} engines · ${range}`,
    kvqEngineChipsAria: "KV accuracy chart engine selector",
    detailTableClosed: (c) => `Show detail table (${c})`,
    detailTableOpen: (c) => `Hide detail table (${c})`,
    kvqTableMeta: (n) => `All ${n} engines · 8K Code KLD / Top-1 / ΔKLD / Core-6`,
    kvqFilterAria: "KV accuracy table engine filter",
    kvqSortAria: "KV accuracy table sort",
    sortByEngine: "By Engine",
    sortByKld: "Lowest KLD",
    sortBySize: "Smallest Size",
    showingConfigs: (f, n) => `Showing ${f} / ${n} configs`,
    thKvFormat: "KV Format",
    thEffBpw: "Effective bpw",
    thEffBpwTitle: "Effective bit-width relative to the same engine's uncompressed format (including scale metadata) and bytes per token",
    th8kKld: "8K Code KLD",
    th8kTop1: "8K Code Top-1 (%)",
    thDeltaKldUncomp: "ΔKLD vs Uncompressed",
    thCore6Kld: "Core-6 KLD",
    pleBaselineTag: "Baseline PLE",
    pleCardTitle: (model) => `PLE / N-gram Quantization Accuracy — ${model}`,
    pleTableMeta: (n) => `All ${n} engines · Table Size (GiB) / KLD / Top-1 / ΔKLD`,
    pleFilterAria: "PLE accuracy engine filter",
    pleSortAria: "PLE accuracy sort",
    showingFormats: (f, n) => `Showing ${f} / ${n} formats`,
    thPleFormat: "PLE Format",
    thTableSize: "Table Size (GiB)",
    thTop1Pct: "Top-1 Match (%)",
    thDeltaKldBasePle: "ΔKLD vs Baseline PLE",
    engSectionTitle: "1. Inference Engine Comparison &amp; Quantization Accuracy (1× R9700 · 32 GiB)",
    engSectionSub: "Accuracy is evaluated against BF16 reference logits. Throughput and VRAM are shown per measured configuration.",
    engMetricAria: "Engine comparison metric switch",
    ttModelVramShort: (v) => `Model VRAM ${v} GiB`,
    ttKvAvailShort: (v) => `KV Headroom ${v} GiB`,
    ttEngCompareTitle: (model, n, lbl) => `${model} · ${n} Configurations (${lbl})`,
    noneText: "None",
    paretoOptimalBadge: "Pareto Optimal",
    paretoDominatedBadge: "Dominated",
    ttQuantLabel: "Quant:",
    ttModelVramLabel: "Model VRAM (excl. KV):",
    ttKvAvailLabel: "KV Headroom VRAM:",
    ttHostOffloadLabel: "Host RAM Offload:",
    ttTop1Label: "Top-1 Match:",
    ttParetoOnFrontier: "On the Pareto frontier (non-dominated in VRAM and accuracy)",
    ttParetoDominated: "Dominated by another configuration in both VRAM and accuracy",
    emptyProfiles: "No profiles match the selected filters.",
    ttMeanAccept: (v) => ` · Mean accept ${v}`,
    errManifestLoad: (st) => `Failed to load manifest.json (HTTP ${st})`,
    errInvalidSnapFile: "Invalid snapshot filename",
    errSnapLoad: (file, st) => `Failed to load ${file} (HTTP ${st})`,
    prototypeBadgeFallback: "Showing prototype dummy data",
    errDataLoadTitle: "Failed to load benchmark data",
    errDataLoadHint: "Please verify that the page is served over HTTP.",
    engFilterLabel: "Visible Engines",
    engFilterShowAll: "Show All",
    engFilterTop3: "Top 3",
    engFilterStatus: (sel, tot) => `Showing ${sel} / ${tot} configs`,
    engFilterChipsAria: "Select inference engines to compare",
    engFilterActionsAria: "Quick engine visibility actions",
    engFilterChipTitle: (name, active) => `${active ? "Hide" : "Show"} ${name}`,
    engEmptySelection: "No inference engines selected. Click any chip above or press Show All.",
    engDecodeTitle: "Decode Throughput (Concurrency c = 1..16)",
    engPrefillTitle: "Prefill Speed (Prompt Length 2Ki / 16Ki / 128Ki)",
    engPrefillSub: "Prompt processing throughput (tok/s) per context bucket. Bar widths and Y-axis auto-scale to selected engines.",
    engPrefillAxis: "Prefill Speed (tok/s)",
    engPrefillHint: "Higher is faster · Hover bars for details",
    engPrefillCompareTick: (lbl) => `Dashed tick: ${lbl}`,
    engPrefillSvgAria: (model) => `${model} Inference engine Prefill speed comparison (2Ki / 16Ki / 128Ki)`,
    engPrefillEmptyData: "No prefill speed measurements for selected engines",
    engSummaryClosedFiltered: (sel, tot) => `Show engine summary table (${sel} / ${tot} configs)`,
    engSummaryOpenFiltered: (sel, tot) => `Hide engine summary table (${sel} / ${tot} configs)`,
    ttPrefillBadge: (ctx) => `Prefill · ${ctx}`,
    ttPrefillAllCtxTitle: "Prefill by Context Length (tok/s)",
    archiveLabel: "View data for",
    snapshotRuleNote:
      "Shows 1 representative snapshot each for 1, 2, 4, and 6 days before the selected date (uses the newest run when multiple exist on the same day)",
    engSpeedKldTitle: "c=1 Decode Speed vs KLD vs Official BF16 (Speed & Accuracy Pareto)",
    engSpeedKldSub: (n, chain) =>
      `Lower-right means faster c=1 decode and higher accuracy (lower KLD). Dashed line connects the ${n} Pareto-optimal configurations (${chain}).`,
    engSpeedKldAria: (model) => `${model} c=1 Decode speed vs KLD scatter plot with Pareto frontier`,
    engSpeedKldXAxis: "c=1 Decode Speed [tok/s] (Faster →)",
    engSpeedKldYAxis: "KLD (all) vs Official BF16 (Lower is better)",
    engSpeedKldHint: "↘ Lower-right is better (Faster Decode · Higher Accuracy)",
    engSpeedKldLegendAria: "c=1 Decode vs KLD Pareto scatter legend",
    engSpeedKldPointAria: (name, speed, kld) => `${name}: c=1 Decode ${speed} tok/s, KLD ${kld}`,
    ttModeLabel: "Mode / Config:",
    ttC1DecodeLabel: "c=1 Decode:",
    ttPeakVramLabel: "VRAM (Peak):",
    ttSpeedKldOnFrontier: "On the Pareto frontier (non-dominated in c=1 decode speed and accuracy)",
    ttSpeedKldDominated: "Dominated by another configuration in both c=1 decode speed and accuracy",
    noiseFloorBadge: (minS, maxS) => `BF16 Noise Floor: ${minS}–${maxS} nats`,
    noiseFloorBadgeTip: (fp32, c256, sdpa, flip) =>
      `Even zero-quantization native BF16 carries this KLD floor on 256E MoE (FP32 vs BF16: ${fp32} / BF16 chunk256: ${c256} / SDPA: ${sdpa} · 40-layer mean MoE router flip ${flip}%). Click for measurement methodology`,
    noiseFloorLegend: (minS, maxS) => `BF16 Noise Floor (${minS}–${maxS})`,
    noiseFloorBandLabel: (minS, maxS, fp32) => `BF16 Noise Floor ${minS}–${maxS} (FP32: ${fp32})`,
    noiseFloorRowName: "Official BF16 (Noise Floor)",
    noiseFloorRowBadge: "Unquantized Ref",
    noiseFloorRowQuant: "BF16 (No Quant)",
    noiseFloorRowSub: (fp32, c256, sdpa) => `FP32: ${fp32} · chunk256: ${c256} · SDPA: ${sdpa}`,
    noiseFloorRowSpeedNote: "Accuracy floor reference (no speed)",
    ttNoiseFloorLine: (minS, maxS, fp32) => `BF16 Noise Floor: ${minS}–${maxS} nats (FP32 vs BF16: ${fp32})`,
    radThinkingNote: "RAD v0.77.2 does not support thinking_budget. For concurrency and autoregressive (AR) tests, only RAD used enable_thinking=False. The other configurations allowed up to 512 reasoning tokens. This difference affects the generated content and limits direct speed comparisons. All long-context tests disabled thinking.",
    arTop3Title: "Autoregressive vs. speculative decoding",
    arTop3Sub: (proto) =>
      `Each engine was measured with and without speculation (${proto}). Ranks reflect speculative decode speed among the engines in this table.`,
    arTop3Pill: "AR vs Speculative (c=1)",
    arTop3LegendAr: "Non-speculative (AR · c=1)",
    arTop3LegendSpec: "Speculative (Spec · c=1)",
    arTop3ChartAria: (model) => `${model} AR vs. speculative decoding at c=1`,
    arTop3YAxis: "c=1 Decode [tok/s]",
    arTop3ThRank: "Rank",
    arTop3ThEngine: "Engine",
    arTop3ThSpecMode: "Spec Mode",
    arTop3ThAr: "AR c=1 (tok/s)",
    arTop3ThSpec: "Spec c=1 (tok/s)",
    arTop3ThSpeedup: "Spec Speedup",
    arTop3ThPrefill: "Prefill (tok/s)",
    arTop3Skipped: "AR unsupported / skipped",
    arTop3TtSpec: "Speculative (c=1):",
    arTop3TtAr: "Non-speculative AR (c=1):",
    arTop3TtSpeedup: "Spec Speedup:",
    arTop3TtPrefill: "Prefill (Spec / AR):",
    arTop3TtSkipReason: "Skip reason:",
    mtaMtpBadge: (k) => (k ? `MTP K=${k}` : "MTP"),
    mtaArBadge: "Non-speculative (AR)",
    mtaThMeanAccept: "Mean Accept",
    mtaTtMeanAccept: (val) => `Mean accept: ${val} tok/step`,
    samplingBadgeHf: "Sampling: HF Recommended (T=1.0 / 0.7)",
    samplingBadgeGreedy: "Sampling: Greedy (T=0.0)",
    samplingBadgeHfTip:
      "HF Qwen/Qwen4-35B-A3B official recommended sampling (Thinking: T=1.0, top_p=0.95, top_k=20, min_p=0.0, presence_penalty=0.0 / Non-thinking: T=0.7, top_p=0.80, top_k=20, min_p=0.0, presence_penalty=1.5). Click for protocol change history",
    samplingBadgeGreedyTip:
      "Greedy decoding (temperature=0.0, measurement protocol through 2026-12-16). Click for protocol change history",
    samplingStatusHf: (date) =>
      `Currently displayed snapshot (${date}): measured with HuggingFace Qwen/Qwen4-35B-A3B official recommended sampling (Thinking: T=1.0, top_p=0.95, top_k=20, min_p=0.0, presence_penalty=0.0 / Non-thinking: T=0.7, top_p=0.80, top_k=20, min_p=0.0, presence_penalty=1.5).`,
    samplingStatusGreedy: (date) =>
      `Currently displayed snapshot (${date}): measured with Greedy decoding (temperature=0.0, protocol through 2026-12-16).`,
    samplingStatusMixed: (date) =>
      `Currently displayed snapshot (${date}): mixed sampling modes across series (see snapshot metadata for details).`
  };

  const I18N = I18N_EN;

  const CONCURRENCIES = [1, 2, 4, 8, 16];
  const PREFILL_CONTEXTS = ["2Ki", "16Ki", "128Ki"];
  const COMPARE_DAY_SLOTS = [1, 2, 4, 6];
  // Distinct patterns per daily comparison slot:
  // 1d ago (long dash), 2d ago (medium dash), 4d ago (dotted), 6d ago (dash-dot)
  const OVERLAY_CHART_STYLES = [
    { dash: "14 5", opacity: 0.84 },
    { dash: "7 5", opacity: 0.72 },
    { dash: "2.8 5", opacity: 0.62 },
    { dash: "12 4.5 2.5 4.5", opacity: 0.52 }
  ];
  const OVERLAY_CHIP_DASHES = ["8 3", "4.5 3", "1.8 2.8", "7 2.5 1.8 2.5"];

  const SERIES_META = {
    ar: {
      group: "ar",
      colorVar: "--series-ar",
      shape: "circle",
      short: "AR"
    },
    mtp: {
      group: "mtp",
      colorVar: "--series-mtp",
      shape: "diamond",
      short: "MTP"
    },
    dflash_dfly: {
      group: "dflash_dfly",
      colorVar: "--series-dflash",
      shape: "triangle",
      short: "DF"
    }
  };

  const TIER_META = {
    cold: { colorVar: "--tier-cold", short: "Cold" },
    l1_vram: { colorVar: "--tier-l1", short: "L1 VRAM" },
    l2_ram: { colorVar: "--tier-l2", short: "L2 RAM" },
    l3_ssd: { colorVar: "--tier-l3", short: "L3 SSD" }
  };

  const MULTI_TURN_MODE_META = {
    cache_off: { colorVar: "--ax-off", shape: "circle" },
    l1_only: { colorVar: "--ax-l1", shape: "square" },
    l1_l2_ram: { colorVar: "--ax-l2", shape: "diamond" },
    l1_l2_l3_ssd: { colorVar: "--ax-l3", shape: "triangle" }
  };

  const KV_ACC_METRIC_META = {
    delta_kld: {
      id: "delta_kld",
      label: I18N.kvDeltaKldLabel,
      axisLabel: I18N.kvDeltaKldAxis,
      hint: I18N.kvDeltaKldHint,
      lowerIsBetter: true,
      getVal: (r) => r.delta_kld_vs_uncompressed,
      fmtTick: (v) => `${v >= 0 ? "+" : ""}${v.toFixed(4)}`,
      fmtVal: (v) => formatDeltaKld(v)
    },
    kld_8k: {
      id: "kld_8k",
      label: I18N.kvKld8kLabel,
      axisLabel: I18N.kvKld8kAxis,
      hint: I18N.kvKld8kHint,
      lowerIsBetter: true,
      getVal: (r) => r.kld_8k_code,
      fmtTick: (v) => v.toFixed(4),
      fmtVal: (v) => formatKld(v)
    },
    top1_pct: {
      id: "top1_pct",
      label: I18N.kvTop1Label,
      axisLabel: I18N.kvTop1Axis,
      hint: I18N.kvTop1Hint,
      lowerIsBetter: false,
      getVal: (r) => r.top1_8k_code_pct,
      fmtTick: (v) => `${v.toFixed(1)}%`,
      fmtVal: (v) => `${formatNum(v, 2)}%`
    }
  };

  const ENGINE_META = {
    shelf: { colorVar: "--eng-shelf", shape: "circle", name: "shelf" },
    llama_cpp: { colorVar: "--eng-llama", shape: "diamond", name: "llama.cpp" },
    radiance: { colorVar: "--eng-radiance", shape: "square", name: "Radiance" },
    strata: { colorVar: "--eng-strata", shape: "triangle", name: "Strata (Balanced)" },
    strata_gsq_rco: { colorVar: "--eng-strata-gsq", shape: "inv-triangle", name: "Strata (GSQ-RCO)" },
    yasakani: { colorVar: "--eng-yasakani", shape: "hex", name: "YASAKANI" },
    hipfire: { colorVar: "--eng-hipfire", shape: "star", name: "hipfire" },
    tensorfold: { colorVar: "--eng-tensorfold", shape: "pentagon", name: "TensorFold" },
    rad: { colorVar: "--eng-rad", shape: "plus", name: "RAD (EXL3-INT8)" }
  };

  const KV_ACC_CHART_ENGINE_ORDER = [
    "shelf",
    "radiance",
    "yasakani",
    "llama_cpp",
    "strata",
    "strata_gsq_rco",
    "hipfire",
    "tensorfold",
    "rad"
  ];
  const KV_ACC_DEFAULT_CHART_ENGINES = ["shelf", "radiance", "yasakani"];
  const KV_ACC_CHART_ENGINES_STORAGE_KEY = "shelf-bench-kv-chart-engines-v1";

  const METRIC_STORAGE_KEY = "shelf-bench-metric";
  const METRIC_META = {
    per_user: {
      id: "per_user",
      label: I18N.metricPerUserLabel,
      shortUnit: "tok/s/user",
      axisLabel: I18N.metricPerUserAxis,
      englishLabel: "Per-User Throughput",
      formulaNote: "Per-User Throughput (tok/s/user)",
      hint: I18N.metricPerUserHint
    },
    total: {
      id: "total",
      label: I18N.metricTotalLabel,
      shortUnit: "tok/s",
      axisLabel: I18N.metricTotalAxis,
      englishLabel: "Total Throughput (tok/s/user × c)",
      formulaNote: "Total Throughput = tok/s/user × c",
      hint: I18N.metricTotalHint
    }
  };

  const state = {
    manifest: null,
    snapshotsById: new Map(),
    baseSnapshotId: null,
    selectedOverlayIds: new Set(),
    gpuFilter: "all",
    enabledSeriesGroups: new Set(["ar", "mtp", "dflash_dfly"]),
    metric: "per_user", // "per_user" | "total"
    publicPreview: false,
    theme: "dark",
    activeCommandByProfile: new Map(),
    expandedCommandProfiles: new Set(),
    kvTierCtxByCard: new Map(),
    expandedKvCmdCards: new Set(),
    multiTurnViewByCard: new Map(),
    multiTurnCmdModeByCard: new Map(),
    expandedMultiTurnCmdCards: new Set(),
    engineCmdByCard: new Map(),
    expandedEngineCmdCards: new Set(),
    expandedEngineSummaryTables: new Set(),
    engineCompareHiddenByCard: new Map(), // cardId -> Set<engineId> (empty/absent => all visible)
    kvAccEngineFilter: "all",
    kvAccSort: "engine", // "engine" | "kld"
    kvAccChartMetric: "delta_kld", // "delta_kld" | "kld_8k" | "top1_pct"
    kvAccChartEngines: new Set(KV_ACC_DEFAULT_CHART_ENGINES),
    expandedKvAccTables: new Set(),
    pleAccEngineFilter: "all",
    tooltipPinned: false,
    pleAccSort: "engine", // "engine" | "kld" | "size"
    expandedPleAccTables: new Set()
  };

  const dom = {
    siteTitle: document.getElementById("site-title"),
    dataModeBadge: document.getElementById("data-mode-badge"),
    envSubtitle: document.getElementById("env-subtitle"),
    publicPreviewBanner: document.getElementById("public-preview-banner"),
    publicPreviewText: document.getElementById("public-preview-text"),
    sectionNav: document.getElementById("section-nav"),
    themeToggle: document.getElementById("theme-toggle"),
    themeIcon: document.getElementById("theme-icon"),
    themeLabel: document.getElementById("theme-label"),
    gpuFilterGroup: document.getElementById("gpu-filter-group"),
    seriesFilterGroup: document.getElementById("series-filter-group"),
    metricToggleGroup: document.getElementById("metric-toggle-group"),
    snapshotSelector: document.getElementById("snapshot-selector"),
    profilesSection: document.getElementById("profiles-section"),
    profilesSectionHead: document.getElementById("profiles-section-head"),
    summaryStrip: document.getElementById("summary-strip"),
    cardsGrid: document.getElementById("cards-grid"),
    kvTieringSection: document.getElementById("kv-tiering-section"),
    multiTurnSection: document.getElementById("multi-turn-agent-section"),
    engineCompareSection: document.getElementById("engine-compare-section"),
    samplingProtocolStatus: document.getElementById("sampling-protocol-status"),
    tooltip: document.getElementById("chart-tooltip"),
    footerMeta: document.getElementById("footer-meta")
  };

  function getCssVar(varName) {
    return getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatNum(val, digits = 1) {
    if (typeof val !== "number" || !Number.isFinite(val)) return "—";
    return val.toLocaleString("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function kvFormatLabel(format, engine) {
    if (engine === "hipfire" && format === "bf16") return I18N.kvFmtHipfireBf16;
    if (format === "rotg4:k5v4") return I18N.kvFmtRotg4K5V4;
    if (typeof format === "string" && /^(rotg4)(:k4v4(:s0)?)?$/.test(format)) return I18N.kvFmtRotg4K4V4;
    return format || "—";
  }

  function formatInt(val) {
    if (typeof val !== "number" || !Number.isFinite(val)) return "—";
    return Math.round(val).toLocaleString("en-US");
  }

  function formatTtft(ms) {
    if (typeof ms !== "number" || !Number.isFinite(ms)) return "—";
    if (ms >= 1000) {
      return `${(ms / 1000).toFixed(2)} s`;
    }
    if (ms >= 100) {
      return `${Math.round(ms)} ms`;
    }
    return `${ms.toFixed(1)} ms`;
  }

  function findMatchingKvTierCard(snapshotId, cardId) {
    const snap = state.snapshotsById.get(snapshotId);
    if (!snap || !Array.isArray(snap.kv_tiering)) return null;
    return snap.kv_tiering.find((c) => c.id === cardId) || null;
  }

  function findMatchingKvTierRow(cardObj, ctxLabel, tierId) {
    if (!cardObj || !Array.isArray(cardObj.contexts)) return null;
    const ctxObj = cardObj.contexts.find((c) => c.ctx === ctxLabel);
    if (!ctxObj || !Array.isArray(ctxObj.tiers)) return null;
    return ctxObj.tiers.find((t) => t.id === tierId) || null;
  }

  function getMultiTurnItems(snap) {
    if (!snap) return [];
    if (Array.isArray(snap.multi_turn_agent)) return snap.multi_turn_agent;
    return [];
  }

  function findMatchingMultiTurnCard(snapshotId, cardId) {
    const snap = state.snapshotsById.get(snapshotId);
    const list = getMultiTurnItems(snap);
    return list.find((c) => c.id === cardId) || null;
  }

  function findMatchingMultiTurnMode(cardObj, modeId) {
    if (!cardObj || !Array.isArray(cardObj.modes)) return null;
    return cardObj.modes.find((m) => m.id === modeId) || null;
  }

  function findMatchingEngineCompareCard(snapshotId, cardId) {
    const snap = state.snapshotsById.get(snapshotId);
    if (!snap || !Array.isArray(snap.engine_compare)) return null;
    return snap.engine_compare.find((c) => c.id === cardId) || null;
  }

  function findMatchingEngineEntry(cardObj, engineId) {
    if (!cardObj || !Array.isArray(cardObj.engines)) return null;
    return cardObj.engines.find((e) => e.id === engineId) || null;
  }

  function findMatchingAccuracyRow(snapshotId, sectionKey, cardId, rowId) {
    const snap = state.snapshotsById.get(snapshotId);
    if (!snap || !Array.isArray(snap[sectionKey])) return null;
    const card = snap[sectionKey].find((c) => c.id === cardId);
    if (!card || !Array.isArray(card.rows)) return null;
    return card.rows.find((r) => r.id === rowId) || null;
  }

  function formatKld(val) {
    if (typeof val !== "number" || !Number.isFinite(val)) return "—";
    return val.toFixed(4);
  }

  function formatDeltaKld(val) {
    if (typeof val !== "number" || !Number.isFinite(val)) return "—";
    return `${val >= 0 ? "+" : ""}${val.toFixed(4)}`;
  }

  function kldDeltaClass(val) {
    if (typeof val !== "number" || Math.abs(val) < 0.00005) return "dkld-zero";
    if (val <= 0.0020) return "dkld-low";
    if (val <= 0.0060) return "dkld-mid";
    return "dkld-high";
  }

  function computeKldDiffBadge(curr, prev) {
    if (typeof curr !== "number" || typeof prev !== "number") return null;
    const diff = curr - prev;
    if (Math.abs(diff) < 0.00005) {
      return { text: "±0.0000", cls: "delta-flat" };
    }
    return {
      text: `${diff > 0 ? "+" : ""}${diff.toFixed(4)}`,
      cls: diff < 0 ? "delta-pos" : "delta-neg"
    };
  }

  function engineMetaFor(engineId) {
    return Object.prototype.hasOwnProperty.call(ENGINE_META, engineId) ? ENGINE_META[engineId] : ENGINE_META.shelf;
  }

  function renderEngineSwatchHtml(engineId) {
    const meta = engineMetaFor(engineId);
    if (meta.shape === "triangle") {
      return `<span class="eng-swatch shape-triangle" style="border-bottom-color: var(${meta.colorVar});" aria-hidden="true"></span>`;
    }
    if (meta.shape === "inv-triangle") {
      return `<span class="eng-swatch shape-inv-triangle" style="border-top-color: var(${meta.colorVar});" aria-hidden="true"></span>`;
    }
    return `<span class="eng-swatch shape-${meta.shape}" style="background: var(${meta.colorVar});" aria-hidden="true"></span>`;
  }

  function computeDelta(curr, prev) {
    if (typeof curr !== "number" || typeof prev !== "number" || prev <= 0) {
      return null;
    }
    const pct = ((curr - prev) / prev) * 100;
    const ratio = curr / prev;
    return {
      pct,
      ratio,
      pctText: `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`,
      ratioText: `${ratio.toFixed(2)}×`,
      cls: Math.abs(pct) < 0.25 ? "delta-flat" : pct > 0 ? "delta-pos" : "delta-neg"
    };
  }

  function computeLowerIsBetterDelta(curr, prev) {
    if (typeof curr !== "number" || typeof prev !== "number" || prev <= 0) {
      return null;
    }
    const pct = ((curr - prev) / prev) * 100;
    return {
      pct,
      pctText: `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`,
      cls: Math.abs(pct) < 0.25 ? "delta-flat" : pct < 0 ? "delta-pos" : "delta-neg"
    };
  }

  function getMetricMeta(metric = state.metric) {
    return metric === "total" ? METRIC_META.total : METRIC_META.per_user;
  }

  function renderMetricToggleHtml(ariaLabel = I18N.metricToggleAria) {
    const isPerUser = state.metric !== "total";
    const isTotal = state.metric === "total";
    return `
      <div class="segmented-control metric-segmented" data-metric-toggle role="group" aria-label="${escapeHtml(ariaLabel)}">
        <button type="button" class="seg-btn ${isPerUser ? "active" : ""}" data-metric="per_user" aria-pressed="${isPerUser}" title="${escapeHtml(I18N.metricPerUserTitle)}">
          <span>${escapeHtml(I18N.metricPerUserLabel)}</span>
          <span class="seg-unit">(tok/s/user)</span>
        </button>
        <button type="button" class="seg-btn ${isTotal ? "active" : ""}" data-metric="total" aria-pressed="${isTotal}" title="${escapeHtml(I18N.metricTotalTitle)}">
          <span>${escapeHtml(I18N.metricTotalLabel)}</span>
          <span class="seg-unit">(tok/s)</span>
        </button>
      </div>
    `;
  }

  function syncMetricToggleButtons() {
    document.querySelectorAll("[data-metric-toggle] [data-metric]").forEach((btn) => {
      const active = btn.dataset.metric === state.metric;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function applyMetric(metric, persist = true) {
    state.metric = metric === "total" ? "total" : "per_user";
    if (persist) {
      try {
        localStorage.setItem(METRIC_STORAGE_KEY, state.metric);
      } catch (_) {
        // ignore storage errors
      }
    }
    syncMetricToggleButtons();
  }

  function initMetric() {
    let saved = null;
    try {
      saved = localStorage.getItem(METRIC_STORAGE_KEY);
    } catch (_) {
      saved = null;
    }
    applyMetric(saved === "total" ? "total" : "per_user", false);
  }

  function persistKvChartEngines() {
    try {
      const ordered = KV_ACC_CHART_ENGINE_ORDER.filter((id) => state.kvAccChartEngines.has(id));
      localStorage.setItem(KV_ACC_CHART_ENGINES_STORAGE_KEY, JSON.stringify(ordered));
    } catch (_) {
      // ignore storage errors
    }
  }

  function initKvChartEngines() {
    const validSet = new Set(KV_ACC_CHART_ENGINE_ORDER);
    let loaded = null;
    try {
      const raw = localStorage.getItem(KV_ACC_CHART_ENGINES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((id) => typeof id === "string" && validSet.has(id));
          if (filtered.length > 0) {
            loaded = filtered;
          }
        }
      }
    } catch (_) {
      loaded = null;
    }
    state.kvAccChartEngines = new Set(loaded || KV_ACC_DEFAULT_CHART_ENGINES);
  }

  function getSeriesValue(seriesObj, c, metric) {
    if (!seriesObj) return null;
    const key = String(c);
    if (metric === "total") {
      if (
        seriesObj.decode_total &&
        typeof seriesObj.decode_total[key] === "number" &&
        Number.isFinite(seriesObj.decode_total[key])
      ) {
        return seriesObj.decode_total[key];
      }
      if (
        seriesObj.decode_per_user &&
        typeof seriesObj.decode_per_user[key] === "number" &&
        Number.isFinite(seriesObj.decode_per_user[key])
      ) {
        return seriesObj.decode_per_user[key] * c;
      }
      return null;
    }
    if (
      seriesObj.decode_per_user &&
      typeof seriesObj.decode_per_user[key] === "number" &&
      Number.isFinite(seriesObj.decode_per_user[key])
    ) {
      return seriesObj.decode_per_user[key];
    }
    if (
      seriesObj.decode_total &&
      typeof seriesObj.decode_total[key] === "number" &&
      Number.isFinite(seriesObj.decode_total[key])
    ) {
      return seriesObj.decode_total[key] / c;
    }
    return null;
  }

  function getVisibleEngines(card) {
    return (card?.engines || []).filter((eng) => {
      if (state.publicPreview && eng.public === false) return false;
      return true;
    });
  }

  function getHiddenEngineSet(cardId) {
    let hidden = state.engineCompareHiddenByCard.get(cardId);
    if (!hidden) {
      hidden = new Set();
      state.engineCompareHiddenByCard.set(cardId, hidden);
    }
    return hidden;
  }

  function getSelectedEngines(card) {
    const allEngines = getVisibleEngines(card);
    const hidden = state.engineCompareHiddenByCard.get(card?.id);
    if (!hidden || hidden.size === 0) return allEngines;
    return allEngines.filter((eng) => !hidden.has(eng.id));
  }

  function getPrefillValue(eng, ctx) {
    if (!eng || !eng.prefill) return null;
    const v = eng.prefill[ctx];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  }

  function formatCompactTokS(val) {
    if (typeof val !== "number" || !Number.isFinite(val)) return "";
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k`;
    return String(Math.round(val));
  }

  function getTopEngineIds(card, limit = 3) {
    const allEngines = getVisibleEngines(card);
    const scoreOf = (eng) => {
      let best = -1;
      for (const c of CONCURRENCIES) {
        const v = getSeriesValue(eng, c, state.metric);
        if (typeof v === "number" && v > best) best = v;
      }
      if (best >= 0) return best;
      const c1 = getSeriesValue(eng, 1, "per_user");
      if (typeof c1 === "number") return c1;
      const pf2k = getPrefillValue(eng, "2Ki");
      return pf2k !== null ? pf2k / 1000 : -1;
    };
    return [...allEngines]
      .sort((a, b) => scoreOf(b) - scoreOf(a))
      .slice(0, Math.min(limit, allEngines.length))
      .map((eng) => eng.id);
  }

  function getHighestMeasuredConcurrency(seriesObj, metric) {
    for (let i = CONCURRENCIES.length - 1; i >= 0; i -= 1) {
      const c = CONCURRENCIES[i];
      const v = getSeriesValue(seriesObj, c, metric);
      if (typeof v === "number") {
        return { c, val: v };
      }
    }
    return null;
  }

  function updateSectionNavVisibility() {
    if (!dom.sectionNav) return;
    dom.sectionNav.querySelectorAll("[data-nav-target]").forEach((link) => {
      const targetId = link.dataset.navTarget;
      const targetEl = document.getElementById(targetId);
      const isHidden = !targetEl || targetEl.hidden;
      link.classList.toggle("is-hidden", isHidden);
      if (isHidden) {
        link.setAttribute("aria-disabled", "true");
        link.setAttribute("tabindex", "-1");
      } else {
        link.removeAttribute("aria-disabled");
        link.removeAttribute("tabindex");
      }
    });
  }

  function getVisibleSeries(profile) {
    return (profile.series || []).filter((s) => {
      if (state.publicPreview && s.public === false) return false;
      return state.enabledSeriesGroups.has(s.group);
    });
  }

  function getCommandSeries(profile) {
    return (profile.series || []).filter((s) => {
      if (state.publicPreview && s.public === false) return false;
      return true;
    });
  }

  function parseIsoDateDayNum(dateStr) {
    if (typeof dateStr !== "string") return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const ms = Date.UTC(y, mo - 1, d);
    const dt = new Date(ms);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      return null;
    }
    return Math.floor(ms / 86400000);
  }

  function getSnapshotTimestamp(entry) {
    if (!entry || typeof entry !== "object") return "";
    for (const key of ["measured_utc", "timestamp_utc", "updated_utc"]) {
      const val = entry[key];
      if (typeof val === "string" && val.trim()) return val.trim();
    }
    return "";
  }

  function pickNewestSnapshot(list) {
    if (!Array.isArray(list) || !list.length) return null;
    let best = list[0];
    let bestTs = getSnapshotTimestamp(best);
    for (let i = 1; i < list.length; i += 1) {
      const cand = list[i];
      const candTs = getSnapshotTimestamp(cand);
      if (candTs && (!bestTs || candTs > bestTs)) {
        best = cand;
        bestTs = candTs;
      }
    }
    return best;
  }

  function resolveCompareSlots() {
    const manifest = state.manifest;
    if (!manifest || !Array.isArray(manifest.snapshots)) {
      return {
        dailySlots: COMPARE_DAY_SLOTS.map((days, idx) => ({ days, styleIdx: idx, snap: null })),
        extraSnapshots: [],
        styleIndexById: new Map(),
        orderedHistoryIds: []
      };
    }

    const baseMeta = getSnapshotMeta(state.baseSnapshotId);
    const baseDayNum = parseIsoDateDayNum(baseMeta?.date);
    const candidates = manifest.snapshots.filter(
      (s) => s.id !== state.baseSnapshotId && s.data_mode !== "prototype_dummy"
    );

    const usedIds = new Set();
    const dailySlots = COMPARE_DAY_SLOTS.map((days, idx) => {
      let matched = null;
      if (baseDayNum !== null) {
        const sameDayMatches = candidates.filter((s) => {
          if (usedIds.has(s.id)) return false;
          const dNum = parseIsoDateDayNum(s.date);
          return dNum !== null && baseDayNum - dNum === days;
        });
        matched = pickNewestSnapshot(sameDayMatches);
      }
      if (!matched && baseDayNum === null) {
        const expectedShort = I18N.daysAgo(days);
        const labelMatches = candidates.filter((s) => {
          if (usedIds.has(s.id)) return false;
          return (
            s.short_label === expectedShort ||
            (typeof s.label === "string" && s.label.startsWith(`${expectedShort} `))
          );
        });
        matched = pickNewestSnapshot(labelMatches);
      }
      if (matched) {
        usedIds.add(matched.id);
      }
      return { days, styleIdx: idx, snap: matched };
    });

    // Strictly cap comparison slots to 1/2/4/6 days before Latest (1 representative each).
    const extraSnapshots = [];

    const styleIndexById = new Map();
    const orderedHistoryIds = [];
    for (const slot of dailySlots) {
      if (slot.snap) {
        styleIndexById.set(slot.snap.id, slot.styleIdx);
        orderedHistoryIds.push(slot.snap.id);
      }
    }

    return { dailySlots, extraSnapshots, styleIndexById, orderedHistoryIds };
  }

  function getOrderedSelectedOverlayIds() {
    if (!state.manifest) return [];
    const { orderedHistoryIds } = resolveCompareSlots();
    return orderedHistoryIds.filter((id) => state.selectedOverlayIds.has(id));
  }

  function getSnapshotMeta(id) {
    if (!state.manifest) return null;
    return state.manifest.snapshots.find((s) => s.id === id) || null;
  }

  const RECOMMENDED_PROFILE_ORDER = [
    "r9700x1-qwen4-35b",
    "r9700x2-tp2-qwen4-35b",
    "r9700x2-tp2-mistral5-nano-exl3",
    "r9700x2-tp2-mistral5-nano-mxfp4",
    "r9700x2-layer-mistral5-nano-llama-cpp",
    "r9700x4-tp4-qwen38-flash-next",
  ];
  function getActiveProfiles(snap) {
    const raw = Array.isArray(snap?.profiles) ? snap.profiles : [];
    const order = (snap?.date || "") <= "2026-12-19"
      ? [...RECOMMENDED_PROFILE_ORDER, "r9700x4-tp4-ep1-hy4-flash"] : RECOMMENDED_PROFILE_ORDER;
    return order.map((id) =>
      raw.find((p) => p?.id === id && (p.public === undefined || p.public === true))
    ).filter(Boolean);
  }

  function findMatchingProfile(snapshotId, profileId) {
    const snap = state.snapshotsById.get(snapshotId);
    return getActiveProfiles(snap).find((p) => p.id === profileId) || null;
  }

  function findMatchingSeries(profile, seriesId) {
    if (!profile || !profile.series) return null;
    return profile.series.find((s) => s.id === seriesId && (!state.publicPreview || s.public !== false)) || null;
  }

  function applyTheme(theme) {
    state.theme = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    try {
      localStorage.setItem("shelf-bench-theme", state.theme);
    } catch (_) {
      // ignore storage errors
    }
    dom.themeLabel.textContent = state.theme === "dark" ? "Dark" : "Light";
    dom.themeIcon.innerHTML =
      state.theme === "dark"
        ? `<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"/></svg>`
        : `<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor"><path fill-rule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clip-rule="evenodd"/></svg>`;
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem("shelf-bench-theme");
    } catch (_) {
      saved = null;
    }
    applyTheme(saved || "dark");
  }

  function getHistoryIndex(snapshotId) {
    if (!state.manifest) return 0;
    const { styleIndexById } = resolveCompareSlots();
    const idx = styleIndexById.get(snapshotId);
    return typeof idx === "number" ? idx : 0;
  }

  function renderSnapshotSelector() {
    const manifest = state.manifest;
    if (!manifest) return;

    const baseMeta = getSnapshotMeta(state.baseSnapshotId);
    const { dailySlots } = resolveCompareSlots();

    const parts = [];
    if (baseMeta) {
      parts.push(`
        <div class="snap-pill base" title="${escapeHtml(baseMeta.note || "")}">
          <svg class="line-sample" viewBox="0 0 26 8" aria-hidden="true">
            <line x1="1" y1="4" x2="25" y2="4" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" />
          </svg>
          <strong>${escapeHtml(baseMeta.label)}</strong>
          <span class="snap-commit">${escapeHtml(baseMeta.commit)}</span>
        </div>
      `);
    }

    dailySlots.forEach((slot) => {
      const chipDash = OVERLAY_CHIP_DASHES[slot.styleIdx % OVERLAY_CHIP_DASHES.length];
      if (slot.snap) {
        const snap = slot.snap;
        const checked = state.selectedOverlayIds.has(snap.id);
        const relLabel = I18N.daysAgo(slot.days);
        const displayLabel = snap.date ? `${relLabel} (${snap.date})` : (snap.label || relLabel);
        parts.push(`
          <label class="snap-pill overlay ${checked ? "selected" : ""}" data-compare-slot="${slot.days}" title="${escapeHtml(snap.note || "")}">
            <input type="checkbox" data-overlay-id="${escapeHtml(snap.id)}" ${checked ? "checked" : ""} />
            <svg class="line-sample" viewBox="0 0 26 8" aria-hidden="true">
              <line x1="1" y1="4" x2="25" y2="4" stroke="var(--accent)" stroke-width="2" stroke-dasharray="${chipDash}" opacity="0.9" />
            </svg>
            <span>${escapeHtml(displayLabel)}</span>
            <span class="snap-commit">${escapeHtml(snap.commit)}</span>
          </label>
        `);
      } else {
        parts.push(`
          <label class="snap-pill overlay disabled" data-compare-slot="${slot.days}" aria-disabled="true" title="${escapeHtml(I18N.compareSlotPendingTitle)}">
            <input type="checkbox" disabled tabindex="-1" aria-disabled="true" />
            <svg class="line-sample" viewBox="0 0 26 8" aria-hidden="true">
              <line x1="1" y1="4" x2="25" y2="4" stroke="var(--text-muted)" stroke-width="2" stroke-dasharray="${chipDash}" opacity="0.55" />
            </svg>
            <span>${escapeHtml(I18N.daysAgo(slot.days))} <span class="snap-unmeasured">${escapeHtml(I18N.unmeasuredTag)}</span></span>
          </label>
        `);
      }
    });

    parts.push(`<div class="snapshot-rule-note" data-snapshot-rule-note="true">${escapeHtml(I18N.snapshotRuleNote)}</div>`);

    if (manifest.snapshots.some((s) => s.date > "2026-12-19")) {
      const links = manifest.snapshots.filter((s) => s.id !== state.baseSnapshotId &&
        (s.date <= "2026-12-19" || s.id === manifest.default_snapshot_id))
        .sort((a, b) => b.date.localeCompare(a.date));
      if (links.length) {
        parts.push(`<div class="snapshot-rule-note">${escapeHtml(I18N.archiveLabel)} ${links.map((s) =>
          `<a href="?snapshot=${encodeURIComponent(s.id)}">${escapeHtml(s.date)}</a>`).join(" · ")}</div>`);
      }
    }
    dom.snapshotSelector.innerHTML = parts.join("");
  }

  function renderPublicPreviewState(baseSnap) {
    let hiddenCount = 0;
    const activeProfiles = getActiveProfiles(baseSnap);
    for (const p of activeProfiles) {
      for (const s of p.series || []) {
        if (s.public === false) hiddenCount += 1;
      }
    }
    if (dom.publicPreviewBanner) {
      dom.publicPreviewBanner.hidden = !state.publicPreview;
      if (state.publicPreview && dom.publicPreviewText) {
        dom.publicPreviewText.textContent = I18N.publicPreviewBanner(hiddenCount);
      }
    }
    return hiddenCount;
  }

  function renderProfilesSectionHead(visibleCount, totalCount) {
    if (!dom.profilesSectionHead) return;
    const metricMeta = getMetricMeta();
    dom.profilesSectionHead.innerHTML = `
      <div class="section-head-text">
        <h2 class="kv-section-title">${escapeHtml(I18N.profilesSectionTitle(totalCount))}</h2>
        <span class="kv-section-sub">${escapeHtml(I18N.profilesSectionSub(visibleCount, totalCount))}</span>
      </div>
      <div class="section-metric-control">
        ${renderMetricToggleHtml(I18N.profilesMetricAria)}
        <span class="section-metric-formula">${escapeHtml(metricMeta.formulaNote)}</span>
      </div>
    `;
  }

  function renderSummaryStrip(visibleProfiles, totalProfilesCount, hiddenPrivateCount) {
    let bestC1 = { val: 0, label: "—", series: "" };
    let bestC16Total = { val: 0, label: "—", series: "" };
    let best128k = { val: 0, label: "—" };

    for (const p of visibleProfiles) {
      const vSeries = getVisibleSeries(p);
      for (const s of vSeries) {
        const c1 = getSeriesValue(s, 1, "per_user");
        if (typeof c1 === "number" && c1 > bestC1.val) {
          bestC1 = { val: c1, label: `${p.model} · ${p.gpu_label} (${p.topology})`, series: s.label };
        }
        const c16t = getSeriesValue(s, 16, "total");
        if (typeof c16t === "number" && c16t > bestC16Total.val) {
          bestC16Total = { val: c16t, label: `${p.model} · ${p.gpu_label} (${p.topology})`, series: s.label };
        }
      }
      const lc128 = (p.long_context || []).find((r) => r.ctx === "128Ki");
      if (Number.isFinite(lc128?.decode_tok_s) && lc128.decode_tok_s > best128k.val) {
        best128k = { val: lc128.decode_tok_s, label: `${p.model} · ${p.gpu_label} (${p.topology})` };
      }
    }

    const overlayIds = getOrderedSelectedOverlayIds();
    const compareText =
      overlayIds.length === 0
        ? I18N.overlayNone
        : I18N.overlayList(overlayIds.map((id) => getSnapshotMeta(id)?.short_label || id).join(" / "));

    dom.summaryStrip.innerHTML = `
      <div class="kpi-tile ${state.metric === "per_user" ? "metric-active" : ""}">
        <span class="kpi-label">${escapeHtml(I18N.kpiBestC1)}</span>
        <div class="kpi-value-row tabular">
          <span class="kpi-value">${bestC1.val > 0 ? formatNum(bestC1.val, 1) : "—"}</span>
          <span class="kpi-unit">tok/s/user</span>
        </div>
        <span class="kpi-sub">${escapeHtml(bestC1.series ? `${bestC1.series} · ${bestC1.label}` : I18N.kpiNoMatch)}</span>
      </div>

      <div class="kpi-tile ${state.metric === "total" ? "metric-active" : ""}">
        <span class="kpi-label">${escapeHtml(I18N.kpiBestC16)}</span>
        <div class="kpi-value-row tabular">
          <span class="kpi-value">${bestC16Total.val > 0 ? formatNum(bestC16Total.val, 1) : "—"}</span>
          <span class="kpi-unit">tok/s</span>
        </div>
        <span class="kpi-sub">${escapeHtml(bestC16Total.series ? `${bestC16Total.series} · ${bestC16Total.label}` : I18N.kpiNoMatch)}</span>
      </div>

      <div class="kpi-tile">
        <span class="kpi-label">${escapeHtml(I18N.kpiBest128k)}</span>
        <div class="kpi-value-row tabular">
          <span class="kpi-value">${best128k.val > 0 ? formatNum(best128k.val, 1) : "—"}</span>
          <span class="kpi-unit">tok/s</span>
        </div>
        <span class="kpi-sub">${escapeHtml(best128k.label)}</span>
      </div>

      <div class="kpi-tile">
        <span class="kpi-label">${escapeHtml(I18N.kpiVisibleProfiles)}</span>
        <div class="kpi-value-row tabular">
          <span class="kpi-value">${visibleProfiles.length}</span>
          <span class="kpi-unit">${escapeHtml(I18N.kpiProfilesUnit(totalProfilesCount))}</span>
        </div>
        <span class="kpi-sub">${escapeHtml(compareText)}${state.publicPreview ? escapeHtml(I18N.kpiPrivateExcluded(hiddenPrivateCount)) : ""}</span>
      </div>
    `;
  }

  function niceMax(rawMax) {
    if (!Number.isFinite(rawMax) || rawMax <= 0) return 100;
    const padded = rawMax * 1.12;
    const magnitude = Math.pow(10, Math.floor(Math.log10(padded)));
    if (!Number.isFinite(padded) || !magnitude) return Math.max(rawMax, 1);
    const norm = padded / magnitude;
    let step;
    if (norm <= 1.2) step = 1.2;
    else if (norm <= 1.5) step = 1.5;
    else if (norm <= 2.0) step = 2.0;
    else if (norm <= 2.5) step = 2.5;
    else if (norm <= 3.0) step = 3.0;
    else if (norm <= 4.0) step = 4.0;
    else if (norm <= 5.0) step = 5.0;
    else if (norm <= 6.0) step = 6.0;
    else if (norm <= 8.0) step = 8.0;
    else step = 10.0;
    return Number.isFinite(step * magnitude) ? step * magnitude : rawMax;
  }

  function computeNiceTicks(rawMax, count = 4) {
    const yMax = niceMax(rawMax);
    const steps = Number.isFinite(count) && count > 0 ? Math.min(100, Math.max(1, Math.floor(count))) : 4;
    const ticks = [];
    for (let i = 0; i <= steps; i += 1) {
      ticks.push(yMax * (i / steps));
    }
    return ticks;
  }

  function renderMarkerSvg(shape, x, y, r, color, filled, strokeBg) {
    const fillAttr = filled ? color : strokeBg;
    const strokeAttr = filled ? strokeBg : color;
    const sw = filled ? 2.0 : 2.2;

    if (shape === "square") {
      const s = r * 0.98;
      return `<rect x="${(x - s).toFixed(1)}" y="${(y - s).toFixed(1)}" width="${(s * 2).toFixed(1)}" height="${(s * 2).toFixed(1)}" rx="2" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${sw}" />`;
    }
    if (shape === "diamond") {
      const d = r * 1.18;
      const pts = `${x},${y - d} ${x + d},${y} ${x},${y + d} ${x - d},${y}`;
      return `<polygon points="${pts}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${sw}" />`;
    }
    if (shape === "star") {
      const outer = r * 1.38;
      const inner = r * 0.52;
      const pts = [
        `${x},${y - outer}`,
        `${x + inner},${y - inner}`,
        `${x + outer},${y}`,
        `${x + inner},${y + inner}`,
        `${x},${y + outer}`,
        `${x - inner},${y + inner}`,
        `${x - outer},${y}`,
        `${x - inner},${y - inner}`
      ].join(" ");
      return `<polygon points="${pts}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${sw}" />`;
    }
    if (shape === "hex") {
      const rx = r * 1.16;
      const ry = r * 1.02;
      const pts = [
        `${x},${y - ry}`,
        `${x + rx * 0.86},${y - ry * 0.5}`,
        `${x + rx * 0.86},${y + ry * 0.5}`,
        `${x},${y + ry}`,
        `${x - rx * 0.86},${y + ry * 0.5}`,
        `${x - rx * 0.86},${y - ry * 0.5}`
      ].join(" ");
      return `<polygon points="${pts}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${sw}" />`;
    }
    if (shape === "inv-triangle") {
      const h = r * 1.22;
      const w = r * 1.18;
      const pts = `${x},${y + h} ${x + w},${y - h * 0.78} ${x - w},${y - h * 0.78}`;
      return `<polygon points="${pts}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${sw}" />`;
    }
    if (shape === "triangle") {
      const h = r * 1.22;
      const w = r * 1.18;
      const pts = `${x},${y - h} ${x + w},${y + h * 0.78} ${x - w},${y + h * 0.78}`;
      return `<polygon points="${pts}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${sw}" />`;
    }
    if (shape === "pentagon") {
      const pr = r * 1.22;
      const pts = [0, 1, 2, 3, 4].map((i) => {
        const ang = (-90 + i * 72) * (Math.PI / 180);
        return `${(x + pr * Math.cos(ang)).toFixed(1)},${(y + pr * Math.sin(ang)).toFixed(1)}`;
      }).join(" ");
      return `<polygon points="${pts}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${sw}" />`;
    }
    if (shape === "plus") {
      const a = r * 1.22;
      const b = r * 0.44;
      const pts = [
        `${x - b},${y - a}`,
        `${x + b},${y - a}`,
        `${x + b},${y - b}`,
        `${x + a},${y - b}`,
        `${x + a},${y + b}`,
        `${x + b},${y + b}`,
        `${x + b},${y + a}`,
        `${x - b},${y + a}`,
        `${x - b},${y + b}`,
        `${x - a},${y + b}`,
        `${x - a},${y - b}`,
        `${x - b},${y - b}`
      ].join(" ");
      return `<polygon points="${pts}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${sw}" />`;
    }
    if (shape === "ring") {
      const rr = (r * 0.96).toFixed(1);
      return `<g><circle cx="${x}" cy="${y}" r="${(r * 1.12).toFixed(1)}" fill="${strokeBg}" stroke="${strokeBg}" stroke-width="1.4" /><circle cx="${x}" cy="${y}" r="${rr}" fill="${strokeBg}" stroke="${color}" stroke-width="2.6" /></g>`;
    }
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${sw}" />`;
  }

  function getProfileConcurrencies(profile, overlayIds = []) {
    const has32 = (p) =>
      (p?.series || []).some(
        (s) =>
          typeof getSeriesValue(s, 32, "per_user") === "number" ||
          typeof getSeriesValue(s, 32, "total") === "number"
      );
    if (has32(profile)) return [1, 2, 4, 8, 16, 32];
    for (const ovId of overlayIds) {
      if (has32(findMatchingProfile(ovId, profile.id))) return [1, 2, 4, 8, 16, 32];
    }
    return CONCURRENCIES;
  }

  function buildChartSvg(profile, visibleSeries, overlayIds) {
    if (!visibleSeries.length) {
      return `<div class="chart-empty">${escapeHtml(I18N.chartEmptySeries)}</div>`;
    }

    const profileConcs = getProfileConcurrencies(profile, overlayIds);

    // Height:Width = 3:4 (4:3 landscape chart)
    const W = 800;
    const H = 600;
    const pad = { top: 34, right: 34, bottom: 48, left: 68 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    // Collect all values for Y scale
    let rawMax = 0;
    for (const s of visibleSeries) {
      for (const c of profileConcs) {
        const v = getSeriesValue(s, c, state.metric);
        if (typeof v === "number" && v > rawMax) rawMax = v;
      }
      for (const ovId of overlayIds) {
        const ovProfile = findMatchingProfile(ovId, profile.id);
        const ovSeries = findMatchingSeries(ovProfile, s.id);
        if (!ovSeries) continue;
        for (const c of profileConcs) {
          const v = getSeriesValue(ovSeries, c, state.metric);
          if (typeof v === "number" && v > rawMax) rawMax = v;
        }
      }
    }

    const yMax = niceMax(rawMax);
    const tickCount = 5;
    const xPos = (idx) => pad.left + (plotW * idx) / (profileConcs.length - 1);
    const yPos = (val) => pad.top + plotH * (1 - Math.max(0, val) / yMax);
    const bgSurface = getCssVar("--bg-surface") || "#111621";

    const gridLines = [];
    for (let i = 0; i <= tickCount; i += 1) {
      const val = (yMax * i) / tickCount;
      const y = yPos(val);
      const cls = i === 0 ? "chart-axis" : "chart-grid";
      gridLines.push(`<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" class="${cls}" />`);
      gridLines.push(
        `<text x="${pad.left - 11}" y="${(y + 4.5).toFixed(1)}" text-anchor="end" class="chart-tick-label">${escapeHtml(formatInt(val))}</text>`
      );
    }

    const xLabels = profileConcs.map((c, idx) => {
      const x = xPos(idx);
      return `
        <line x1="${x.toFixed(1)}" y1="${pad.top + plotH}" x2="${x.toFixed(1)}" y2="${pad.top + plotH + 7}" class="chart-axis" />
        <text x="${x.toFixed(1)}" y="${H - 15}" text-anchor="middle" class="chart-x-label">c=${c}</text>
      `;
    }).join("");

    // Draw historical overlay curves first (behind current solid curves)
    const overlayLayers = [];
    overlayIds.forEach((ovId) => {
      const ovProfile = findMatchingProfile(ovId, profile.id);
      if (!ovProfile) return;
      const histIdx = getHistoryIndex(ovId);
      const style = OVERLAY_CHART_STYLES[histIdx % OVERLAY_CHART_STYLES.length];

      for (const s of visibleSeries) {
        const ovSeries = findMatchingSeries(ovProfile, s.id);
        if (!ovSeries) continue;
        const meta = SERIES_META[s.group] || SERIES_META.ar;
        const color = getCssVar(meta.colorVar) || "#38bdf8";

        const pts = [];
        for (let idx = 0; idx < profileConcs.length; idx += 1) {
          const v = getSeriesValue(ovSeries, profileConcs[idx], state.metric);
          if (typeof v === "number") {
            pts.push({ x: xPos(idx), y: yPos(v) });
          }
        }
        if (pts.length >= 2) {
          const d = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
          overlayLayers.push(
            `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-dasharray="${style.dash}" stroke-linecap="round" stroke-linejoin="round" opacity="${style.opacity}" />`
          );
        }
        for (const pt of pts) {
          overlayLayers.push(
            `<g opacity="${style.opacity}">${renderMarkerSvg(meta.shape, Number(pt.x.toFixed(1)), Number(pt.y.toFixed(1)), 4.2, color, false, bgSurface)}</g>`
          );
        }
      }
    });

    // Draw current solid curves
    const currentLayers = [];
    for (const s of visibleSeries) {
      const meta = SERIES_META[s.group] || SERIES_META.ar;
      const color = getCssVar(meta.colorVar) || "#38bdf8";
      const pts = [];
      for (let idx = 0; idx < profileConcs.length; idx += 1) {
        const v = getSeriesValue(s, profileConcs[idx], state.metric);
        if (typeof v === "number") {
          pts.push({ x: xPos(idx), y: yPos(v), val: v, idx });
        }
      }
      if (pts.length >= 2) {
        const d = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
        const dashAttr = meta.dash ? ` stroke-dasharray="${meta.dash}"` : "";
        currentLayers.push(
          `<path d="${d}" fill="none" stroke="${color}" stroke-width="3.2"${dashAttr} stroke-linecap="round" stroke-linejoin="round" />`
        );
      }
      for (const pt of pts) {
        currentLayers.push(
          renderMarkerSvg(meta.shape, Number(pt.x.toFixed(1)), Number(pt.y.toFixed(1)), 5.8, color, true, bgSurface)
        );
      }
    }

    // Hover crosshair + column hitboxes
    const colWidth = plotW / (profileConcs.length - 1);
    const hitCols = profileConcs.map((c, idx) => {
      const cx = xPos(idx);
      const xStart = idx === 0 ? pad.left - 18 : cx - colWidth / 2;
      const xEnd = idx === profileConcs.length - 1 ? W - pad.right + 18 : cx + colWidth / 2;
      return `<rect x="${xStart.toFixed(1)}" y="${pad.top - 10}" width="${(xEnd - xStart).toFixed(1)}" height="${plotH + 22}" class="chart-hit-col" data-profile-id="${escapeHtml(profile.id)}" data-c-index="${idx}" data-c="${c}" data-cx="${cx.toFixed(1)}" />`;
    }).join("");

    const metricMeta = getMetricMeta();

    return `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escapeHtml(I18N.profileChartAria(profile.model, profile.gpu_label, metricMeta.axisLabel))}">
        <text x="${pad.left}" y="20" class="chart-tick-label">${escapeHtml(metricMeta.axisLabel)}</text>
        <text x="${W - pad.right}" y="20" text-anchor="end" class="chart-metric-sub">${escapeHtml(metricMeta.englishLabel)}</text>
        ${gridLines.join("")}
        ${xLabels}
        <line x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" class="chart-crosshair" data-crosshair="${escapeHtml(profile.id)}" />
        ${overlayLayers.join("")}
        ${currentLayers.join("")}
        ${hitCols}
      </svg>
    `;
  }

  function renderProfileCard(profile, overlayIds) {
    const visibleSeries = getVisibleSeries(profile);
    const commandSeries = getCommandSeries(profile);
    const primaryCompareId = overlayIds[0] || null;
    const primaryCompareProfile = primaryCompareId ? findMatchingProfile(primaryCompareId, profile.id) : null;
    const primaryCompareMeta = primaryCompareId ? getSnapshotMeta(primaryCompareId) : null;
    const metricMeta = getMetricMeta();

    // Peak callout on top-right of card
    const profileConcs = getProfileConcurrencies(profile, overlayIds);
    const targetC = state.metric === "total" ? (profileConcs.includes(32) ? 32 : 16) : 1;
    let peakVal = null;
    let peakSeries = null;
    for (const s of visibleSeries) {
      const v = getSeriesValue(s, targetC, state.metric);
      if (typeof v === "number" && (peakVal === null || v > peakVal)) {
        peakVal = v;
        peakSeries = s;
      }
    }
    let peakDeltaHtml = "";
    if (peakSeries && primaryCompareProfile) {
      const prevSeries = findMatchingSeries(primaryCompareProfile, peakSeries.id);
      const prevVal = prevSeries ? getSeriesValue(prevSeries, targetC, state.metric) : null;
      const d = computeDelta(peakVal, prevVal);
      if (d) {
        peakDeltaHtml = `<span class="delta-inline ${d.cls}" title="vs ${escapeHtml(primaryCompareMeta?.label || "")}">${d.pctText}</span>`;
      }
    }

    // Legend row
    const legendItems = visibleSeries
      .map((s) => {
        const markerCls =
          s.group === "ar" ? "marker-ar" : s.group === "mtp" ? "marker-mtp" : "marker-dflash";
        const valAtRef = getSeriesValue(s, targetC, state.metric);
        const privateTag = s.public === false ? `<span class="private-tag" title="${escapeHtml(I18N.privateSeriesTitle)}">Local only</span>` : "";
        return `
          <span class="legend-item">
            <span class="marker-swatch ${markerCls}" aria-hidden="true"></span>
            <span>${escapeHtml(s.label)}</span>
            ${privateTag}
            <span class="legend-val tabular">${valAtRef !== null ? `${formatNum(valAtRef, 1)}` : "—"}</span>
          </span>
        `;
      })
      .join("");

    // Prefill summary strip
    const pf = profile.prefill_summary || {};
    const prevPf = primaryCompareProfile?.prefill_summary || null;
    const pfC1Delta = prevPf ? computeDelta(pf.c1?.tok_s, prevPf.c1?.tok_s) : null;
    const pfC16Delta = prevPf ? computeDelta(pf.c16?.tok_s, prevPf.c16?.tok_s) : null;
    const pfC32Delta = prevPf && pf.c32?.tok_s != null ? computeDelta(pf.c32?.tok_s, prevPf.c32?.tok_s) : null;
    const ttftC1Delta = prevPf ? computeLowerIsBetterDelta(pf.c1?.ttft_ms, prevPf.c1?.ttft_ms) : null;
    const ttftC16Delta = prevPf ? computeLowerIsBetterDelta(pf.c16?.ttft_ms, prevPf.c16?.ttft_ms) : null;
    const ttftC32Delta = prevPf && pf.c32?.ttft_ms != null ? computeLowerIsBetterDelta(pf.c32?.ttft_ms, prevPf.c32?.ttft_ms) : null;
    const ttftC1Title = ttftC1Delta && primaryCompareMeta
      ? `TTFT c=1 vs ${primaryCompareMeta.short_label}: ${formatInt(prevPf.c1?.ttft_ms)} ms (${ttftC1Delta.pctText})`
      : "";
    const ttftC16Title = ttftC16Delta && primaryCompareMeta
      ? `TTFT c=16 vs ${primaryCompareMeta.short_label}: ${formatInt(prevPf.c16?.ttft_ms)} ms (${ttftC16Delta.pctText})`
      : "";
    const ttftC32Title = ttftC32Delta && primaryCompareMeta
      ? `TTFT c=32 vs ${primaryCompareMeta.short_label}: ${formatInt(prevPf.c32?.ttft_ms)} ms (${ttftC32Delta.pctText})`
      : "";

    // Long context rows
    const longCtxRows = (profile.long_context || [])
      .map((row) => {
        const prevRow = (primaryCompareProfile?.long_context || []).find((r) => r.ctx === row.ctx);
        const ppDelta = prevRow ? computeDelta(row.prefill_tok_s, prevRow.prefill_tok_s) : null;
        const tgDelta = prevRow ? computeDelta(row.decode_tok_s, prevRow.decode_tok_s) : null;
        const ppTitle = prevRow && primaryCompareMeta
          ? `vs ${primaryCompareMeta.short_label}: ${formatInt(prevRow.prefill_tok_s)} tok/s (${ppDelta?.ratioText || ""})`
          : "";
        const tgTitle = prevRow && primaryCompareMeta
          ? `vs ${primaryCompareMeta.short_label}: ${formatNum(prevRow.decode_tok_s, 1)} tok/s (${tgDelta?.ratioText || ""})`
          : "";
        return `
          <tr>
            <td>${escapeHtml(row.ctx)}</td>
            <td class="tabular" title="${escapeHtml(ppTitle)}">
              <span class="cell-main">${formatInt(row.prefill_tok_s)}</span>
              ${ppDelta ? `<span class="delta-inline ${ppDelta.cls}">${ppDelta.pctText}</span>` : ""}
            </td>
            <td class="tabular" title="${escapeHtml(tgTitle)}">
              <span class="cell-main">${formatNum(row.decode_tok_s, 1)}</span>
              ${tgDelta ? `<span class="delta-inline ${tgDelta.cls}">${tgDelta.pctText}</span>` : ""}
            </td>
          </tr>
        `;
      })
      .join("");

    // Command bar state
    let activeCmdSeriesId = state.activeCommandByProfile.get(profile.id);
    if (!commandSeries.some((s) => s.id === activeCmdSeriesId)) {
      activeCmdSeriesId = commandSeries[0]?.id || null;
      if (activeCmdSeriesId) {
        state.activeCommandByProfile.set(profile.id, activeCmdSeriesId);
      }
    }
    const activeCmdObj = commandSeries.find((s) => s.id === activeCmdSeriesId) || commandSeries[0];
    const isExpanded = state.expandedCommandProfiles.has(profile.id);
    const cmdTabsHtml = commandSeries
      .map((s) => {
        const active = s.id === activeCmdSeriesId ? "active" : "";
        return `<button type="button" class="cmd-tab ${active}" data-cmd-profile="${escapeHtml(profile.id)}" data-cmd-series="${escapeHtml(s.id)}">${escapeHtml(s.label)}</button>`;
      })
      .join("");

    const gpuCls = `gpu-${profile.gpu_count}`;

    return `
      <article class="profile-card" data-profile-id="${escapeHtml(profile.id)}">
        <div class="card-header">
          <div class="card-header-main">
            <div class="badge-row">
              <span class="gpu-badge ${escapeHtml(gpuCls)}">${escapeHtml(profile.gpu_label)}</span>
              <span class="meta-pill mono">${escapeHtml(profile.topology)}</span>
              <span class="meta-pill bench-pill">bench: ${escapeHtml(profile.benchmark)}</span>
            </div>
            <div class="model-line">
              <h2 class="model-name">${escapeHtml(profile.model)}</h2>
              <span class="quant-meta">${escapeHtml(profile.quant)} · ${escapeHtml(kvFormatLabel(profile.kv_dtype))}</span>
            </div>
          </div>

          <div class="card-callout">
            <div class="callout-label">${escapeHtml(state.metric === "total" ? (targetC === 32 ? I18N.peakTotalCallout32 : I18N.peakTotalCallout) : I18N.peakPerUserCallout)}</div>
            <div class="callout-value tabular">${peakVal !== null ? formatNum(peakVal, 1) : "—"}</div>
            <div class="callout-sub">
              <span>${escapeHtml(peakSeries ? `${peakSeries.label} · ${metricMeta.shortUnit}` : "—")}</span>
              ${peakDeltaHtml}
            </div>
          </div>
        </div>

        <div class="card-legend">
          <div class="legend-series-list">${legendItems || `<span class="legend-val">${escapeHtml(I18N.legendNoSeries)}</span>`}</div>
          <span class="legend-axis-hint">${escapeHtml(metricMeta.hint)}</span>
        </div>

        <div class="chart-wrap">
          ${buildChartSvg(profile, visibleSeries, overlayIds)}
          ${profile.note ? `<p class="measurement-caption">${escapeHtml(profile.note)}</p>` : ""}
        </div>

        <div class="prefill-strip">
          <span class="prefill-title">Prefill (${formatInt(pf.prompt_tokens ?? 512)} tok · ${escapeHtml(profile.benchmark)})</span>
          <div class="prefill-items tabular">
            <span class="prefill-item">
              <span class="prefill-c">c=1</span>
              <span class="prefill-speed">${formatInt(pf.c1?.tok_s)} tok/s</span>
              <span class="prefill-ttft" title="${escapeHtml(ttftC1Title)}">TTFT ${formatInt(pf.c1?.ttft_ms)} ms</span>
              ${pfC1Delta ? `<span class="delta-inline ${pfC1Delta.cls}" title="Prefill c=1 vs ${escapeHtml(primaryCompareMeta?.short_label || "")}">${pfC1Delta.pctText}</span>` : ""}
            </span>
            <span class="prefill-item">
              <span class="prefill-c">c=16</span>
              <span class="prefill-speed">${formatInt(pf.c16?.tok_s)} tok/s</span>
              <span class="prefill-ttft" title="${escapeHtml(ttftC16Title)}">TTFT ${formatInt(pf.c16?.ttft_ms)} ms</span>
              ${pfC16Delta ? `<span class="delta-inline ${pfC16Delta.cls}" title="Prefill c=16 vs ${escapeHtml(primaryCompareMeta?.short_label || "")}">${pfC16Delta.pctText}</span>` : ""}
            </span>
            ${pf.c32?.tok_s != null ? `
            <span class="prefill-item">
              <span class="prefill-c">c=32</span>
              <span class="prefill-speed">${formatInt(pf.c32?.tok_s)} tok/s</span>
              <span class="prefill-ttft" title="${escapeHtml(ttftC32Title)}">TTFT ${formatInt(pf.c32?.ttft_ms)} ms</span>
              ${pfC32Delta ? `<span class="delta-inline ${pfC32Delta.cls}" title="Prefill c=32 vs ${escapeHtml(primaryCompareMeta?.short_label || "")}">${pfC32Delta.pctText}</span>` : ""}
            </span>` : ""}
          </div>
        </div>

        <div class="longctx-section">
          <div class="section-micro-head">
            <span class="section-micro-title">${escapeHtml(I18N.longCtxTitle)}</span>
            <span class="section-micro-note">
              AR · c=1${primaryCompareMeta ? ` · ${escapeHtml(I18N.diffVs(primaryCompareMeta.short_label))}` : ""}
            </span>
          </div>
          <table class="longctx-table">
            <thead>
              <tr>
                <th>Context</th>
                <th>Prefill (tok/s)</th>
                <th>Decode (tok/s)</th>
              </tr>
            </thead>
            <tbody>
              ${longCtxRows}
            </tbody>
          </table>
        </div>

        <div class="cmd-footer">
          <div class="cmd-top">
            <div class="cmd-tabs" role="group" aria-label="${escapeHtml(I18N.cmdTabsAria)}">
              ${cmdTabsHtml}
            </div>
            <div class="cmd-actions">
              <a class="cmd-btn cmd-repro-link" href="./repro/index.html" title="${escapeHtml(I18N.reproLinkTitle)}">
                ${escapeHtml(I18N.reproLinkLabel)}
              </a>
              <button type="button" class="cmd-btn" data-toggle-cmd="${escapeHtml(profile.id)}">
                ${escapeHtml(isExpanded ? I18N.cmdCollapse : I18N.cmdExpand)}
              </button>
              <button type="button" class="cmd-btn" data-copy-cmd="${escapeHtml(profile.id)}" ${activeCmdObj?.command ? "" : "disabled"}>
                ${escapeHtml(I18N.cmdCopy)}
              </button>
            </div>
          </div>
          <div class="cmd-box ${isExpanded ? "expanded" : ""}" data-cmd-text="${escapeHtml(profile.id)}" title="${escapeHtml(I18N.cmdToggleTitle)}">${escapeHtml(activeCmdObj?.command || "")}</div>
        </div>
      </article>
    `;
  }

  function buildKvTierBarSvg(card, ctxObj, overlayIds) {
    const tiers = ctxObj?.tiers || [];
    if (!tiers.length) return "";

    const W = 800;
    const rowH = 44;
    const pad = { top: 30, right: 175, bottom: 30, left: 132 };
    const H = pad.top + rowH * tiers.length + pad.bottom;
    const plotW = W - pad.left - pad.right;

    // Log10 domain: 10 ms (10^1) to 100,000 ms (10^5)
    const minExp = 1;
    const maxExp = 5;
    const xLog = (ms) => {
      const clamped = Math.max(Math.pow(10, minExp), Math.min(Math.pow(10, maxExp), ms));
      const t = (Math.log10(clamped) - minExp) / (maxExp - minExp);
      return pad.left + t * plotW;
    };

    const tickValues = [
      { ms: 10, label: "10 ms" },
      { ms: 100, label: "100 ms" },
      { ms: 1000, label: "1 s" },
      { ms: 10000, label: "10 s" },
      { ms: 100000, label: "100 s" }
    ];

    const gridSvg = tickValues
      .map((tk) => {
        const x = xLog(tk.ms);
        return `
          <line x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${H - pad.bottom}" class="chart-grid" />
          <text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" class="kv-bar-axis-label">${tk.label}</text>
        `;
      })
      .join("");

    const trackBg = getCssVar("--bg-surface-2") || "#161c2a";
    const bgSurface = getCssVar("--bg-surface") || "#111621";

    const rowsSvg = tiers
      .map((tier, idx) => {
        const yTop = pad.top + idx * rowH;
        const barH = 22;
        const barY = yTop + (rowH - barH) / 2;
        const midY = yTop + rowH / 2;
        const meta = TIER_META[tier.id] || TIER_META.cold;
        const color = getCssVar(meta.colorVar) || "#38bdf8";
        const xEnd = xLog(tier.ttft_ms);
        const barW = Math.max(6, xEnd - pad.left);

        // Past snapshot markers on the bar track
        const pastMarkers = overlayIds
          .map((ovId) => {
            const ovCard = findMatchingKvTierCard(ovId, card.id);
            const ovRow = findMatchingKvTierRow(ovCard, ctxObj.ctx, tier.id);
            if (!ovRow || typeof ovRow.ttft_ms !== "number") return "";
            const histIdx = getHistoryIndex(ovId);
            const style = OVERLAY_CHART_STYLES[histIdx % OVERLAY_CHART_STYLES.length];
            const px = xLog(ovRow.ttft_ms);
            return `
              <line x1="${px.toFixed(1)}" y1="${(barY - 3).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(barY + barH + 3).toFixed(1)}"
                    stroke="${color}" stroke-width="2" stroke-dasharray="3 2" opacity="${style.opacity}" />
              <circle cx="${px.toFixed(1)}" cy="${midY.toFixed(1)}" r="3.6" fill="${bgSurface}" stroke="${color}" stroke-width="1.8" opacity="${style.opacity}" />
            `;
          })
          .join("");

        const speedupStr = `${formatNum(tier.speedup_vs_cold, 1)}×`;
        const speedupFill = tier.id === "cold" ? getCssVar("--text-muted") || "#6f7d95" : color;

        return `
          <g>
            <rect x="0" y="${yTop}" width="${W}" height="${rowH}" rx="4" class="kv-bar-hit"
                  data-kv-card="${escapeHtml(card.id)}" data-kv-ctx="${escapeHtml(ctxObj.ctx)}" data-kv-tier="${escapeHtml(tier.id)}" />
            <text x="${pad.left - 12}" y="${(midY + 4.5).toFixed(1)}" text-anchor="end" class="kv-bar-label">${escapeHtml(tier.label)}</text>
            <rect x="${pad.left}" y="${barY.toFixed(1)}" width="${plotW}" height="${barH}" rx="4" fill="${trackBg}" pointer-events="none" />
            <rect x="${pad.left}" y="${barY.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH}" rx="4" fill="${color}" opacity="0.88" pointer-events="none" />
            ${pastMarkers}
            <text x="${(W - pad.right + 12).toFixed(1)}" y="${(midY + 4.5).toFixed(1)}" class="kv-bar-val tabular" pointer-events="none">${escapeHtml(formatTtft(tier.ttft_ms))}</text>
            <text x="${(W - 8).toFixed(1)}" y="${(midY + 4.5).toFixed(1)}" text-anchor="end" fill="${speedupFill}" class="kv-bar-speedup tabular" pointer-events="none">${escapeHtml(speedupStr)}</text>
          </g>
        `;
      })
      .join("");

    return `
      <svg class="kv-bar-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(I18N.kvTierSvgAria(card.model, ctxObj.ctx))}">
        <text x="${pad.left}" y="17" class="kv-bar-axis-label">${escapeHtml(I18N.kvTierAxisLabel)}</text>
        <text x="${(W - pad.right + 12).toFixed(1)}" y="17" class="kv-bar-axis-label">TTFT</text>
        <text x="${(W - 8).toFixed(1)}" y="17" text-anchor="end" class="kv-bar-axis-label">${escapeHtml(I18N.kvTierVsCold)}</text>
        ${gridSvg}
        <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${H - pad.bottom}" class="chart-axis" />
        ${rowsSvg}
      </svg>
    `;
  }

  function renderKvTierCard(card, overlayIds) {
    const contexts = card.contexts || [];
    const activeCtxLabel = state.kvTierCtxByCard.get(card.id) || "128Ki";
    const activeCtxObj = contexts.find((c) => c.ctx === activeCtxLabel) || contexts[contexts.length - 1];
    const primaryCompareId = overlayIds[0] || null;
    const primaryCompareCard = primaryCompareId ? findMatchingKvTierCard(primaryCompareId, card.id) : null;
    const primaryCompareMeta = primaryCompareId ? getSnapshotMeta(primaryCompareId) : null;

    const l1Row = (activeCtxObj?.tiers || []).find((t) => t.id === "l1_vram");
    const l2Row = (activeCtxObj?.tiers || []).find((t) => t.id === "l2_ram");
    const l3Row = (activeCtxObj?.tiers || []).find((t) => t.id === "l3_ssd");

    // Order table contexts with 128Ki first then 16Ki
    const orderedContexts = [...contexts].sort((a, b) => (b.prefix_tokens || 0) - (a.prefix_tokens || 0));

    const tableRowsHtml = orderedContexts
      .map((ctxObj) => {
        const isActive = ctxObj.ctx === activeCtxObj?.ctx;
        const headerRow = `
          <tr class="kv-ctx-divider ${isActive ? "active-ctx" : ""}">
            <td colspan="6">
              ${escapeHtml(I18N.kvTierCtxHeader(ctxObj.ctx, formatInt(ctxObj.prefix_tokens), formatInt(ctxObj.suffix_tokens), isActive))}
            </td>
          </tr>
        `;

        const tierRows = (ctxObj.tiers || [])
          .map((tier) => {
            const meta = TIER_META[tier.id] || TIER_META.cold;
            const prevRow = findMatchingKvTierRow(primaryCompareCard, ctxObj.ctx, tier.id);
            const ttftDelta = prevRow ? computeLowerIsBetterDelta(tier.ttft_ms, prevRow.ttft_ms) : null;
            const tpsDelta = prevRow ? computeDelta(tier.effective_prefill_tps, prevRow.effective_prefill_tps) : null;
            const bwDelta =
              prevRow && typeof tier.restore_gb_s === "number" && typeof prevRow.restore_gb_s === "number"
                ? computeDelta(tier.restore_gb_s, prevRow.restore_gb_s)
                : null;

            const ttftTitle = prevRow && primaryCompareMeta
              ? `vs ${primaryCompareMeta.short_label}: ${formatTtft(prevRow.ttft_ms)}`
              : "";
            const tpsTitle = prevRow && primaryCompareMeta
              ? `vs ${primaryCompareMeta.short_label}: ${formatInt(prevRow.effective_prefill_tps)} tok/s`
              : "";
            const bwTitle = prevRow && primaryCompareMeta && typeof prevRow.restore_gb_s === "number"
              ? `vs ${primaryCompareMeta.short_label}: ${formatNum(prevRow.restore_gb_s, 1)} GB/s`
              : "";

            const bwText = typeof tier.restore_gb_s === "number" ? formatNum(tier.restore_gb_s, 1) : "—";
            const speedupCls = tier.id === "cold" ? "" : "highlight";
            const parityHtml = tier.parity_exact
              ? `<span class="parity-badge">EXACT</span>`
              : `<span class="parity-badge mismatch">DIFF</span>`;

            return `
              <tr>
                <td>
                  <span class="kv-tier-name-cell">
                    <span class="kv-tier-dot" style="background: var(${meta.colorVar});" aria-hidden="true"></span>
                    <span>${escapeHtml(tier.label)}</span>
                  </span>
                </td>
                <td class="tabular" title="${escapeHtml(ttftTitle)}">
                  <span class="cell-main">${escapeHtml(formatTtft(tier.ttft_ms))}</span>
                  ${ttftDelta ? `<span class="delta-inline ${ttftDelta.cls}">${ttftDelta.pctText}</span>` : ""}
                </td>
                <td class="tabular" title="${escapeHtml(tpsTitle)}">
                  <span class="cell-main">${formatInt(tier.effective_prefill_tps)}</span>
                  ${tpsDelta ? `<span class="delta-inline ${tpsDelta.cls}">${tpsDelta.pctText}</span>` : ""}
                </td>
                <td class="tabular">
                  <span class="speedup-pill ${speedupCls}">${formatNum(tier.speedup_vs_cold, 1)}×</span>
                </td>
                <td class="tabular" title="${escapeHtml(bwTitle)}">
                  <span class="cell-main">${bwText}</span>
                  ${bwDelta ? `<span class="delta-inline ${bwDelta.cls}">${bwDelta.pctText}</span>` : ""}
                </td>
                <td>${parityHtml}</td>
              </tr>
            `;
          })
          .join("");

        return headerRow + tierRows;
      })
      .join("");

    const isExpanded = state.expandedKvCmdCards.has(card.id);
    const gpuCls = `gpu-${card.gpu_count}`;

    return `
      <article class="profile-card kv-tier-card" data-kv-card-id="${escapeHtml(card.id)}">
        <div class="card-header">
          <div class="card-header-main">
            <div class="badge-row">
              <span class="gpu-badge ${escapeHtml(gpuCls)}">${escapeHtml(card.gpu_label)}</span>
              <span class="meta-pill mono">${escapeHtml(card.topology)}</span>
              <span class="meta-pill bench-pill">bench: ${escapeHtml(card.benchmark || "prefix-reuse")}</span>
            </div>
            <div class="model-line">
              <h2 class="model-name">${escapeHtml(card.model)}</h2>
              <span class="quant-meta">${escapeHtml(card.quant)} · ${escapeHtml(kvFormatLabel(card.kv_dtype))}</span>
            </div>
          </div>

          <div class="kv-header-right">
            <div class="segmented-control" role="group" aria-label="${escapeHtml(I18N.kvTierPrefixAria)}">
              <button type="button" class="seg-btn ${activeCtxObj?.ctx === "128Ki" ? "active" : ""}" data-kv-switch-card="${escapeHtml(card.id)}" data-kv-switch-ctx="128Ki" aria-pressed="${activeCtxObj?.ctx === "128Ki"}">128Ki</button>
              <button type="button" class="seg-btn ${activeCtxObj?.ctx === "16Ki" ? "active" : ""}" data-kv-switch-card="${escapeHtml(card.id)}" data-kv-switch-ctx="16Ki" aria-pressed="${activeCtxObj?.ctx === "16Ki"}">16Ki</button>
            </div>
            <div class="kv-callout-chips tabular">
              <span>L1 ${l1Row ? `${formatNum(l1Row.speedup_vs_cold, 1)}×` : "—"}</span>
              <span>·</span>
              <span>L2 ${l2Row ? `${formatNum(l2Row.speedup_vs_cold, 1)}×` : "—"}</span>
              <span>·</span>
              <span>L3 ${l3Row ? `${formatNum(l3Row.speedup_vs_cold, 1)}×` : "—"}</span>
            </div>
          </div>
        </div>

        <div class="kv-bar-wrap">
          ${buildKvTierBarSvg(card, activeCtxObj, overlayIds)}
          ${card.note ? `<p class="measurement-caption">${escapeHtml(card.note)}</p>` : ""}
        </div>

        <div class="kv-table-section">
          <div class="section-micro-head">
            <span class="section-micro-title">${escapeHtml(I18N.kvTierTableTitle)}</span>
            <span class="section-micro-note">
              ${escapeHtml(I18N.kvTierSuffixNote(formatInt(card.suffix_tokens || 128)))}${primaryCompareMeta ? ` · ${escapeHtml(I18N.diffVs(primaryCompareMeta.short_label))}` : ""}
            </span>
          </div>
          <div class="kv-table-scroll">
            <table class="kv-tier-table">
              <thead>
                <tr>
                  <th>${escapeHtml(I18N.thTier)}</th>
                  <th>TTFT</th>
                  <th>${escapeHtml(I18N.thEffPrefill)}</th>
                  <th>${escapeHtml(I18N.thSpeedupVsCold)}</th>
                  <th>${escapeHtml(I18N.thRestoreBw)}</th>
                  <th>${escapeHtml(I18N.thParity)}</th>
                </tr>
              </thead>
              <tbody>
                ${tableRowsHtml}
              </tbody>
            </table>
          </div>
        </div>

        <div class="cmd-footer">
          <div class="cmd-top">
            <span class="section-micro-title">${escapeHtml(I18N.kvTierCmdTitle)}</span>
            <div class="cmd-actions">
              <a class="cmd-btn cmd-repro-link" href="./repro/index.html" title="${escapeHtml(I18N.reproLinkTitle)}">
                ${escapeHtml(I18N.reproLinkLabel)}
              </a>
              <button type="button" class="cmd-btn" data-toggle-kv-cmd="${escapeHtml(card.id)}">
                ${escapeHtml(isExpanded ? I18N.cmdCollapse : I18N.cmdExpand)}
              </button>
              <button type="button" class="cmd-btn" data-copy-kv-cmd="${escapeHtml(card.id)}" ${card.command ? "" : "disabled"}>
                ${escapeHtml(I18N.cmdCopy)}
              </button>
            </div>
          </div>
          <div class="cmd-box ${isExpanded ? "expanded" : ""}" data-kv-cmd-text="${escapeHtml(card.id)}" title="${escapeHtml(I18N.cmdToggleTitle)}">${escapeHtml(card.command || "")}</div>
        </div>
      </article>
    `;
  }

  function renderKvTieringSection(baseSnap, overlayIds) {
    const items = (baseSnap?.kv_tiering || []).filter((item) => {
      if (state.publicPreview && item.public === false) return false;
      if (state.gpuFilter === "all") return true;
      return String(item.gpu_count) === state.gpuFilter;
    });

    if (!items.length) {
      dom.kvTieringSection.hidden = true;
      dom.kvTieringSection.innerHTML = "";
      return;
    }

    dom.kvTieringSection.hidden = false;
    dom.kvTieringSection.innerHTML = `
      <div class="kv-section-head">
        <h2 class="kv-section-title">${escapeHtml(I18N.kvTierSectionTitle)}</h2>
        <span class="kv-section-sub">${escapeHtml(I18N.kvTierSectionSub)}</span>
      </div>
      ${items.map((card) => renderKvTierCard(card, overlayIds)).join("")}
    `;
  }

  function showKvTierTooltip(cardId, ctxLabel, tierId, clientX, clientY) {
    const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
    const card = (baseSnap?.kv_tiering || []).find((c) => c.id === cardId);
    const row = findMatchingKvTierRow(card, ctxLabel, tierId);
    if (!card || !row) return;

    const meta = TIER_META[row.id] || TIER_META.cold;
    const baseMeta = getSnapshotMeta(state.baseSnapshotId);
    const overlayIds = getOrderedSelectedOverlayIds();

    const compareRows = overlayIds
      .map((ovId) => {
        const ovMeta = getSnapshotMeta(ovId);
        const ovCard = findMatchingKvTierCard(ovId, card.id);
        const ovRow = findMatchingKvTierRow(ovCard, ctxLabel, tierId);
        if (!ovRow) return "";
        const d = computeLowerIsBetterDelta(row.ttft_ms, ovRow.ttft_ms);
        return `
          <div class="tt-compare-row tabular">
            <span>vs ${escapeHtml(ovMeta?.short_label || ovId)} (${escapeHtml(ovMeta?.date || "")})</span>
            <span class="tt-compare-nums">
              <span>${escapeHtml(formatTtft(ovRow.ttft_ms))}</span>
              ${d ? `<span class="delta-inline ${d.cls}">${d.pctText}</span>` : ""}
            </span>
          </div>
        `;
      })
      .join("");

    const bwText = typeof row.restore_gb_s === "number" ? `${formatNum(row.restore_gb_s, 1)} GB/s` : I18N.recomputeDash;

    dom.tooltip.innerHTML = `
      <div class="tt-header">
        <span class="tt-title">${escapeHtml(row.label)} · ${escapeHtml(card.model)}</span>
        <span class="tt-c-badge">${escapeHtml(ctxLabel)}</span>
      </div>
      <div class="tt-series-block">
        <div class="tt-series-main">
          <span class="tt-series-name">
            <span class="kv-tier-dot" style="background: var(${meta.colorVar});"></span>
            <span>TTFT (${escapeHtml(baseMeta?.short_label || "Latest")})</span>
          </span>
          <span class="tt-series-val tabular">${escapeHtml(formatTtft(row.ttft_ms))} (${formatNum(row.speedup_vs_cold, 1)}×)</span>
        </div>
        <div class="tt-series-secondary tabular">
          <span>${escapeHtml(I18N.ttEffPrefill(formatInt(row.effective_prefill_tps)))}</span>
          <span>${escapeHtml(I18N.ttRestoreBw(bwText))}</span>
        </div>
        <div class="tt-series-secondary tabular">
          <span>${escapeHtml(I18N.ttParity(row.parity_exact))}</span>
          <span>${escapeHtml(baseMeta?.date || "")}</span>
        </div>
        ${compareRows}
      </div>
    `;

    dom.tooltip.hidden = false;

    const ttRect = dom.tooltip.getBoundingClientRect();
    const margin = 14;
    let left = clientX + 16;
    let top = clientY - 24;
    if (left + ttRect.width > window.innerWidth - margin) {
      left = clientX - ttRect.width - 16;
    }
    if (left < margin) left = margin;
    if (top + ttRect.height > window.innerHeight - margin) {
      top = window.innerHeight - ttRect.height - margin;
    }
    if (top < margin) top = margin;
    dom.tooltip.style.left = `${Math.round(left)}px`;
    dom.tooltip.style.top = `${Math.round(top)}px`;
  }

  function buildMultiTurnParetoSvg(card, overlayIds) {
    const modes = card.modes || [];
    if (!modes.length) return "";

    // Height:Width = 3:4 (4:3 landscape chart, matching main cards)
    const W = 800;
    const H = 600;
    const pad = { top: 38, right: 42, bottom: 58, left: 72 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    let maxX = 0;
    let maxY = 0;
    for (const m of modes) {
      if (m.p90_interactivity_tps > maxX) maxX = m.p90_interactivity_tps;
      if (m.total_throughput_tps > maxY) maxY = m.total_throughput_tps;
    }
    for (const ovId of overlayIds) {
      const ovCard = findMatchingMultiTurnCard(ovId, card.id);
      for (const m of ovCard?.modes || []) {
        if (m.p90_interactivity_tps > maxX) maxX = m.p90_interactivity_tps;
        if (m.total_throughput_tps > maxY) maxY = m.total_throughput_tps;
      }
    }

    const xMax = niceMax(maxX * 1.05);
    const yMax = niceMax(maxY * 1.05);
    const xTicks = 5;
    const yTicks = 5;

    const xPos = (v) => pad.left + (Math.max(0, v) / xMax) * plotW;
    const yPos = (v) => pad.top + plotH * (1 - Math.max(0, v) / yMax);
    const bgSurface = getCssVar("--bg-surface") || "#111621";
    const accentColor = getCssVar("--accent") || "#38bdf8";

    const gridSvg = [];
    for (let i = 0; i <= yTicks; i += 1) {
      const val = (yMax * i) / yTicks;
      const y = yPos(val);
      const cls = i === 0 ? "chart-axis" : "chart-grid";
      gridSvg.push(`<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" class="${cls}" />`);
      gridSvg.push(
        `<text x="${pad.left - 11}" y="${(y + 4.5).toFixed(1)}" text-anchor="end" class="chart-tick-label">${escapeHtml(formatInt(val))}</text>`
      );
    }
    for (let i = 0; i <= xTicks; i += 1) {
      const val = (xMax * i) / xTicks;
      const x = xPos(val);
      const cls = i === 0 ? "chart-axis" : "chart-grid";
      gridSvg.push(`<line x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${pad.top + plotH}" class="${cls}" />`);
      gridSvg.push(
        `<text x="${x.toFixed(1)}" y="${pad.top + plotH + 22}" text-anchor="middle" class="chart-tick-label">${escapeHtml(formatNum(val, val < 10 ? 1 : 0))}</text>`
      );
    }

    // Past snapshot dashed trajectories + hollow markers
    const overlayLayers = [];
    overlayIds.forEach((ovId) => {
      const ovCard = findMatchingMultiTurnCard(ovId, card.id);
      if (!ovCard || !Array.isArray(ovCard.modes)) return;
      const histIdx = getHistoryIndex(ovId);
      const style = OVERLAY_CHART_STYLES[histIdx % OVERLAY_CHART_STYLES.length];
      const pts = ovCard.modes.map((m) => ({
        mode: m,
        x: xPos(m.p90_interactivity_tps),
        y: yPos(m.total_throughput_tps)
      }));

      if (pts.length >= 2) {
        const d = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
        overlayLayers.push(
          `<path d="${d}" fill="none" stroke="${accentColor}" stroke-width="2.2" stroke-dasharray="${style.dash}" stroke-linecap="round" stroke-linejoin="round" opacity="${style.opacity}" />`
        );
      }
      for (const pt of pts) {
        const meta = MULTI_TURN_MODE_META[pt.mode.id] || MULTI_TURN_MODE_META.cache_off;
        const color = getCssVar(meta.colorVar) || "#38bdf8";
        overlayLayers.push(
          `<g opacity="${style.opacity}">${renderMarkerSvg(meta.shape, Number(pt.x.toFixed(1)), Number(pt.y.toFixed(1)), 5.2, color, false, bgSurface)}</g>`
        );
      }
    });

    // Current solid trajectory + points + clear non-overlapping annotations
    const currPts = modes.map((m) => ({
      mode: m,
      x: xPos(m.p90_interactivity_tps),
      y: yPos(m.total_throughput_tps)
    }));

    const currPath =
      currPts.length >= 2
        ? `<path d="${currPts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ")}" fill="none" stroke="${accentColor}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.72" />`
        : "";

    const currNodes = currPts
      .map((pt, idx) => {
        const meta = MULTI_TURN_MODE_META[pt.mode.id] || MULTI_TURN_MODE_META.cache_off;
        const color = getCssVar(meta.colorVar) || "#38bdf8";
        // Smart label placement to avoid overlap with trajectory & edges
        const isLast = idx === currPts.length - 1;
        const dx = isLast ? -14 : 14;
        const anchor = isLast ? "end" : "start";
        const dyTitle = isLast ? -14 : idx === 0 ? 6 : 16;
        const dySub = dyTitle + 15;
        return `
          <g>
            ${renderMarkerSvg(meta.shape, Number(pt.x.toFixed(1)), Number(pt.y.toFixed(1)), 7.6, color, true, bgSurface)}
            <text x="${(pt.x + dx).toFixed(1)}" y="${(pt.y + dyTitle).toFixed(1)}" text-anchor="${anchor}" class="ax-point-label">${escapeHtml(pt.mode.label)}</text>
            <text x="${(pt.x + dx).toFixed(1)}" y="${(pt.y + dySub).toFixed(1)}" text-anchor="${anchor}" class="ax-point-sub">P90 ${formatNum(pt.mode.p90_interactivity_tps, 1)} tok/s/user · Hit ${formatNum(pt.mode.hit_rate_total_pct, 1)}%</text>
            <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="26" class="ax-hit-pt"
                    data-ax-card="${escapeHtml(card.id)}" data-ax-mode="${escapeHtml(pt.mode.id)}" />
          </g>
        `;
      })
      .join("");

    return `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escapeHtml(I18N.mtaParetoAria(card.model))}">
        <text x="${pad.left}" y="22" class="chart-tick-label">Total Throughput (tok/s)</text>
        <text x="${W - pad.right}" y="22" text-anchor="end" class="ax-pareto-hint">${escapeHtml(I18N.mtaParetoHint)}</text>
        ${gridSvg.join("")}
        <text x="${(pad.left + plotW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" class="chart-x-label">P90 Interactivity (tok/s / user)</text>
        ${overlayLayers.join("")}
        ${currPath}
        ${currNodes}
      </svg>
    `;
  }

  function buildMultiTurnTtftSvg(card, overlayIds) {
    const modes = card.modes || [];
    if (!modes.length) return "";

    const W = 800;
    const rowH = 56;
    const pad = { top: 32, right: 175, bottom: 32, left: 158 };
    const H = pad.top + rowH * modes.length + pad.bottom;
    const plotW = W - pad.left - pad.right;

    // Log10 domain: 100 ms (10^2) to 30,000 ms (10^4.477)
    const minExp = 2;
    const maxExp = Math.log10(30000);
    const xLog = (ms) => {
      const clamped = Math.max(100, Math.min(30000, ms));
      const t = (Math.log10(clamped) - minExp) / (maxExp - minExp);
      return pad.left + t * plotW;
    };

    const tickValues = [
      { ms: 100, label: "100 ms" },
      { ms: 300, label: "300 ms" },
      { ms: 1000, label: "1 s" },
      { ms: 3000, label: "3 s" },
      { ms: 10000, label: "10 s" },
      { ms: 30000, label: "30 s" }
    ];

    const gridSvg = tickValues
      .map((tk) => {
        const x = xLog(tk.ms);
        return `
          <line x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${H - pad.bottom}" class="chart-grid" />
          <text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" class="kv-bar-axis-label">${tk.label}</text>
        `;
      })
      .join("");

    const trackBg = getCssVar("--bg-surface-2") || "#161c2a";
    const bgSurface = getCssVar("--bg-surface") || "#111621";
    const mutedColor = getCssVar("--text-secondary") || "#9daac0";

    const rowsSvg = modes
      .map((m, idx) => {
        const yTop = pad.top + idx * rowH;
        const p50Y = yTop + 11;
        const p50H = 12;
        const p90Y = yTop + 27;
        const p90H = 18;
        const midY = yTop + rowH / 2;

        const meta = MULTI_TURN_MODE_META[m.id] || MULTI_TURN_MODE_META.cache_off;
        const color = getCssVar(meta.colorVar) || "#38bdf8";
        const w50 = Math.max(6, xLog(m.p50_ttft_ms) - pad.left);
        const w90 = Math.max(6, xLog(m.p90_ttft_ms) - pad.left);

        const pastMarkers = overlayIds
          .map((ovId) => {
            const ovCard = findMatchingMultiTurnCard(ovId, card.id);
            const ovMode = findMatchingMultiTurnMode(ovCard, m.id);
            if (!ovMode || typeof ovMode.p90_ttft_ms !== "number") return "";
            const histIdx = getHistoryIndex(ovId);
            const style = OVERLAY_CHART_STYLES[histIdx % OVERLAY_CHART_STYLES.length];
            const px = xLog(ovMode.p90_ttft_ms);
            return `
              <line x1="${px.toFixed(1)}" y1="${(p90Y - 3).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(p90Y + p90H + 3).toFixed(1)}"
                    stroke="${color}" stroke-width="2" stroke-dasharray="3 2" opacity="${style.opacity}" />
              <circle cx="${px.toFixed(1)}" cy="${(p90Y + p90H / 2).toFixed(1)}" r="3.4" fill="${bgSurface}" stroke="${color}" stroke-width="1.8" opacity="${style.opacity}" />
            `;
          })
          .join("");

        return `
          <g>
            <rect x="0" y="${yTop}" width="${W}" height="${rowH}" rx="4" class="kv-bar-hit"
                  data-ax-card="${escapeHtml(card.id)}" data-ax-mode="${escapeHtml(m.id)}" />
            <text x="${pad.left - 12}" y="${(midY + 4.5).toFixed(1)}" text-anchor="end" class="kv-bar-label">${escapeHtml(m.label)}</text>
            <rect x="${pad.left}" y="${p50Y}" width="${plotW}" height="${p50H}" rx="3" fill="${trackBg}" pointer-events="none" />
            <rect x="${pad.left}" y="${p50Y}" width="${w50.toFixed(1)}" height="${p50H}" rx="3" fill="${color}" opacity="0.38" pointer-events="none" />
            <rect x="${pad.left}" y="${p90Y}" width="${plotW}" height="${p90H}" rx="3.5" fill="${trackBg}" pointer-events="none" />
            <rect x="${pad.left}" y="${p90Y}" width="${w90.toFixed(1)}" height="${p90H}" rx="3.5" fill="${color}" opacity="0.92" pointer-events="none" />
            ${pastMarkers}
            <text x="${(W - pad.right + 12).toFixed(1)}" y="${(p50Y + 10).toFixed(1)}" fill="${mutedColor}" class="kv-bar-axis-label tabular" pointer-events="none">P50 ${escapeHtml(formatTtft(m.p50_ttft_ms))}</text>
            <text x="${(W - pad.right + 12).toFixed(1)}" y="${(p90Y + 13.5).toFixed(1)}" class="kv-bar-val tabular" pointer-events="none">P90 ${escapeHtml(formatTtft(m.p90_ttft_ms))}</text>
          </g>
        `;
      })
      .join("");

    return `
      <div class="ax-ttft-legend">
        <span class="ax-ttft-swatch"><span class="ax-swatch-box" style="background: var(--accent); opacity: 0.42;"></span>${escapeHtml(I18N.mtaTtftLegendP50)}</span>
        <span class="ax-ttft-swatch"><span class="ax-swatch-box" style="background: var(--accent);"></span>${escapeHtml(I18N.mtaTtftLegendP90)}</span>
      </div>
      <svg class="kv-bar-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(I18N.mtaTtftAria(card.model))}">
        <text x="${pad.left}" y="18" class="kv-bar-axis-label">${escapeHtml(I18N.mtaTtftAxisLabel)}</text>
        <text x="${(W - pad.right + 12).toFixed(1)}" y="18" class="kv-bar-axis-label">P50 / P90</text>
        ${gridSvg}
        <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${H - pad.bottom}" class="chart-axis" />
        ${rowsSvg}
      </svg>
    `;
  }

  function renderMultiTurnCard(card, overlayIds) {
    const modes = card.modes || [];
    const activeView = state.multiTurnViewByCard.get(card.id) || "pareto";
    const primaryCompareId = overlayIds[0] || null;
    const primaryCompareCard = primaryCompareId ? findMatchingMultiTurnCard(primaryCompareId, card.id) : null;
    const primaryCompareMeta = primaryCompareId ? getSnapshotMeta(primaryCompareId) : null;

    const offMode = modes.find((m) => m.id === "cache_off");
    const bestMode = modes.find((m) => m.id === "l1_l2_l3_ssd") || modes[modes.length - 1];
    const p90Drop = offMode && bestMode ? computeLowerIsBetterDelta(bestMode.p90_ttft_ms, offMode.p90_ttft_ms) : null;
    const tpsGain = offMode && bestMode ? computeDelta(bestMode.total_throughput_tps, offMode.total_throughput_tps) : null;

    const hasMeanAccept = modes.some((m) => Number.isFinite(m.mean_accept));
    const tableRowsHtml = modes
      .map((m) => {
        const meta = MULTI_TURN_MODE_META[m.id] || MULTI_TURN_MODE_META.cache_off;
        const prevMode = findMatchingMultiTurnMode(primaryCompareCard, m.id);
        const totDelta = prevMode ? computeDelta(m.total_throughput_tps, prevMode.total_throughput_tps) : null;
        const p90iDelta = prevMode ? computeDelta(m.p90_interactivity_tps, prevMode.p90_interactivity_tps) : null;
        const p50Delta = prevMode ? computeLowerIsBetterDelta(m.p50_ttft_ms, prevMode.p50_ttft_ms) : null;
        const p90tDelta = prevMode ? computeLowerIsBetterDelta(m.p90_ttft_ms, prevMode.p90_ttft_ms) : null;

        const breakdown =
          m.hit_rate_total_pct > 0
            ? `L1 ${formatNum(m.hit_rate_l1_pct, 1)} / L2 ${formatNum(m.hit_rate_l2_pct, 1)} / L3 ${formatNum(m.hit_rate_l3_pct, 1)}`
            : "0 / 0 / 0";
        const acceptCell = hasMeanAccept
          ? `<td class="tabular">${Number.isFinite(m.mean_accept) ? `${formatNum(m.mean_accept, 2)}×` : "—"}</td>`
          : "";

        return `
          <tr>
            <td>
              <span class="kv-tier-name-cell">
                <span class="kv-tier-dot" style="background: var(${meta.colorVar});" aria-hidden="true"></span>
                <span>${escapeHtml(m.label)}</span>
              </span>
            </td>
            <td class="tabular" title="${prevMode && primaryCompareMeta ? `vs ${escapeHtml(primaryCompareMeta.short_label)}: ${formatNum(prevMode.total_throughput_tps, 1)} tok/s` : ""}">
              <span class="cell-main">${formatNum(m.total_throughput_tps, 1)}</span>
              ${totDelta ? `<span class="delta-inline ${totDelta.cls}">${totDelta.pctText}</span>` : ""}
            </td>
            <td class="tabular" title="${prevMode && primaryCompareMeta ? `vs ${escapeHtml(primaryCompareMeta.short_label)}: ${formatNum(prevMode.p90_interactivity_tps, 1)} tok/s/u` : ""}">
              <span class="cell-main">${formatNum(m.p90_interactivity_tps, 1)}</span>
              ${p90iDelta ? `<span class="delta-inline ${p90iDelta.cls}">${p90iDelta.pctText}</span>` : ""}
            </td>
            <td class="tabular" title="${prevMode && primaryCompareMeta ? `vs ${escapeHtml(primaryCompareMeta.short_label)}: ${formatTtft(prevMode.p50_ttft_ms)}` : ""}">
              <span>${escapeHtml(formatTtft(m.p50_ttft_ms))}</span>
              ${p50Delta ? `<span class="delta-inline ${p50Delta.cls}">${p50Delta.pctText}</span>` : ""}
            </td>
            <td class="tabular" title="${prevMode && primaryCompareMeta ? `vs ${escapeHtml(primaryCompareMeta.short_label)}: ${formatTtft(prevMode.p90_ttft_ms)}` : ""}">
              <span class="ax-p90-strong">${escapeHtml(formatTtft(m.p90_ttft_ms))}</span>
              ${p90tDelta ? `<span class="delta-inline ${p90tDelta.cls}">${p90tDelta.pctText}</span>` : ""}
            </td>
            <td class="tabular">
              <span class="cell-main">${formatNum(m.hit_rate_total_pct, 1)}%</span>
              <span class="ax-hit-breakdown">${escapeHtml(breakdown)}</span>
            </td>
            <td class="tabular">
              <span class="speedup-pill ${m.recompute_avoided_pct >= 70 ? "highlight" : ""}">${formatNum(m.recompute_avoided_pct, 1)}%</span>
            </td>
            ${acceptCell}
          </tr>
        `;
      })
      .join("");

    let activeCmdModeId = state.multiTurnCmdModeByCard.get(card.id);
    if (!modes.some((m) => m.id === activeCmdModeId)) {
      activeCmdModeId = bestMode?.id || modes[0]?.id || null;
      if (activeCmdModeId) state.multiTurnCmdModeByCard.set(card.id, activeCmdModeId);
    }
    const activeCmdMode = modes.find((m) => m.id === activeCmdModeId) || modes[0];
    const isExpanded = state.expandedMultiTurnCmdCards.has(card.id);

    const cmdTabsHtml = modes
      .map((m) => {
        const active = m.id === activeCmdModeId ? "active" : "";
        return `<button type="button" class="cmd-tab ${active}" data-ax-cmd-card="${escapeHtml(card.id)}" data-ax-cmd-mode="${escapeHtml(m.id)}">${escapeHtml(m.label)}</button>`;
      })
      .join("");

    const wl = card.workload || {};
    const gpuCls = `gpu-${card.gpu_count}`;
    const chartHtml =
      activeView === "ttft"
        ? `<div class="kv-bar-wrap">${buildMultiTurnTtftSvg(card, overlayIds)}</div>`
        : `<div class="chart-wrap">${buildMultiTurnParetoSvg(card, overlayIds)}</div>`;
    const overflowStr = formatNum(wl.overflow_ratio || 3.0, 1);

    const mtpBadgeHtml = card.mtp_enabled
      ? `<span class="meta-pill mono mta-mtp-pill">${escapeHtml(I18N.mtaMtpBadge(card.mtp_drafts || 0))}</span>`
      : card.speculative_mode
      ? `<span class="meta-pill mono">${escapeHtml(I18N.mtaArBadge)}</span>`
      : "";

    return `
      <article class="profile-card multi-turn-agent-card" data-ax-card-id="${escapeHtml(card.id)}">
        <div class="card-header">
          <div class="card-header-main">
            <div class="badge-row">
              <span class="gpu-badge ${escapeHtml(gpuCls)}">${escapeHtml(card.gpu_label)}</span>
              <span class="meta-pill mono">${escapeHtml(card.topology)}</span>
              <span class="meta-pill bench-pill">Multi-Turn Agent Workload</span>
              ${mtpBadgeHtml}
            </div>
            <div class="model-line">
              <h2 class="model-name">${escapeHtml(card.model)}</h2>
              <span class="quant-meta">${escapeHtml(card.quant)} · ${escapeHtml(kvFormatLabel(card.kv_dtype))}</span>
            </div>
          </div>

          <div class="kv-header-right">
            <div class="segmented-control" role="group" aria-label="${escapeHtml(I18N.mtaViewAria)}">
              <button type="button" class="seg-btn ${activeView === "pareto" ? "active" : ""}" data-ax-view-card="${escapeHtml(card.id)}" data-ax-view="pareto" aria-pressed="${activeView === "pareto"}">${escapeHtml(I18N.mtaViewPareto)}</button>
              <button type="button" class="seg-btn ${activeView === "ttft" ? "active" : ""}" data-ax-view-card="${escapeHtml(card.id)}" data-ax-view="ttft" aria-pressed="${activeView === "ttft"}">${escapeHtml(I18N.mtaViewTtft)}</button>
            </div>
            <div class="kv-callout-chips tabular">
              <span>L1+L2+L3: ${bestMode ? `${formatNum(bestMode.total_throughput_tps, 1)} tok/s` : "—"}</span>
              ${tpsGain ? `<span>(${tpsGain.ratioText})</span>` : ""}
              <span>·</span>
              <span>P90 ${bestMode ? formatTtft(bestMode.p90_ttft_ms) : "—"}</span>
              ${p90Drop ? `<span>(${p90Drop.pctText})</span>` : ""}
            </div>
          </div>
        </div>

        ${chartHtml}

        <div class="mta-disclaimer">
          ${escapeHtml(I18N.mtaDisclaimer)}
        </div>

        <div class="kv-table-section">
          <div class="section-micro-head">
            <span class="section-micro-title">${escapeHtml(I18N.mtaTableTitle(overflowStr))}</span>
            <span class="section-micro-note">
              ${primaryCompareMeta ? escapeHtml(I18N.diffVs(primaryCompareMeta.short_label)) : escapeHtml(I18N.mtaFourModes)}
            </span>
          </div>
          <div class="kv-table-scroll">
            <table class="kv-tier-table">
              <thead>
                <tr>
                  <th>${escapeHtml(I18N.thMode)}</th>
                  <th>${escapeHtml(I18N.thTotalTps)}</th>
                  <th>${escapeHtml(I18N.thP90Interact)}</th>
                  <th>P50 TTFT</th>
                  <th>P90 TTFT</th>
                  <th>${escapeHtml(I18N.thHitRate)}</th>
                  <th>${escapeHtml(I18N.thRecomputeAvoided)}</th>
                  ${hasMeanAccept ? `<th>${escapeHtml(I18N.mtaThMeanAccept)}</th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${tableRowsHtml}
              </tbody>
            </table>
          </div>
        </div>

        <div class="ax-premise-strip">
          <span class="prefill-title">${escapeHtml(I18N.mtaPremiseTitle)}</span>
          <div class="ax-premise-items tabular">
            <span class="ax-premise-pill">${formatInt(wl.sessions || 12)} sessions × ${formatInt(wl.turns_per_session || 8)} turns</span>
            <span class="ax-premise-pill">think ${formatNum(wl.think_time_s ?? 0, 1)} s</span>
            <span class="ax-premise-pill">KV WS ~${formatNum(wl.working_set_gib || 2.7, 1)} GiB / VRAM ${formatNum(wl.vram_kv_budget_gib || 0.9, 1)} GiB (${overflowStr}×)</span>
            <span>${escapeHtml(wl.hardware_note || "")}</span>
          </div>
        </div>

        <div class="cmd-footer">
          <div class="cmd-top">
            <span class="section-micro-title">${escapeHtml(I18N.mtaCmdTitle)}</span>
            <div class="cmd-tabs" role="group" aria-label="${escapeHtml(I18N.mtaCmdAria)}">
              ${cmdTabsHtml}
            </div>
            <div class="cmd-actions">
              <a class="cmd-btn cmd-repro-link" href="./repro/index.html" title="${escapeHtml(I18N.reproLinkTitle)}">
                ${escapeHtml(I18N.reproLinkLabel)}
              </a>
              <button type="button" class="cmd-btn" data-toggle-ax-cmd="${escapeHtml(card.id)}">
                ${escapeHtml(isExpanded ? I18N.cmdCollapse : I18N.cmdExpand)}
              </button>
              <button type="button" class="cmd-btn" data-copy-ax-cmd="${escapeHtml(card.id)}" ${activeCmdMode?.command ? "" : "disabled"}>
                ${escapeHtml(I18N.cmdCopy)}
              </button>
            </div>
          </div>
          <div class="cmd-box ${isExpanded ? "expanded" : ""}" data-ax-cmd-text="${escapeHtml(card.id)}" title="${escapeHtml(I18N.cmdToggleTitle)}">${escapeHtml(activeCmdMode?.command || "")}</div>
        </div>
      </article>
    `;
  }

  function renderMultiTurnSection(baseSnap, overlayIds) {
    const items = getMultiTurnItems(baseSnap).filter((item) => {
      if (state.publicPreview && item.public === false) return false;
      if (state.gpuFilter === "all") return true;
      return String(item.gpu_count) === state.gpuFilter;
    });

    if (!items.length) {
      dom.multiTurnSection.hidden = true;
      dom.multiTurnSection.innerHTML = "";
      return;
    }

    dom.multiTurnSection.hidden = false;
    dom.multiTurnSection.innerHTML = `
      <div class="kv-section-head">
        <h2 class="kv-section-title">${escapeHtml(I18N.mtaSectionTitle)}</h2>
        <span class="kv-section-sub">${escapeHtml(I18N.mtaSectionSub)}</span>
      </div>
      ${items.map((card) => renderMultiTurnCard(card, overlayIds)).join("")}
    `;
  }

  function showMultiTurnTooltip(cardId, modeId, clientX, clientY) {
    const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
    const card = getMultiTurnItems(baseSnap).find((c) => c.id === cardId);
    const mode = findMatchingMultiTurnMode(card, modeId);
    if (!card || !mode) return;

    const meta = MULTI_TURN_MODE_META[mode.id] || MULTI_TURN_MODE_META.cache_off;
    const baseMeta = getSnapshotMeta(state.baseSnapshotId);
    const overlayIds = getOrderedSelectedOverlayIds();

    const compareRows = overlayIds
      .map((ovId) => {
        const ovMeta = getSnapshotMeta(ovId);
        const ovCard = findMatchingMultiTurnCard(ovId, card.id);
        const ovMode = findMatchingMultiTurnMode(ovCard, mode.id);
        if (!ovMode) return "";
        const dTot = computeDelta(mode.total_throughput_tps, ovMode.total_throughput_tps);
        const dP90 = computeLowerIsBetterDelta(mode.p90_ttft_ms, ovMode.p90_ttft_ms);
        return `
          <div class="tt-compare-row tabular">
            <span>vs ${escapeHtml(ovMeta?.short_label || ovId)} (${escapeHtml(ovMeta?.date || "")})</span>
            <span class="tt-compare-nums">
              <span>${formatNum(ovMode.total_throughput_tps, 1)}</span>
              ${dTot ? `<span class="delta-inline ${dTot.cls}">${dTot.pctText}</span>` : ""}
              <span>P90 ${escapeHtml(formatTtft(ovMode.p90_ttft_ms))}</span>
              ${dP90 ? `<span class="delta-inline ${dP90.cls}">${dP90.pctText}</span>` : ""}
            </span>
          </div>
        `;
      })
      .join("");

    dom.tooltip.innerHTML = `
      <div class="tt-header">
        <span class="tt-title">${escapeHtml(mode.label)} · ${escapeHtml(card.model)}</span>
        <span class="tt-c-badge">Multi-Turn Agent</span>
      </div>
      <div class="tt-series-block">
        <div class="tt-series-main">
          <span class="tt-series-name">
            <span class="kv-tier-dot" style="background: var(${meta.colorVar});"></span>
            <span>${escapeHtml(I18N.ttTotalTps(baseMeta?.short_label || "Latest"))}</span>
          </span>
          <span class="tt-series-val tabular">${formatNum(mode.total_throughput_tps, 1)} tok/s</span>
        </div>
        <div class="tt-series-secondary tabular">
          <span>${escapeHtml(I18N.ttP90Interact(formatNum(mode.p90_interactivity_tps, 1)))}</span>
          <span>P50 / P90 TTFT: ${escapeHtml(formatTtft(mode.p50_ttft_ms))} / ${escapeHtml(formatTtft(mode.p90_ttft_ms))}</span>
        </div>
        <div class="tt-series-secondary tabular">
          <span>Hit: ${formatNum(mode.hit_rate_total_pct, 1)}% (L1 ${formatNum(mode.hit_rate_l1_pct, 1)} / L2 ${formatNum(mode.hit_rate_l2_pct, 1)} / L3 ${formatNum(mode.hit_rate_l3_pct, 1)})</span>
          <span>${escapeHtml(I18N.ttRecomputeAvoided(formatNum(mode.recompute_avoided_pct, 1)))}</span>
        </div>
        ${Number.isFinite(mode.mean_accept) ? `<div class="tt-series-secondary tabular"><span>${escapeHtml(I18N.mtaTtMeanAccept(formatNum(mode.mean_accept, 2)))}</span></div>` : ""}
        ${compareRows}
      </div>
    `;

    dom.tooltip.hidden = false;

    const ttRect = dom.tooltip.getBoundingClientRect();
    const margin = 14;
    let left = clientX + 16;
    let top = clientY - 24;
    if (left + ttRect.width > window.innerWidth - margin) {
      left = clientX - ttRect.width - 16;
    }
    if (left < margin) left = margin;
    if (top + ttRect.height > window.innerHeight - margin) {
      top = window.innerHeight - ttRect.height - margin;
    }
    if (top < margin) top = margin;
    dom.tooltip.style.left = `${Math.round(left)}px`;
    dom.tooltip.style.top = `${Math.round(top)}px`;
  }

  function buildEngineCompareChartSvg(card, overlayIds, selectedEngines) {
    const engines = Array.isArray(selectedEngines) ? selectedEngines : getSelectedEngines(card);
    if (!engines.length) return "";

    const W = 800;
    const H = 600;
    const pad = { top: 34, right: 34, bottom: 48, left: 68 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    let rawMax = 0;
    for (const eng of engines) {
      for (const c of CONCURRENCIES) {
        const v = getSeriesValue(eng, c, state.metric);
        if (typeof v === "number" && v > rawMax) rawMax = v;
      }
      for (const ovId of overlayIds) {
        const ovCard = findMatchingEngineCompareCard(ovId, card.id);
        const ovEng = findMatchingEngineEntry(ovCard, eng.id);
        if (!ovEng) continue;
        for (const c of CONCURRENCIES) {
          const v = getSeriesValue(ovEng, c, state.metric);
          if (typeof v === "number" && v > rawMax) rawMax = v;
        }
      }
    }

    const yMax = niceMax(rawMax);
    const tickCount = 5;
    const xPos = (idx) => pad.left + (plotW * idx) / (CONCURRENCIES.length - 1);
    const yPos = (val) => pad.top + plotH * (1 - Math.max(0, val) / yMax);
    const bgSurface = getCssVar("--bg-surface") || "#111621";

    const gridLines = [];
    for (let i = 0; i <= tickCount; i += 1) {
      const val = (yMax * i) / tickCount;
      const y = yPos(val);
      const cls = i === 0 ? "chart-axis" : "chart-grid";
      gridLines.push(`<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" class="${cls}" />`);
      gridLines.push(
        `<text x="${pad.left - 11}" y="${(y + 4.5).toFixed(1)}" text-anchor="end" class="chart-tick-label">${escapeHtml(formatInt(val))}</text>`
      );
    }

    const xLabels = CONCURRENCIES.map((c, idx) => {
      const x = xPos(idx);
      return `
        <line x1="${x.toFixed(1)}" y1="${pad.top + plotH}" x2="${x.toFixed(1)}" y2="${pad.top + plotH + 7}" class="chart-axis" />
        <text x="${x.toFixed(1)}" y="${H - 15}" text-anchor="middle" class="chart-x-label">c=${c}</text>
      `;
    }).join("");

    // Historical overlay curves / single points
    const overlayLayers = [];
    overlayIds.forEach((ovId) => {
      const ovCard = findMatchingEngineCompareCard(ovId, card.id);
      if (!ovCard) return;
      const histIdx = getHistoryIndex(ovId);
      const style = OVERLAY_CHART_STYLES[histIdx % OVERLAY_CHART_STYLES.length];

      for (const eng of engines) {
        const ovEng = findMatchingEngineEntry(ovCard, eng.id);
        if (!ovEng) continue;
        const meta = ENGINE_META[eng.id] || ENGINE_META.shelf;
        const color = getCssVar(meta.colorVar) || "#38bdf8";

        const pts = [];
        for (let idx = 0; idx < CONCURRENCIES.length; idx += 1) {
          const v = getSeriesValue(ovEng, CONCURRENCIES[idx], state.metric);
          if (typeof v === "number") {
            pts.push({ x: xPos(idx), y: yPos(v) });
          }
        }
        if (pts.length >= 2) {
          const d = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
          overlayLayers.push(
            `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-dasharray="${style.dash}" stroke-linecap="round" stroke-linejoin="round" opacity="${style.opacity}" />`
          );
        }
        for (const pt of pts) {
          overlayLayers.push(
            `<g opacity="${style.opacity}">${renderMarkerSvg(meta.shape, Number(pt.x.toFixed(1)), Number(pt.y.toFixed(1)), 4.4, color, false, bgSurface)}</g>`
          );
        }
      }
    });

    // Current solid curves / single-point marker (YASAKANI at c=1)
    const currentLayers = [];
    for (const eng of engines) {
      const meta = ENGINE_META[eng.id] || ENGINE_META.shelf;
      const color = getCssVar(meta.colorVar) || "#38bdf8";
      const pts = [];
      for (let idx = 0; idx < CONCURRENCIES.length; idx += 1) {
        const v = getSeriesValue(eng, CONCURRENCIES[idx], state.metric);
        if (typeof v === "number") {
          pts.push({ x: xPos(idx), y: yPos(v) });
        }
      }
      if (pts.length >= 2) {
        const d = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
        const dashAttr = meta.dash ? ` stroke-dasharray="${meta.dash}"` : "";
        currentLayers.push(
          `<path d="${d}" fill="none" stroke="${color}" stroke-width="3.2"${dashAttr} stroke-linecap="round" stroke-linejoin="round" />`
        );
      }
      const markerR = pts.length === 1 ? 7.2 : 5.8;
      for (const pt of pts) {
        currentLayers.push(
          renderMarkerSvg(meta.shape, Number(pt.x.toFixed(1)), Number(pt.y.toFixed(1)), markerR, color, true, bgSurface)
        );
      }
      if (pts.length === 1) {
        currentLayers.push(
          `<text x="${(pts[0].x + 12).toFixed(1)}" y="${(pts[0].y + 4).toFixed(1)}" fill="${color}" class="ax-point-sub" font-weight="700">${escapeHtml(eng.name)} (c=1)</text>`
        );
      }
    }

    const colWidth = plotW / (CONCURRENCIES.length - 1);
    const hitCols = CONCURRENCIES.map((c, idx) => {
      const cx = xPos(idx);
      const xStart = idx === 0 ? pad.left - 18 : cx - colWidth / 2;
      const xEnd = idx === CONCURRENCIES.length - 1 ? W - pad.right + 18 : cx + colWidth / 2;
      return `<rect x="${xStart.toFixed(1)}" y="${pad.top - 10}" width="${(xEnd - xStart).toFixed(1)}" height="${plotH + 22}" class="chart-hit-col" data-eng-card="${escapeHtml(card.id)}" data-c="${c}" data-cx="${cx.toFixed(1)}" />`;
    }).join("");

    const metricMeta = getMetricMeta();

    return `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img"
           data-eng-decode-svg="${escapeHtml(card.id)}"
           data-engine-count="${engines.length}"
           data-y-max="${yMax}"
           aria-label="${escapeHtml(I18N.engDecodeSvgAria(card.model, metricMeta.axisLabel))}">
        <text x="${pad.left}" y="20" class="chart-tick-label">${escapeHtml(metricMeta.axisLabel)}</text>
        <text x="${W - pad.right}" y="20" text-anchor="end" class="chart-metric-sub">${escapeHtml(metricMeta.englishLabel)}</text>
        ${gridLines.join("")}
        ${xLabels}
        <line x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" class="chart-crosshair" data-crosshair="${escapeHtml(card.id)}" />
        ${overlayLayers.join("")}
        ${currentLayers.join("")}
        ${hitCols}
      </svg>
    `;
  }

  function buildEnginePrefillChartSvg(card, overlayIds, selectedEngines) {
    const engines = Array.isArray(selectedEngines) ? selectedEngines : getSelectedEngines(card);
    if (!engines.length) return "";

    const primaryCompareId = overlayIds && overlayIds.length ? overlayIds[0] : null;
    const primaryCompareCard = primaryCompareId ? findMatchingEngineCompareCard(primaryCompareId, card.id) : null;
    const primaryCompareMeta = primaryCompareId ? getSnapshotMeta(primaryCompareId) : null;

    let rawMax = 0;
    for (const eng of engines) {
      for (const ctx of PREFILL_CONTEXTS) {
        const v = getPrefillValue(eng, ctx);
        if (v !== null && v > rawMax) rawMax = v;
      }
      if (primaryCompareCard) {
        const ovEng = findMatchingEngineEntry(primaryCompareCard, eng.id);
        for (const ctx of PREFILL_CONTEXTS) {
          const ovVal = getPrefillValue(ovEng, ctx);
          if (ovVal !== null && ovVal > rawMax) rawMax = ovVal;
        }
      }
    }

    if (rawMax <= 0) {
      return `<div class="chart-empty chart-empty-compact">${escapeHtml(I18N.engPrefillEmptyData)}</div>`;
    }

    const W = 800;
    const H = 400;
    const pad = { top: 42, right: 28, bottom: 50, left: 72 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const baseY = pad.top + plotH;

    const yMax = niceMax(rawMax);
    const tickCount = 5;
    const yPos = (val) => pad.top + plotH * (1 - Math.max(0, val) / yMax);
    const bgSurface = getCssVar("--bg-surface") || "#111621";

    const gridSvg = [];
    for (let i = 0; i <= tickCount; i += 1) {
      const val = (yMax * i) / tickCount;
      const y = yPos(val);
      const cls = i === 0 ? "chart-axis" : "chart-grid";
      gridSvg.push(
        `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" class="${cls}" />`
      );
      gridSvg.push(
        `<text x="${pad.left - 11}" y="${(y + 4.5).toFixed(1)}" text-anchor="end" class="chart-tick-label">${escapeHtml(formatInt(val))}</text>`
      );
    }

    const groupCount = PREFILL_CONTEXTS.length;
    const groupSlotW = plotW / groupCount;
    const innerPadX = 16;
    const availGroupW = Math.max(24, groupSlotW - innerPadX * 2);
    const n = engines.length;
    const barGap = n <= 3 ? 8 : n <= 5 ? 6 : 4;
    const maxBarW = 54;
    const rawBarW = (availGroupW - barGap * Math.max(0, n - 1)) / Math.max(1, n);
    const barW = Math.max(6, Math.min(maxBarW, rawBarW));
    const barStep = barW + barGap;
    const actualClusterW = barW * n + barGap * Math.max(0, n - 1);

    const groupSeparators = [];
    const xLabels = [];
    const barLayers = [];
    const overlayTickLayers = [];
    const labelLayers = [];
    const hitLayers = [];

    PREFILL_CONTEXTS.forEach((ctx, gIdx) => {
      const groupLeft = pad.left + groupSlotW * gIdx;
      const groupCenterX = groupLeft + groupSlotW / 2;
      const clusterStartX = groupCenterX - actualClusterW / 2;

      if (gIdx > 0) {
        groupSeparators.push(
          `<line x1="${groupLeft.toFixed(1)}" y1="${pad.top}" x2="${groupLeft.toFixed(1)}" y2="${baseY.toFixed(1)}" class="kvq-regime-line" />`
        );
      }

      xLabels.push(
        `<text x="${groupCenterX.toFixed(1)}" y="${H - 16}" text-anchor="middle" class="chart-x-label">${escapeHtml(ctx)}</text>`
      );

      engines.forEach((eng, eIdx) => {
        const meta = ENGINE_META[eng.id] || ENGINE_META.shelf;
        const color = getCssVar(meta.colorVar) || "#38bdf8";
        const val = getPrefillValue(eng, ctx);
        const bx = clusterStartX + eIdx * barStep;
        const cx = bx + barW / 2;

        const ovEng = primaryCompareCard ? findMatchingEngineEntry(primaryCompareCard, eng.id) : null;
        const ovVal = getPrefillValue(ovEng, ctx);
        const ovy = ovVal !== null ? yPos(ovVal) : null;

        if (val !== null) {
          const by = yPos(val);
          const bh = Math.max(2, baseY - by);
          const r = Math.min(3.5, barW / 4, bh / 2);
          const d = [
            `M${bx.toFixed(1)},${baseY.toFixed(1)}`,
            `L${bx.toFixed(1)},${(by + r).toFixed(1)}`,
            `Q${bx.toFixed(1)},${by.toFixed(1)} ${(bx + r).toFixed(1)},${by.toFixed(1)}`,
            `L${(bx + barW - r).toFixed(1)},${by.toFixed(1)}`,
            `Q${(bx + barW).toFixed(1)},${by.toFixed(1)} ${(bx + barW).toFixed(1)},${(by + r).toFixed(1)}`,
            `L${(bx + barW).toFixed(1)},${baseY.toFixed(1)}`,
            "Z"
          ].join(" ");
          barLayers.push(
            `<path d="${d}" fill="${color}" class="eng-prefill-bar" data-eng-prefill-bar="${escapeHtml(eng.id)}" data-eng-prefill-ctx="${escapeHtml(ctx)}" />`
          );

          if (barStep >= 28) {
            const labelText = barStep >= 52 ? formatInt(Math.round(val)) : formatCompactTokS(val);
            const topAnchorY = ovy !== null ? Math.min(by, ovy) : by;
            const labelY = Math.max(pad.top + 10, topAnchorY - 6);
            labelLayers.push(
              `<text x="${cx.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" class="eng-prefill-val-label">${escapeHtml(labelText)}</text>`
            );
          }
        } else {
          barLayers.push(
            `<line x1="${(bx + 2).toFixed(1)}" y1="${(baseY - 2).toFixed(1)}" x2="${(bx + barW - 2).toFixed(1)}" y2="${(baseY - 2).toFixed(1)}" stroke="${color}" stroke-width="1.5" stroke-dasharray="2 2" opacity="0.5" />`
          );
        }

        if (ovy !== null) {
          const x1 = (bx - 1.5).toFixed(1);
          const x2 = (bx + barW + 1.5).toFixed(1);
          const yt = ovy.toFixed(1);
          overlayTickLayers.push(
            `<line x1="${x1}" y1="${yt}" x2="${x2}" y2="${yt}" stroke="${bgSurface}" stroke-width="3.6" stroke-linecap="round" class="eng-prefill-ov-halo" />`
          );
          overlayTickLayers.push(
            `<line x1="${x1}" y1="${yt}" x2="${x2}" y2="${yt}" class="eng-prefill-ov-tick" stroke-dasharray="3 2" />`
          );
        }

        hitLayers.push(
          `<rect x="${(bx - barGap / 2).toFixed(1)}" y="${pad.top}" width="${(barW + barGap).toFixed(1)}" height="${plotH.toFixed(1)}" class="eng-prefill-hit" data-eng-prefill-card="${escapeHtml(card.id)}" data-eng-prefill-ctx="${escapeHtml(ctx)}" data-eng-prefill-id="${escapeHtml(eng.id)}" />`
        );
      });
    });

    const rightHint = primaryCompareMeta
      ? `${I18N.engPrefillCompareTick(primaryCompareMeta.short_label)} · ${I18N.engPrefillHint}`
      : I18N.engPrefillHint;

    return `
      <svg class="eng-prefill-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img"
           data-eng-prefill-svg="${escapeHtml(card.id)}"
           data-engine-count="${engines.length}"
           data-y-max="${yMax}"
           aria-label="${escapeHtml(I18N.engPrefillSvgAria(card.model))}">
        <text x="${pad.left}" y="22" class="chart-tick-label">${escapeHtml(I18N.engPrefillAxis)}</text>
        <text x="${W - pad.right}" y="22" text-anchor="end" class="chart-metric-sub">${escapeHtml(rightHint)}</text>
        ${gridSvg.join("")}
        ${groupSeparators.join("")}
        <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${baseY.toFixed(1)}" class="chart-axis" />
        ${xLabels.join("")}
        ${barLayers.join("")}
        ${overlayTickLayers.join("")}
        ${labelLayers.join("")}
        ${hitLayers.join("")}
      </svg>
    `;
  }

  function computeEngineSpeedKldPareto(engines) {
    const points = (engines || [])
      .map((eng) => {
        const c1 = getSeriesValue(eng, 1, "per_user");
        const kld = eng?.kld_vs_bf16;
        if (typeof c1 !== "number" || !Number.isFinite(c1) || typeof kld !== "number" || !Number.isFinite(kld)) {
          return null;
        }
        return { eng, x: c1, y: kld };
      })
      .filter(Boolean);

    // Lower-right is optimal: higher c=1 Decode (x) and lower KLD (y)
    const frontier = points
      .filter((pt) => {
        return !points.some(
          (other) =>
            other !== pt &&
            other.x >= pt.x &&
            other.y <= pt.y &&
            (other.x > pt.x || other.y < pt.y)
        );
      })
      .sort((a, b) => a.x - b.x || a.y - b.y);

    const frontierIds = new Set(frontier.map((pt) => pt.eng.id));
    return { points, frontier, frontierIds };
  }

  function computeEngineSpeedScatterXScale(values) {
    if (!values.length) {
      return { min: 50, max: 250, ticks: [50, 100, 150, 200, 250] };
    }
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const rawSpan = Math.max(20, maxVal - minVal);
    const step =
      rawSpan <= 50
        ? 10
        : rawSpan <= 110
          ? 20
          : rawSpan <= 220
            ? 25
            : rawSpan <= 450
              ? 50
              : 100;
    const min = Math.max(0, Math.floor((minVal - rawSpan * 0.14) / step) * step);
    let max = Math.ceil((maxVal + rawSpan * 0.14) / step) * step;
    if (max - min < step * 2) {
      max = min + step * 2;
    }
    const ticks = [];
    for (let v = min; v <= max + 1e-9; v += step) {
      ticks.push(Number(v.toFixed(1)));
    }
    return { min, max, ticks };
  }

  function computeEngineVramKldPareto(engines) {
    const points = (engines || [])
      .filter(
        (eng) =>
          typeof eng.model_vram_excl_kv_gib === "number" &&
          Number.isFinite(eng.model_vram_excl_kv_gib) &&
          typeof eng.kld_vs_bf16 === "number" &&
          Number.isFinite(eng.kld_vs_bf16)
      )
      .map((eng) => ({
        eng,
        x: eng.model_vram_excl_kv_gib,
        y: eng.kld_vs_bf16
      }));

    const frontier = points
      .filter((pt) => {
        return !points.some(
          (other) =>
            other !== pt &&
            other.x <= pt.x &&
            other.y <= pt.y &&
            (other.x < pt.x || other.y < pt.y)
        );
      })
      .sort((a, b) => a.x - b.x || a.y - b.y);

    const frontierIds = new Set(frontier.map((pt) => pt.eng.id));
    return { points, frontier, frontierIds };
  }

  function computeEngineScatterXScale(values) {
    if (!values.length) {
      return { min: 14, max: 28, ticks: [14, 16, 18, 20, 22, 24, 26, 28] };
    }
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const rawSpan = Math.max(1, maxVal - minVal);
    const step = rawSpan <= 5 ? 1 : rawSpan <= 14 ? 2 : 4;
    const min = Math.max(0, Math.floor((minVal - rawSpan * 0.12) / step) * step);
    let max = Math.ceil((maxVal + rawSpan * 0.14) / step) * step;
    if (max - min < step * 2) {
      max = min + step * 2;
    }
    const ticks = [];
    for (let v = min; v <= max + 1e-9; v += step) {
      ticks.push(Number(v.toFixed(2)));
    }
    return { min, max, ticks };
  }

  function computeEngineScatterYScale(values) {
    if (!values.length) {
      return { min: 0.015, max: 0.05, ticks: [0.015, 0.02, 0.025, 0.03, 0.035, 0.04, 0.045, 0.05] };
    }
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const rawSpan = Math.max(0.002, maxVal - minVal);
    const step =
      rawSpan <= 0.006
        ? 0.001
        : rawSpan <= 0.015
          ? 0.002
          : rawSpan <= 0.035
            ? 0.005
            : Math.max(0.01, Math.ceil((rawSpan / 6) * 100) / 100);
    const min = Math.max(0, Number((Math.floor((minVal - rawSpan * 0.14) / step) * step).toFixed(5)));
    let max = Number((Math.ceil((maxVal + rawSpan * 0.12) / step) * step).toFixed(5));
    if (max - min < step * 2) {
      max = Number((min + step * 2).toFixed(5));
    }
    const ticks = [];
    for (let v = min; v <= max + 1e-9; v += step) {
      ticks.push(Number(v.toFixed(4)));
    }
    return { min, max, ticks };
  }

  function placeEngineScatterLabels(plottedPts, frontierPts, bounds, options = {}) {
    const formatSub =
      typeof options.formatSub === "function"
        ? options.formatSub
        : (pt) => `${formatNum(pt.x, 2)} GiB · ${formatKld(pt.y)}`;
    const preferParetoSide = options.preferParetoSide || "bottom-left";
    const placedBoxes = [];
    const placements = new Map();

    const pointOrder = [...plottedPts].sort((a, b) => {
      if (a.isPareto !== b.isPareto) return a.isPareto ? -1 : 1;
      return a.px - b.px || a.py - b.py;
    });

    const frontierSamples = [];
    for (let i = 0; i + 1 < frontierPts.length; i += 1) {
      const p0 = frontierPts[i];
      const p1 = frontierPts[i + 1];
      for (let s = 1; s < 12; s += 1) {
        const t = s / 12;
        frontierSamples.push({
          x: p0.px + (p1.px - p0.px) * t,
          y: p0.py + (p1.py - p0.py) * t
        });
      }
    }

    for (const pt of pointOrder) {
      const nameStr = String(pt.eng.name || pt.eng.id);
      const subStr = formatSub(pt);
      const wName = nameStr.length * 7.4 + 8;
      const wSub = subStr.length * 6.1 + 6;
      const boxW = Math.max(wName, wSub);
      const boxH = 26;
      const xGap = pt.isPareto ? 16 : 13;
      const candidates = [
        { dx: xGap, dy: -3, anchor: "start", pref: 0 },
        { dx: xGap, dy: 12, anchor: "start", pref: 1 },
        { dx: -xGap, dy: 12, anchor: "end", pref: 2 },
        { dx: -xGap, dy: -3, anchor: "end", pref: 3 },
        { dx: 0, dy: -22, anchor: "middle", pref: 4 },
        { dx: 0, dy: 24, anchor: "middle", pref: 5 },
        { dx: xGap, dy: -16, anchor: "start", pref: 6 },
        { dx: -xGap, dy: -16, anchor: "end", pref: 7 },
        { dx: -xGap, dy: 24, anchor: "end", pref: 8 },
        { dx: xGap, dy: 24, anchor: "start", pref: 9 }
      ];

      let best = null;
      let bestCost = Infinity;

      for (const cand of candidates) {
        const tx = pt.px + cand.dx;
        const ty = pt.py + cand.dy;
        let x0 = tx;
        if (cand.anchor === "end") x0 = tx - boxW;
        else if (cand.anchor === "middle") x0 = tx - boxW / 2;
        const x1 = x0 + boxW;
        const y0 = ty - 11;
        const y1 = y0 + boxH;

        let cost = cand.pref * 3;
        if (pt.isPareto && preferParetoSide === "bottom-left" && cand.anchor === "end" && cand.dy > 0) {
          cost -= 5;
        } else if (pt.isPareto && preferParetoSide === "bottom-right" && cand.anchor === "end" && cand.dy < 0) {
          cost -= 5;
        }

        // Strongly penalize clipping outside the plot area
        if (x0 < bounds.left) cost += 10000 + (bounds.left - x0) * 120;
        if (x1 > bounds.right) cost += 10000 + (x1 - bounds.right) * 120;
        if (y0 < bounds.top) cost += 10000 + (bounds.top - y0) * 120;
        if (y1 > bounds.bottom) cost += 10000 + (y1 - bounds.bottom) * 120;

        // Strongly penalize overlap with already-placed labels
        const padBox = 5;
        for (const prev of placedBoxes) {
          const ox = Math.min(x1 + padBox, prev.x1 + padBox) - Math.max(x0 - padBox, prev.x0 - padBox);
          const oy = Math.min(y1 + padBox, prev.y1 + padBox) - Math.max(y0 - padBox, prev.y0 - padBox);
          if (ox > 0 && oy > 0) {
            cost += 5000 + ox * oy * 12;
          }
        }

        // Penalize colliding with any OTHER data point marker
        for (const other of plottedPts) {
          if (other === pt) continue;
          const r = other.isPareto ? 16 : 13;
          const cx = Math.max(x0, Math.min(other.px, x1));
          const cy = Math.max(y0, Math.min(other.py, y1));
          const dist = Math.hypot(other.px - cx, other.py - cy);
          if (dist < r) {
            cost += 2200 + (r - dist) * 80;
          }
        }

        // Moderately penalize crossing the Pareto frontier dashed line
        for (const segPt of frontierSamples) {
          if (segPt.x >= x0 - 4 && segPt.x <= x1 + 4 && segPt.y >= y0 - 4 && segPt.y <= y1 + 4) {
            cost += 280;
          }
        }

        if (cost < bestCost) {
          bestCost = cost;
          best = { tx, ty, anchor: cand.anchor, subStr, box: { x0, y0, x1, y1 } };
        }
      }

      if (best) {
        placedBoxes.push(best.box);
        placements.set(pt.eng.id, best);
      }
    }

    return placements;
  }

  function placeVramKldScatterLabels(plottedPts, frontierPts, bounds) {
    return placeEngineScatterLabels(plottedPts, frontierPts, bounds, {
      formatSub: (pt) => `${formatNum(pt.x, 2)} GiB · ${formatKld(pt.y)}`,
      preferParetoSide: "bottom-left"
    });
  }

  function getCardNoiseFloor(card) {
    const raw = card?.kld_noise_floor;
    if (!raw || typeof raw !== "object") return null;
    const bandMin = typeof raw.band_min === "number" && Number.isFinite(raw.band_min) ? raw.band_min : null;
    const bandMax = typeof raw.band_max === "number" && Number.isFinite(raw.band_max) ? raw.band_max : null;
    const primary = typeof raw.primary_fp32_vs_bf16 === "number" && Number.isFinite(raw.primary_fp32_vs_bf16)
      ? raw.primary_fp32_vs_bf16
      : null;
    if (bandMin === null || bandMax === null || primary === null) return null;
    const c256 = typeof raw.impl_chunk256_vs_full === "number" && Number.isFinite(raw.impl_chunk256_vs_full)
      ? raw.impl_chunk256_vs_full
      : null;
    const sdpa = typeof raw.impl_sdpa_vs_eager === "number" && Number.isFinite(raw.impl_sdpa_vs_eager)
      ? raw.impl_sdpa_vs_eager
      : null;
    const flipPct = typeof raw.router_flip_rate_mean_pct === "number" && Number.isFinite(raw.router_flip_rate_mean_pct)
      ? raw.router_flip_rate_mean_pct
      : null;
    const top1Fp32 = typeof raw.top1_fp32_vs_bf16_pct === "number" && Number.isFinite(raw.top1_fp32_vs_bf16_pct)
      ? raw.top1_fp32_vs_bf16_pct
      : null;
    const top1Impl = typeof raw.top1_impl_pct === "number" && Number.isFinite(raw.top1_impl_pct)
      ? raw.top1_impl_pct
      : null;
    const bandMinShort = bandMin.toFixed(3);
    const bandMaxShort = bandMax.toFixed(3);
    const fp32Short = primary.toFixed(4);
    const c256Short = c256 !== null ? c256.toFixed(4) : "—";
    const sdpaShort = sdpa !== null ? sdpa.toFixed(4) : "—";
    const flipShort = flipPct !== null ? flipPct.toFixed(1) : "—";
    const top1RangeText =
      top1Fp32 !== null && top1Impl !== null
        ? `${top1Fp32.toFixed(1)}–${top1Impl.toFixed(1)}%`
        : top1Fp32 !== null
          ? `${top1Fp32.toFixed(1)}%`
          : "—";
    return {
      raw,
      bandMin,
      bandMax,
      primary,
      c256,
      sdpa,
      flipPct,
      bandMinShort,
      bandMaxShort,
      fp32Short,
      c256Short,
      sdpaShort,
      flipShort,
      top1RangeText,
      tooltipText: I18N.noiseFloorBadgeTip(fp32Short, c256Short, sdpaShort, flipShort)
    };
  }

  function renderNoiseFloorBandSvg(nf, pad, plotW, plotH, W, yPos) {
    if (!nf) return "";
    const yTopRaw = yPos(nf.bandMax);
    const yBotRaw = yPos(nf.bandMin);
    const plotTop = pad.top;
    const plotBottom = pad.top + plotH;
    const yTop = Math.max(plotTop, Math.min(plotBottom, yTopRaw));
    const yBot = Math.max(plotTop, Math.min(plotBottom, yBotRaw));
    const bandH = Math.max(2, yBot - yTop);
    const yPrimary = Math.max(plotTop, Math.min(plotBottom, yPos(nf.primary)));
    const labelText = I18N.noiseFloorBandLabel(nf.bandMinShort, nf.bandMaxShort, nf.fp32Short);
    const labelY = Math.max(plotTop + 12, Math.min(plotBottom - 5, yTop - 4));
    return `
      <g class="eng-noise-floor-group" data-noise-floor-band="true" data-band-min="${nf.bandMin.toFixed(5)}" data-band-max="${nf.bandMax.toFixed(5)}" data-primary-fp32="${nf.primary.toFixed(5)}">
        <rect x="${pad.left}" y="${yTop.toFixed(1)}" width="${plotW}" height="${bandH.toFixed(1)}" class="eng-noise-floor-band">
          <title>${escapeHtml(nf.tooltipText)}</title>
        </rect>
        <line x1="${pad.left}" y1="${yPrimary.toFixed(1)}" x2="${W - pad.right}" y2="${yPrimary.toFixed(1)}" class="eng-noise-floor-line" stroke-dasharray="4 3" />
        <text x="${W - pad.right - 6}" y="${labelY.toFixed(1)}" text-anchor="end" class="eng-noise-floor-label">${escapeHtml(labelText)}</text>
      </g>
    `;
  }

  function buildEngineSpeedKldScatterSvg(card, paretoData, overlayIds = []) {
    const pareto = paretoData || computeEngineSpeedKldPareto(getVisibleEngines(card));
    if (!pareto.points.length) return "";

    const W = 800;
    const H = 440;
    const pad = { top: 44, right: 44, bottom: 56, left: 78 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const allX = pareto.points.map((p) => p.x);
    const allY = pareto.points.map((p) => p.y);
    const overlayEntries = [];
    for (const ovId of overlayIds || []) {
      const ovCard = findMatchingEngineCompareCard(ovId, card.id);
      if (!ovCard) continue;
      const histIdx = getHistoryIndex(ovId);
      const style = OVERLAY_CHART_STYLES[histIdx % OVERLAY_CHART_STYLES.length];
      for (const pt of pareto.points) {
        const ovEng = findMatchingEngineEntry(ovCard, pt.eng.id);
        if (!ovEng) continue;
        const ovX = getSeriesValue(ovEng, 1, "per_user");
        const ovY = ovEng.kld_vs_bf16;
        if (typeof ovX === "number" && Number.isFinite(ovX) && typeof ovY === "number" && Number.isFinite(ovY)) {
          allX.push(ovX);
          allY.push(ovY);
          overlayEntries.push({ engId: pt.eng.id, currX: pt.x, currY: pt.y, ovX, ovY, style });
        }
      }
    }

    const nf = getCardNoiseFloor(card);
    if (nf) {
      allY.push(nf.bandMin, nf.bandMax);
    }
    const xScale = computeEngineSpeedScatterXScale(allX);
    const yScale = computeEngineScatterYScale(allY);
    const xSpan = Math.max(1e-6, xScale.max - xScale.min);
    const ySpan = Math.max(1e-6, yScale.max - yScale.min);
    const xPos = (v) => pad.left + ((v - xScale.min) / xSpan) * plotW;
    const yPos = (v) => pad.top + plotH * (1 - (v - yScale.min) / ySpan);
    const bgSurface = getCssVar("--bg-surface") || "#111621";

    const gridSvg = [];
    for (const v of yScale.ticks) {
      const y = yPos(v);
      const isBottom = Math.abs(v - yScale.min) < 1e-9;
      gridSvg.push(
        `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" class="${isBottom ? "chart-axis" : "chart-grid"}" />`
      );
      gridSvg.push(
        `<text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="chart-tick-label">${escapeHtml(v.toFixed(4))}</text>`
      );
    }

    for (const v of xScale.ticks) {
      const x = xPos(v);
      const isLeft = Math.abs(v - xScale.min) < 1e-9;
      gridSvg.push(
        `<line x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${pad.top + plotH}" class="${isLeft ? "chart-axis" : "kvq-regime-line"}" />`
      );
      gridSvg.push(
        `<line x1="${x.toFixed(1)}" y1="${pad.top + plotH}" x2="${x.toFixed(1)}" y2="${pad.top + plotH + 6}" class="chart-axis" />`
      );
      gridSvg.push(
        `<text x="${x.toFixed(1)}" y="${pad.top + plotH + 24}" text-anchor="middle" class="chart-tick-label">${escapeHtml(String(v))}</text>`
      );
    }

    const plottedPts = pareto.points.map((pt) => ({
      ...pt,
      px: Number(xPos(pt.x).toFixed(1)),
      py: Number(yPos(pt.y).toFixed(1)),
      isPareto: pareto.frontierIds.has(pt.eng.id)
    }));

    const frontierPlotted = pareto.frontier.map((pt) => ({
      ...pt,
      px: Number(xPos(pt.x).toFixed(1)),
      py: Number(yPos(pt.y).toFixed(1)),
      isPareto: true
    }));

    const overlayLayers = [];
    for (const ov of overlayEntries) {
      const meta = ENGINE_META[ov.engId] || ENGINE_META.shelf;
      const color = getCssVar(meta.colorVar) || "#38bdf8";
      const ox = Number(xPos(ov.ovX).toFixed(1));
      const oy = Number(yPos(ov.ovY).toFixed(1));
      const cx = Number(xPos(ov.currX).toFixed(1));
      const cy = Number(yPos(ov.currY).toFixed(1));
      if (Math.hypot(cx - ox, cy - oy) > 2.5) {
        overlayLayers.push(
          `<line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${color}" stroke-width="1.5" stroke-dasharray="${ov.style.dash}" opacity="${Math.max(0.35, ov.style.opacity * 0.65).toFixed(2)}" />`
        );
      }
      overlayLayers.push(
        `<g opacity="${Math.max(0.45, ov.style.opacity * 0.85).toFixed(2)}">${renderMarkerSvg(meta.shape, ox, oy, 4.6, color, false, bgSurface)}</g>`
      );
    }

    let paretoLineSvg = "";
    if (frontierPlotted.length >= 2) {
      const d = frontierPlotted
        .map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.px.toFixed(1)},${pt.py.toFixed(1)}`)
        .join(" ");
      paretoLineSvg = `<path d="${d}" fill="none" class="eng-pareto-line" stroke-dasharray="6 4" data-speed-kld-frontier="true" data-pareto-engines="${escapeHtml(frontierPlotted.map((p) => p.eng.id).join(","))}" />`;
    }

    const labelPlacements = placeEngineScatterLabels(plottedPts, frontierPlotted, {
      left: pad.left + 4,
      right: W - pad.right - 4,
      top: pad.top + 4,
      bottom: pad.top + plotH - 4
    }, {
      formatSub: (pt) => `${formatNum(pt.x, 1)} tok/s · ${formatKld(pt.y)}`,
      preferParetoSide: "bottom-right"
    });

    const ringLayers = [];
    const markerLayers = [];
    const labelLayers = [];
    const hitLayers = [];

    for (const pt of plottedPts) {
      const meta = ENGINE_META[pt.eng.id] || ENGINE_META.shelf;
      const color = getCssVar(meta.colorVar) || "#38bdf8";
      const markerR = pt.isPareto ? 7.0 : 6.0;

      if (pt.isPareto) {
        ringLayers.push(
          `<circle cx="${pt.px.toFixed(1)}" cy="${pt.py.toFixed(1)}" r="11.5" class="eng-pareto-ring" stroke="${color}" data-speed-kld-ring="${escapeHtml(pt.eng.id)}" />`
        );
      }

      markerLayers.push(
        `<g class="eng-pareto-marker" data-eng-speed-kld-point="${escapeHtml(pt.eng.id)}" data-eng-pareto="${pt.isPareto ? "true" : "false"}">${renderMarkerSvg(meta.shape, pt.px, pt.py, markerR, color, true, bgSurface)}</g>`
      );

      const placed = labelPlacements.get(pt.eng.id);
      if (placed) {
        labelLayers.push(
          `<text x="${placed.tx.toFixed(1)}" y="${placed.ty.toFixed(1)}" text-anchor="${placed.anchor}" class="eng-pareto-label">${escapeHtml(pt.eng.name)}</text>`
        );
        labelLayers.push(
          `<text x="${placed.tx.toFixed(1)}" y="${(placed.ty + 13.5).toFixed(1)}" text-anchor="${placed.anchor}" class="eng-pareto-sub">${escapeHtml(placed.subStr)}</text>`
        );
      }

      hitLayers.push(
        `<circle cx="${pt.px.toFixed(1)}" cy="${pt.py.toFixed(1)}" r="18" class="eng-pareto-hit eng-speed-kld-hit" tabindex="0" role="button" aria-label="${escapeHtml(I18N.engSpeedKldPointAria(pt.eng.name, formatNum(pt.x, 1), formatKld(pt.y)))}" data-eng-speed-kld-card="${escapeHtml(card.id)}" data-eng-speed-kld-id="${escapeHtml(pt.eng.id)}" data-eng-c1-decode="${pt.x}" data-eng-kld="${pt.y}" data-eng-pareto="${pt.isPareto ? "true" : "false"}" />`
      );
    }

    return `
      <svg class="eng-pareto-svg eng-speed-kld-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img"
           data-eng-speed-kld-svg="${escapeHtml(card.id)}"
           data-point-count="${plottedPts.length}"
           data-x-min="${xScale.min}" data-x-max="${xScale.max}"
           data-y-min="${yScale.min.toFixed(4)}" data-y-max="${yScale.max.toFixed(4)}"
           data-pareto-count="${frontierPlotted.length}"
           data-pareto-engines="${escapeHtml(frontierPlotted.map((p) => p.eng.id).join(","))}"
           aria-label="${escapeHtml(I18N.engSpeedKldAria(card.model))}">
        <text x="${pad.left}" y="22" class="chart-tick-label">${escapeHtml(I18N.engSpeedKldYAxis)}</text>
        <text x="${W - pad.right}" y="22" text-anchor="end" class="ax-pareto-hint">${escapeHtml(I18N.engSpeedKldHint)}</text>
        ${gridSvg.join("")}
        ${renderNoiseFloorBandSvg(nf, pad, plotW, plotH, W, yPos)}
        ${overlayLayers.join("")}
        ${paretoLineSvg}
        ${ringLayers.join("")}
        ${markerLayers.join("")}
        ${labelLayers.join("")}
        ${hitLayers.join("")}
        <text x="${(pad.left + plotW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" class="chart-x-label">${escapeHtml(I18N.engSpeedKldXAxis)}</text>
      </svg>
    `;
  }

  function buildEngineVramKldScatterSvg(card, paretoData) {
    const pareto = paretoData || computeEngineVramKldPareto(getVisibleEngines(card));
    if (!pareto.points.length) return "";

    const W = 800;
    const H = 440;
    const pad = { top: 44, right: 44, bottom: 56, left: 78 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const nf = getCardNoiseFloor(card);
    const vramYVals = pareto.points.map((p) => p.y);
    if (nf) {
      vramYVals.push(nf.bandMin, nf.bandMax);
    }
    const xScale = computeEngineScatterXScale(pareto.points.map((p) => p.x));
    const yScale = computeEngineScatterYScale(vramYVals);
    const xSpan = Math.max(1e-6, xScale.max - xScale.min);
    const ySpan = Math.max(1e-6, yScale.max - yScale.min);
    const xPos = (v) => pad.left + ((v - xScale.min) / xSpan) * plotW;
    const yPos = (v) => pad.top + plotH * (1 - (v - yScale.min) / ySpan);
    const bgSurface = getCssVar("--bg-surface") || "#111621";

    const gridSvg = [];
    for (const v of yScale.ticks) {
      const y = yPos(v);
      const isBottom = Math.abs(v - yScale.min) < 1e-9;
      gridSvg.push(
        `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" class="${isBottom ? "chart-axis" : "chart-grid"}" />`
      );
      gridSvg.push(
        `<text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="chart-tick-label">${escapeHtml(v.toFixed(4))}</text>`
      );
    }

    for (const v of xScale.ticks) {
      const x = xPos(v);
      const isLeft = Math.abs(v - xScale.min) < 1e-9;
      gridSvg.push(
        `<line x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${pad.top + plotH}" class="${isLeft ? "chart-axis" : "kvq-regime-line"}" />`
      );
      gridSvg.push(
        `<line x1="${x.toFixed(1)}" y1="${pad.top + plotH}" x2="${x.toFixed(1)}" y2="${pad.top + plotH + 6}" class="chart-axis" />`
      );
      gridSvg.push(
        `<text x="${x.toFixed(1)}" y="${pad.top + plotH + 24}" text-anchor="middle" class="chart-tick-label">${escapeHtml(String(v))}</text>`
      );
    }

    const plottedPts = pareto.points.map((pt) => ({
      ...pt,
      px: Number(xPos(pt.x).toFixed(1)),
      py: Number(yPos(pt.y).toFixed(1)),
      isPareto: pareto.frontierIds.has(pt.eng.id)
    }));

    const frontierPlotted = pareto.frontier.map((pt) => ({
      ...pt,
      px: Number(xPos(pt.x).toFixed(1)),
      py: Number(yPos(pt.y).toFixed(1)),
      isPareto: true
    }));

    let paretoLineSvg = "";
    if (frontierPlotted.length >= 2) {
      const d = frontierPlotted
        .map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.px.toFixed(1)},${pt.py.toFixed(1)}`)
        .join(" ");
      paretoLineSvg = `<path d="${d}" fill="none" class="eng-pareto-line" stroke-dasharray="6 4" data-pareto-frontier="true" data-pareto-engines="${escapeHtml(frontierPlotted.map((p) => p.eng.id).join(","))}" />`;
    }

    const labelPlacements = placeVramKldScatterLabels(plottedPts, frontierPlotted, {
      left: pad.left + 4,
      right: W - pad.right - 4,
      top: pad.top + 4,
      bottom: pad.top + plotH - 4
    });

    const ringLayers = [];
    const markerLayers = [];
    const labelLayers = [];
    const hitLayers = [];

    for (const pt of plottedPts) {
      const meta = ENGINE_META[pt.eng.id] || ENGINE_META.shelf;
      const color = getCssVar(meta.colorVar) || "#38bdf8";
      const markerR = pt.isPareto ? 7.0 : 6.0;

      if (pt.isPareto) {
        ringLayers.push(
          `<circle cx="${pt.px.toFixed(1)}" cy="${pt.py.toFixed(1)}" r="11.5" class="eng-pareto-ring" stroke="${color}" data-pareto-ring="${escapeHtml(pt.eng.id)}" />`
        );
      }

      markerLayers.push(
        `<g class="eng-pareto-marker" data-eng-point="${escapeHtml(pt.eng.id)}" data-eng-pareto="${pt.isPareto ? "true" : "false"}">${renderMarkerSvg(meta.shape, pt.px, pt.py, markerR, color, true, bgSurface)}</g>`
      );

      const placed = labelPlacements.get(pt.eng.id);
      if (placed) {
        labelLayers.push(
          `<text x="${placed.tx.toFixed(1)}" y="${placed.ty.toFixed(1)}" text-anchor="${placed.anchor}" class="eng-pareto-label">${escapeHtml(pt.eng.name)}</text>`
        );
        labelLayers.push(
          `<text x="${placed.tx.toFixed(1)}" y="${(placed.ty + 13.5).toFixed(1)}" text-anchor="${placed.anchor}" class="eng-pareto-sub">${escapeHtml(placed.subStr)}</text>`
        );
      }

      hitLayers.push(
        `<circle cx="${pt.px.toFixed(1)}" cy="${pt.py.toFixed(1)}" r="18" class="eng-pareto-hit" data-eng-scatter-card="${escapeHtml(card.id)}" data-eng-scatter-id="${escapeHtml(pt.eng.id)}" data-eng-vram="${pt.x}" data-eng-kld="${pt.y}" data-eng-pareto="${pt.isPareto ? "true" : "false"}" />`
      );
    }

    return `
      <svg class="eng-pareto-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img"
           data-eng-scatter-svg="${escapeHtml(card.id)}"
           data-x-min="${xScale.min}" data-x-max="${xScale.max}"
           data-y-min="${yScale.min.toFixed(4)}" data-y-max="${yScale.max.toFixed(4)}"
           data-pareto-count="${frontierPlotted.length}"
           data-pareto-engines="${escapeHtml(frontierPlotted.map((p) => p.eng.id).join(","))}"
           aria-label="${escapeHtml(I18N.engScatterAria(card.model))}">
        <text x="${pad.left}" y="22" class="chart-tick-label">${escapeHtml(I18N.engScatterYAxis)}</text>
        <text x="${W - pad.right}" y="22" text-anchor="end" class="ax-pareto-hint">${escapeHtml(I18N.engScatterHint)}</text>
        ${gridSvg.join("")}
        ${renderNoiseFloorBandSvg(nf, pad, plotW, plotH, W, yPos)}
        ${paretoLineSvg}
        ${ringLayers.join("")}
        ${markerLayers.join("")}
        ${labelLayers.join("")}
        ${hitLayers.join("")}
        <text x="${(pad.left + plotW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" class="chart-x-label">${escapeHtml(I18N.engScatterXAxis)}</text>
      </svg>
    `;
  }

  function renderEngineCompareCard(card, overlayIds) {
    const allEngines = getVisibleEngines(card);
    const selectedEngines = getSelectedEngines(card);
    const selectedIds = new Set(selectedEngines.map((e) => e.id));
    const allSelected = selectedEngines.length === allEngines.length;
    const noneSelected = selectedEngines.length === 0;
    const top3Ids = getTopEngineIds(card, 3);
    const isTop3Selected =
      allEngines.length > 3 &&
      selectedEngines.length === top3Ids.length &&
      top3Ids.every((id) => selectedIds.has(id));

    const primaryCompareId = overlayIds[0] || null;
    const primaryCompareCard = primaryCompareId ? findMatchingEngineCompareCard(primaryCompareId, card.id) : null;
    const primaryCompareMeta = primaryCompareId ? getSnapshotMeta(primaryCompareId) : null;
    const metricMeta = getMetricMeta();

    const targetC = state.metric === "total" ? 16 : 1;
    const shelfEng = allEngines.find((e) => e.id === "shelf") || allEngines[0];
    const shelfVal = shelfEng ? getSeriesValue(shelfEng, targetC, state.metric) : null;
    const prevShelf = primaryCompareCard ? findMatchingEngineEntry(primaryCompareCard, shelfEng?.id) : null;
    const shelfDelta = prevShelf ? computeDelta(shelfVal, getSeriesValue(prevShelf, targetC, state.metric)) : null;

    const filterChipsHtml = allEngines
      .map((eng) => {
        const active = selectedIds.has(eng.id);
        return `<button type="button" class="eng-filter-chip ${active ? "active" : ""}" data-eng-toggle-card="${escapeHtml(card.id)}" data-eng-toggle-id="${escapeHtml(eng.id)}" aria-pressed="${active}" title="${escapeHtml(I18N.engFilterChipTitle(eng.name, active))}">${renderEngineSwatchHtml(eng.id)}<span>${escapeHtml(eng.name)}</span></button>`;
      })
      .join("");

    const legendItems = selectedEngines
      .map((eng) => {
        const refVal = getSeriesValue(eng, targetC, state.metric);
        let valDisplay = refVal !== null ? formatNum(refVal, 1) : "—";
        if (refVal === null && state.metric === "total") {
          const fallback = getHighestMeasuredConcurrency(eng, state.metric);
          if (fallback) {
            valDisplay = `${formatNum(fallback.val, 1)} (c=${fallback.c})`;
          }
        }
        const noteLabel = eng.serial_queue_detected ? I18N.serialQueueShort : eng.note;
        const noteTag =
          eng.max_c < 16 || eng.serial_queue_detected
            ? `<span class="eng-note-tag">${escapeHtml(noteLabel)}</span>`
            : "";
        return `
          <span class="legend-item">
            ${renderEngineSwatchHtml(eng.id)}
            <span>${escapeHtml(eng.name)}</span>
            ${noteTag}
            <span class="legend-val tabular">${escapeHtml(valDisplay)}</span>
          </span>
        `;
      })
      .join("");

    const nf = getCardNoiseFloor(card);
    const validKlds = selectedEngines.map((e) => e.kld_vs_bf16).filter(Number.isFinite);
    const minKld = validKlds.length ? Math.min(...validKlds) : Infinity;
    const validKvVramVals = selectedEngines
      .map((e) => e.kv_available_vram_gib)
      .filter((v) => typeof v === "number" && Number.isFinite(v) && v > 0);
    const maxKvVram = validKvVramVals.length ? Math.max(...validKvVramVals) : 0;

    const noiseFloorRefRow = nf
      ? `
        <tr class="eng-noise-floor-row" data-noise-floor-row="true" title="${escapeHtml(nf.tooltipText)}">
          <td>
            <span class="kv-tier-name-cell">
              <span class="eng-noise-floor-swatch" aria-hidden="true"></span>
              <span>${escapeHtml(I18N.noiseFloorRowName)}</span>
              <span class="base-tag noise-floor-tag">${escapeHtml(I18N.noiseFloorRowBadge)}</span>
            </span>
          </td>
          <td class="mono">${escapeHtml(I18N.noiseFloorRowQuant)}</td>
          <td class="tabular">—</td>
          <td class="tabular">—</td>
          <td class="tabular eng-nf-kld-cell" title="${escapeHtml(nf.tooltipText)}">
            <span class="cell-main">${escapeHtml(`${nf.bandMinShort}–${nf.bandMaxShort}`)}</span>
            <span class="eng-cell-sub">${escapeHtml(I18N.noiseFloorRowSub(nf.fp32Short, nf.c256Short, nf.sdpaShort))}</span>
          </td>
          <td class="tabular">${escapeHtml(nf.top1RangeText)}</td>
          <td class="tabular" colspan="3"><span class="eng-cell-sub">${escapeHtml(I18N.noiseFloorRowSpeedNote)}</span></td>
        </tr>
      `
      : "";

    const summaryRows = noneSelected
      ? `
        <tr>
          <td colspan="9" class="eng-table-empty-cell">
            <span>${escapeHtml(I18N.engEmptySelection)}</span>
            <button type="button" class="eng-show-all-btn" data-eng-select-all="${escapeHtml(card.id)}">${escapeHtml(I18N.engFilterShowAll)}</button>
          </td>
        </tr>
      `
      : noiseFloorRefRow + selectedEngines
          .map((eng) => {
            const prevEng = findMatchingEngineEntry(primaryCompareCard, eng.id);
            const c1Curr = getSeriesValue(eng, 1, "per_user");
            const c1Prev = prevEng ? getSeriesValue(prevEng, 1, "per_user") : null;
            const c1Delta = computeDelta(c1Curr, c1Prev);

            const c16Curr = getSeriesValue(eng, 16, state.metric);
            const c16Prev = prevEng ? getSeriesValue(prevEng, 16, state.metric) : null;
            const c16Delta = computeDelta(c16Curr, c16Prev);

            const kldDiff = prevEng ? computeKldDiffBadge(eng.kld_vs_bf16, prevEng.kld_vs_bf16) : null;
            const pf = eng.prefill || {};
            const isBestKld = Number.isFinite(eng.kld_vs_bf16) && Math.abs(eng.kld_vs_bf16 - minKld) < 0.00005;

            const modelVram =
              typeof eng.model_vram_excl_kv_gib === "number" && Number.isFinite(eng.model_vram_excl_kv_gib)
                ? eng.model_vram_excl_kv_gib
                : null;
            const prevModelVram =
              prevEng && typeof prevEng.model_vram_excl_kv_gib === "number" && Number.isFinite(prevEng.model_vram_excl_kv_gib)
                ? prevEng.model_vram_excl_kv_gib
                : null;
            const modelVramDelta = computeLowerIsBetterDelta(modelVram, prevModelVram);
            const offloadText = typeof eng.offload_summary === "string" && eng.offload_summary.trim() ? eng.offload_summary.trim() : "";
            const vramTipParts = [];
            if (modelVram !== null) vramTipParts.push(I18N.tipModelVram(formatNum(modelVram, 2)));
            if (offloadText) vramTipParts.push(I18N.tipHostOffload(offloadText));
            if (typeof eng.host_rss_gib === "number" && Number.isFinite(eng.host_rss_gib)) {
              vramTipParts.push(I18N.tipHostRss(formatNum(eng.host_rss_gib, 2)));
            }

            const kvAvail =
              typeof eng.kv_available_vram_gib === "number" && Number.isFinite(eng.kv_available_vram_gib)
                ? eng.kv_available_vram_gib
                : null;
            const prevKvAvail =
              prevEng && typeof prevEng.kv_available_vram_gib === "number" && Number.isFinite(prevEng.kv_available_vram_gib)
                ? prevEng.kv_available_vram_gib
                : null;
            const kvAvailDelta = computeDelta(kvAvail, prevKvAvail);
            const isBestKvVram = kvAvail !== null && maxKvVram > 0 && kvAvail >= maxKvVram;
            const kvTipParts = [];
            if (kvAvail !== null) kvTipParts.push(I18N.tipKvAvailVram(formatNum(kvAvail, 2)));
            if (eng.kv_dtype) kvTipParts.push(I18N.tipSpeedKvFmt(kvFormatLabel(eng.kv_dtype, eng.id)));

            return `
              <tr>
                <td>
                  <span class="kv-tier-name-cell">
                    ${renderEngineSwatchHtml(eng.id)}
                    <span>${escapeHtml(eng.name)}</span>
                    ${eng.max_c < 16 || eng.serial_queue_detected ? `<span class="eng-note-tag">${escapeHtml(eng.serial_queue_detected ? I18N.serialQueueShort : eng.note)}</span>` : ""}
                  </span>
                </td>
                <td class="mono">${escapeHtml(eng.quant)}</td>
                <td class="tabular eng-vram-cell" title="${escapeHtml(vramTipParts.join(" · "))}">
                  <span class="cell-main">${modelVram !== null ? `${formatNum(modelVram, 2)} GiB` : "—"}</span>
                  ${modelVramDelta ? `<span class="delta-inline ${modelVramDelta.cls}">${modelVramDelta.pctText}</span>` : ""}
                  ${offloadText ? `<span class="eng-cell-sub">${escapeHtml(offloadText)}</span>` : ""}
                </td>
                <td class="tabular eng-ctx-cell" title="${escapeHtml(kvTipParts.join(" · "))}">
                  <span class="${isBestKvVram ? "eng-ctx-best" : "cell-main"}">${kvAvail !== null ? `${formatNum(kvAvail, 2)} GiB` : "—"}</span>
                  ${kvAvailDelta ? `<span class="delta-inline ${kvAvailDelta.cls}">${kvAvailDelta.pctText}</span>` : ""}
                </td>
                <td class="tabular">
                  <span class="${isBestKld ? "kld-best" : ""}">${formatKld(eng.kld_vs_bf16)}</span>
                  ${kldDiff ? `<span class="delta-inline ${kldDiff.cls}">${kldDiff.text}</span>` : ""}
                </td>
                <td class="tabular">${formatNum(eng.top1_pct, 1)}%</td>
                <td class="tabular">
                  <span class="cell-main">${formatNum(c1Curr, 1)}</span>
                  ${c1Delta ? `<span class="delta-inline ${c1Delta.cls}">${c1Delta.pctText}</span>` : ""}
                </td>
                <td class="tabular">
                  ${c16Curr !== null ? `<span class="cell-main">${formatNum(c16Curr, 1)}</span>${c16Delta ? `<span class="delta-inline ${c16Delta.cls}">${c16Delta.pctText}</span>` : ""}` : "—"}
                </td>
                <td class="tabular eng-prefill-triple">
                  ${formatInt(pf["2Ki"])} / ${formatInt(pf["16Ki"])} / ${formatInt(pf["128Ki"])}
                </td>
              </tr>
            `;
          })
          .join("");

    let activeCmdEngId = state.engineCmdByCard.get(card.id);
    if (!allEngines.some((e) => e.id === activeCmdEngId)) {
      activeCmdEngId = allEngines[0]?.id || null;
      if (activeCmdEngId) state.engineCmdByCard.set(card.id, activeCmdEngId);
    }
    const activeCmdEng = allEngines.find((e) => e.id === activeCmdEngId) || allEngines[0];
    const isExpanded = state.expandedEngineCmdCards.has(card.id);
    const isSummaryTableOpen = state.expandedEngineSummaryTables.has(card.id);
    const speedKldPareto = computeEngineSpeedKldPareto(selectedEngines);
    const pareto = computeEngineVramKldPareto(selectedEngines);

    const cmdTabsHtml = allEngines
      .map((eng) => {
        const active = eng.id === activeCmdEngId ? "active" : "";
        return `<button type="button" class="cmd-tab ${active}" data-eng-cmd-card="${escapeHtml(card.id)}" data-eng-cmd-id="${escapeHtml(eng.id)}">${escapeHtml(eng.name)}</button>`;
      })
      .join("");

    const c16ColLabel = state.metric === "total" ? I18N.engC16TotalCol : "c=16 (tok/s/user)";
    const speedKldChainText = speedKldPareto.frontier.map((p) => p.eng.name).join(" → ");
    const speedKldScatterHtml = speedKldPareto.points.length
      ? `
        <div class="eng-pareto-section eng-speed-kld-section">
          <div class="eng-pareto-head">
            <div class="kvq-chart-title-group">
              <span class="kvq-chart-title">${escapeHtml(I18N.engSpeedKldTitle)}</span>
              <span class="kvq-chart-sub">${escapeHtml(I18N.engSpeedKldSub(speedKldPareto.frontier.length, speedKldChainText))}</span>
            </div>
            <div class="eng-pareto-legend" aria-label="${escapeHtml(I18N.engSpeedKldLegendAria)}">
              <span class="eng-pareto-legend-item">
                <svg width="24" height="10" viewBox="0 0 24 10" aria-hidden="true">
                  <line x1="1" y1="5" x2="23" y2="5" class="eng-pareto-line" stroke-dasharray="5 3" />
                </svg>
                <span>${escapeHtml(I18N.engParetoFrontier)}</span>
              </span>
              <span class="eng-pareto-legend-item">
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <circle cx="8" cy="8" r="6" class="eng-pareto-ring-swatch" />
                  <circle cx="8" cy="8" r="2.8" fill="var(--accent)" />
                </svg>
                <span>${escapeHtml(I18N.engParetoOptimal)}</span>
              </span>
              ${nf ? `
              <span class="eng-pareto-legend-item eng-noise-floor-legend" title="${escapeHtml(nf.tooltipText)}">
                <svg width="24" height="12" viewBox="0 0 24 12" aria-hidden="true">
                  <rect x="1" y="2" width="22" height="8" rx="1.5" class="eng-noise-floor-band" />
                  <line x1="1" y1="6" x2="23" y2="6" class="eng-noise-floor-line" stroke-dasharray="3 2" />
                </svg>
                <span>${escapeHtml(I18N.noiseFloorLegend(nf.bandMinShort, nf.bandMaxShort))}</span>
              </span>` : ""}
            </div>
          </div>
          <div class="eng-pareto-chart-wrap">
            ${buildEngineSpeedKldScatterSvg(card, speedKldPareto, overlayIds)}
          </div>
        </div>
      `
      : "";

    const paretoChainText = pareto.frontier.map((p) => p.eng.name).join(" → ");
    const vramKldScatterHtml = pareto.points.length
      ? `
        <div class="eng-pareto-section">
          <div class="eng-pareto-head">
            <div class="kvq-chart-title-group">
              <span class="kvq-chart-title">${escapeHtml(I18N.engParetoTitle)}</span>
              <span class="kvq-chart-sub">${escapeHtml(I18N.engParetoSub(pareto.frontier.length, paretoChainText))}</span>
            </div>
            <div class="eng-pareto-legend" aria-label="${escapeHtml(I18N.engParetoLegendAria)}">
              <span class="eng-pareto-legend-item">
                <svg width="24" height="10" viewBox="0 0 24 10" aria-hidden="true">
                  <line x1="1" y1="5" x2="23" y2="5" class="eng-pareto-line" stroke-dasharray="5 3" />
                </svg>
                <span>${escapeHtml(I18N.engParetoFrontier)}</span>
              </span>
              <span class="eng-pareto-legend-item">
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <circle cx="8" cy="8" r="6" class="eng-pareto-ring-swatch" />
                  <circle cx="8" cy="8" r="2.8" fill="var(--accent)" />
                </svg>
                <span>${escapeHtml(I18N.engParetoOptimal)}</span>
              </span>
              ${nf ? `
              <span class="eng-pareto-legend-item eng-noise-floor-legend" title="${escapeHtml(nf.tooltipText)}">
                <svg width="24" height="12" viewBox="0 0 24 12" aria-hidden="true">
                  <rect x="1" y="2" width="22" height="8" rx="1.5" class="eng-noise-floor-band" />
                  <line x1="1" y1="6" x2="23" y2="6" class="eng-noise-floor-line" stroke-dasharray="3 2" />
                </svg>
                <span>${escapeHtml(I18N.noiseFloorLegend(nf.bandMinShort, nf.bandMaxShort))}</span>
              </span>` : ""}
            </div>
          </div>
          <div class="eng-pareto-chart-wrap">
            ${buildEngineVramKldScatterSvg(card, pareto)}
          </div>
        </div>
      `
      : "";

    const chartsBodyHtml = noneSelected
      ? `
        <div class="eng-empty-state" role="status">
          <p class="eng-empty-text">${escapeHtml(I18N.engEmptySelection)}</p>
          <button type="button" class="eng-show-all-btn" data-eng-select-all="${escapeHtml(card.id)}">${escapeHtml(I18N.engFilterShowAll)}</button>
        </div>
      `
      : `
        <div class="eng-chart-section eng-decode-section">
          <div class="eng-subchart-head">
            <span class="kvq-chart-title">${escapeHtml(I18N.engDecodeTitle)}</span>
            <span class="legend-axis-hint">${escapeHtml(metricMeta.hint)}</span>
          </div>
          <div class="card-legend eng-decode-legend">
            <div class="legend-series-list">${legendItems}</div>
          </div>
          <div class="chart-wrap">
            ${buildEngineCompareChartSvg(card, overlayIds, selectedEngines)}
          </div>
        </div>

        <div class="eng-chart-section eng-prefill-section">
          <div class="eng-subchart-head">
            <div class="kvq-chart-title-group">
              <span class="kvq-chart-title">${escapeHtml(I18N.engPrefillTitle)}</span>
              <span class="kvq-chart-sub">${escapeHtml(I18N.engPrefillSub)}</span>
            </div>
          </div>
          <div class="eng-prefill-chart-wrap">
            ${buildEnginePrefillChartSvg(card, overlayIds, selectedEngines)}
          </div>
        </div>

        ${speedKldScatterHtml}

        ${vramKldScatterHtml}
      `;

    const summaryClosedLabel = allSelected
      ? I18N.engSummaryClosed(allEngines.length)
      : I18N.engSummaryClosedFiltered(selectedEngines.length, allEngines.length);
    const summaryOpenLabel = allSelected
      ? I18N.engSummaryOpen(allEngines.length)
      : I18N.engSummaryOpenFiltered(selectedEngines.length, allEngines.length);
    const samplingMode = resolveEngineCompareSamplingMode(card);
    const samplingBadgeLabel =
      samplingMode === "hf_recommended" ? I18N.samplingBadgeHf : I18N.samplingBadgeGreedy;
    const samplingBadgeTip =
      samplingMode === "hf_recommended" ? I18N.samplingBadgeHfTip : I18N.samplingBadgeGreedyTip;

    return `
      <article class="profile-card engine-compare-card" data-eng-card-id="${escapeHtml(card.id)}">
        <div class="card-header">
          <div class="card-header-main">
            <div class="badge-row">
              <span class="gpu-badge gpu-1">${escapeHtml(card.gpu_label)}</span>
              <span class="meta-pill mono">${escapeHtml(card.topology)}</span>
              <span class="meta-pill bench-pill">bench: ${escapeHtml(card.benchmark)}</span>
              <a class="meta-pill sampling-pill" href="#sampling-protocol-notes" data-sampling-mode="${escapeHtml(samplingMode)}" title="${escapeHtml(samplingBadgeTip)}">${escapeHtml(samplingBadgeLabel)}</a>
              <span class="meta-pill">${escapeHtml(I18N.refBadge(card.reference_logits))}</span>
              ${nf ? `<a class="meta-pill noise-floor-pill" href="#bf16-noise-floor-methodology" title="${escapeHtml(nf.tooltipText)}">${escapeHtml(I18N.noiseFloorBadge(nf.bandMinShort, nf.bandMaxShort))}</a>` : ""}
            </div>
            <div class="model-line">
              <h2 class="model-name">${escapeHtml(I18N.engCardTitle(card.model, allEngines.length, new Set(allEngines.map((e) => (e.id === "strata_gsq_rco" ? "strata" : e.id))).size))}</h2>
              <span class="quant-meta">${escapeHtml(allEngines.map((e) => e.name).join(" / "))}</span>
            </div>
            ${allEngines.some((e) => e.id === "rad") ? `<p class="quant-meta">${escapeHtml(I18N.radThinkingNote)}</p>` : ""}
          </div>

          <div class="card-callout">
            <div class="callout-label">${escapeHtml(state.metric === "total" ? I18N.shelfTotalCallout : I18N.shelfPerUserCallout)}</div>
            <div class="callout-value tabular">${shelfVal !== null ? formatNum(shelfVal, 1) : "—"}</div>
            <div class="callout-sub">
              <span>${escapeHtml(metricMeta.shortUnit)} · KLD ${shelfEng ? formatKld(shelfEng.kld_vs_bf16) : "—"}</span>
              ${shelfDelta ? `<span class="delta-inline ${shelfDelta.cls}">${shelfDelta.pctText}</span>` : ""}
            </div>
          </div>
        </div>

        <div class="eng-filter-controls" data-eng-filter-bar="${escapeHtml(card.id)}">
          <div class="eng-filter-bar">
            <span class="kvq-engine-label">${escapeHtml(I18N.engFilterLabel)}</span>
            <div class="eng-filter-actions" role="group" aria-label="${escapeHtml(I18N.engFilterActionsAria)}">
              <button type="button" class="kvq-preset-btn ${allSelected ? "active" : "is-actionable"}" data-eng-select-all="${escapeHtml(card.id)}" aria-pressed="${allSelected}" ${allSelected ? "disabled" : ""}>${escapeHtml(I18N.engFilterShowAll)}</button>
              ${allEngines.length > 3 ? `<button type="button" class="kvq-preset-btn ${isTop3Selected ? "active" : ""}" data-eng-select-top="${escapeHtml(card.id)}" aria-pressed="${isTop3Selected}">${escapeHtml(I18N.engFilterTop3)}</button>` : ""}
            </div>
            <span class="kvq-engine-status tabular">${escapeHtml(I18N.engFilterStatus(selectedEngines.length, allEngines.length))}</span>
          </div>
          <div class="eng-filter-chips" role="group" aria-label="${escapeHtml(I18N.engFilterChipsAria)}">
            ${filterChipsHtml}
          </div>
        </div>

        ${chartsBodyHtml}

        <div class="kv-table-section kv-table-collapsible">
          <details class="table-details" data-eng-summary-details="${escapeHtml(card.id)}"${isSummaryTableOpen ? " open" : ""}>
            <summary class="table-details-summary">
              <span class="table-details-summary-main">
                <span class="table-details-caret" aria-hidden="true">▸</span>
                <span class="table-details-label-closed">${escapeHtml(summaryClosedLabel)}</span>
                <span class="table-details-label-open">${escapeHtml(summaryOpenLabel)}</span>
              </span>
              <span class="table-details-meta">${escapeHtml(I18N.engSummaryMeta)}${primaryCompareMeta ? ` · ${escapeHtml(I18N.diffVs(primaryCompareMeta.short_label))}` : ""}</span>
            </summary>
            <div class="table-details-body">
              <div class="kv-table-scroll">
                <table class="kv-tier-table eng-table">
                  <thead>
                    <tr>
                      <th>${escapeHtml(I18N.thEngine)}</th>
                      <th>${escapeHtml(I18N.thQuant)}</th>
                      <th title="${escapeHtml(I18N.thModelVramTitle)}">${escapeHtml(I18N.thModelVram)}</th>
                      <th title="${escapeHtml(I18N.thKvAvailVramTitle)}">${escapeHtml(I18N.thKvAvailVram)}</th>
                      <th>${escapeHtml(I18N.thKldVsBf16)}</th>
                      <th>Top-1 (%)</th>
                      <th>c=1 (tok/s/user)</th>
                      <th>${escapeHtml(c16ColLabel)}</th>
                      <th>Prefill 2Ki / 16Ki / 128Ki</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${summaryRows}
                  </tbody>
                </table>
              </div>
            </div>
          </details>
        </div>

        <div class="cmd-footer">
          <details class="cmd-details" data-eng-details="${escapeHtml(card.id)}" ${isExpanded ? "open" : ""}>
            <summary class="cmd-details-summary">
              <span>${escapeHtml(I18N.engCmdSummary(allEngines.length, activeCmdEng?.name || ""))}</span>
              <span class="cmd-details-caret" aria-hidden="true">▸</span>
            </summary>
            <div class="cmd-details-body">
              <div class="cmd-top">
                <div class="cmd-tabs" role="group" aria-label="${escapeHtml(I18N.engCmdTabsAria)}">
                  ${cmdTabsHtml}
                </div>
                <div class="cmd-actions">
                  <a class="cmd-btn cmd-repro-link" href="./repro/index.html" title="${escapeHtml(I18N.reproLinkTitle)}">
                    ${escapeHtml(I18N.reproLinkLabel)}
                  </a>
                  <button type="button" class="cmd-btn" data-copy-eng-cmd="${escapeHtml(card.id)}" ${activeCmdEng?.command ? "" : "disabled"}>
                    ${escapeHtml(I18N.cmdCopy)}
                  </button>
                </div>
              </div>
              <div class="cmd-box expanded">${escapeHtml(activeCmdEng?.command || I18N.engCmdNone)}</div>
            </div>
          </details>
        </div>
      </article>
    `;
  }

  function computeKvQuantXScale(widths) {
    if (!widths.length) {
      return { xMin: 3.5, xMax: 16.5, ticks: [4, 6, 8, 10, 12, 14, 16] };
    }
    const minW = Math.min(...widths);
    const maxW = Math.max(...widths);
    const rawSpan = maxW - minW;
    if (rawSpan < 0.5) {
      const xMin = Math.max(0, Math.floor(minW - 1));
      const xMax = Math.ceil(maxW + 1);
      const ticks = [];
      for (let t = Math.ceil(xMin); t <= xMax; t += 1) {
        ticks.push(t);
      }
      return { xMin, xMax, ticks };
    }
    const padLeft = Math.max(0.45, rawSpan * 0.05);
    const padRight = Math.max(0.5, rawSpan * 0.05);
    const xMin = Math.max(0, Number((minW - padLeft).toFixed(3)));
    const xMax = Number((maxW + padRight).toFixed(3));
    const span = xMax - xMin;
    const tickStep = span <= 6 ? 1 : span <= 16 ? 2 : 4;
    const firstTick = Math.ceil(xMin / tickStep) * tickStep;
    const ticks = [];
    for (let t = firstTick; t <= xMax + 1e-9; t += tickStep) {
      ticks.push(Number(t.toFixed(2)));
    }
    return { xMin, xMax, ticks };
  }

  function computeKvQuantYScale(metricId, vals) {
    if (!vals.length) {
      return { yMin: 0, yMax: 1, ticks: [0, 0.5, 1] };
    }
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);

    if (metricId === "top1_pct") {
      const rawSpan = maxVal - minVal;
      if (rawSpan <= 0.6) {
        const yMin = Math.max(0, Math.floor((minVal - 0.15) * 5) / 5);
        const yMax = Math.min(100, Math.ceil((maxVal + 0.15) * 5) / 5);
        const step = 0.2;
        const ticks = [];
        for (let v = yMin; v <= yMax + 1e-9; v += step) {
          ticks.push(Number(v.toFixed(2)));
        }
        return { yMin, yMax, ticks };
      }
      const yMin = Math.max(0, Math.floor((minVal - 0.2) * 2) / 2);
      const yMax = Math.min(100, Math.ceil((maxVal + 0.2) * 2) / 2);
      const span = Math.max(0.5, yMax - yMin);
      const step = span <= 2.5 ? 0.5 : span <= 6 ? 1.0 : 2.0;
      const ticks = [];
      for (let v = yMin; v <= yMax + 1e-9; v += step) {
        ticks.push(Number(v.toFixed(2)));
      }
      return { yMin, yMax, ticks };
    }

    if (metricId === "kld_8k") {
      const rawSpan = Math.max(0.001, maxVal - minVal);
      const targetSpan = rawSpan * 1.3;
      const step =
        targetSpan <= 0.003
          ? 0.0005
          : targetSpan <= 0.008
            ? 0.001
            : targetSpan <= 0.016
              ? 0.002
              : targetSpan <= 0.035
                ? 0.004
                : Math.max(0.005, Math.ceil((targetSpan / 6) * 200) / 200);
      const yMin = Math.max(0, Math.floor((minVal - rawSpan * 0.15) / step) * step);
      let yMax = Math.ceil((maxVal + rawSpan * 0.15) / step) * step;
      if (yMax - yMin < step * 2) {
        yMax = Number((yMax + step).toFixed(6));
      }
      const ticks = [];
      for (let v = yMin; v <= yMax + 1e-9; v += step) {
        ticks.push(Number(v.toFixed(4)));
      }
      return { yMin: Number(yMin.toFixed(4)), yMax: Number(yMax.toFixed(4)), ticks };
    }

    // delta_kld (default)
    const paddedMax = Math.max(0.001, maxVal * 1.15);
    const step =
      paddedMax <= 0.0042
        ? 0.0005
        : paddedMax <= 0.008
          ? 0.001
          : Math.max(0.002, Math.ceil((paddedMax / 6) * 1000) / 1000);
    const yMax = Number((Math.ceil(paddedMax / step) * step).toFixed(4));
    const yMin =
      minVal < 0 ? Number((-Math.max(step, Math.ceil(Math.abs(minVal) / step) * step)).toFixed(4)) : 0;
    const ticks = [];
    for (let v = yMin; v <= yMax + 1e-9; v += step) {
      ticks.push(Number(v.toFixed(4)));
    }
    return { yMin, yMax, ticks };
  }

  function buildKvQuantChartSvg(card, chartRows, selectedEngineCount) {
    const metricMeta = KV_ACC_METRIC_META[state.kvAccChartMetric] || KV_ACC_METRIC_META.delta_kld;
    const plottedRows = chartRows.filter(
      (r) =>
        typeof r.kv_effective_bpw === "number" &&
        Number.isFinite(r.kv_effective_bpw) &&
        typeof metricMeta.getVal(r) === "number" &&
        Number.isFinite(metricMeta.getVal(r))
    );

    if (!plottedRows.length) {
      return `<div class="chart-empty">${escapeHtml(I18N.kvqEmptyEngines)}</div>`;
    }

    const W = 800;
    const H = 580;
    const pad = { top: 44, right: 36, bottom: 58, left: 78 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const widths = plottedRows.map((r) => r.kv_effective_bpw);
    const { xMin, xMax, ticks: xTicks } = computeKvQuantXScale(widths);
    const xSpan = Math.max(1e-6, xMax - xMin);
    const xPos = (bpw) => pad.left + ((bpw - xMin) / xSpan) * plotW;

    const vals = plottedRows.map((r) => metricMeta.getVal(r));
    const { yMin, yMax, ticks: yTicks } = computeKvQuantYScale(metricMeta.id, vals);
    const ySpan = Math.max(1e-6, yMax - yMin);
    const yPos = (v) => pad.top + plotH * (1 - (v - yMin) / ySpan);
    const bgSurface = getCssVar("--bg-surface") || "#111621";

    const gridSvg = [];
    for (const v of yTicks) {
      const y = yPos(v);
      const isBottom = Math.abs(v - yMin) < 1e-9;
      gridSvg.push(
        `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" class="${isBottom ? "chart-axis" : "chart-grid"}" />`
      );
      gridSvg.push(
        `<text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="chart-tick-label">${escapeHtml(metricMeta.fmtTick(v))}</text>`
      );
    }

    for (const bpw of xTicks) {
      const x = xPos(bpw);
      gridSvg.push(
        `<line x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${pad.top + plotH}" class="kvq-regime-line" />`
      );
      gridSvg.push(
        `<line x1="${x.toFixed(1)}" y1="${pad.top + plotH}" x2="${x.toFixed(1)}" y2="${pad.top + plotH + 6}" class="chart-axis" />`
      );
      gridSvg.push(
        `<text x="${x.toFixed(1)}" y="${pad.top + plotH + 24}" text-anchor="middle" class="chart-tick-label kvq-x-tick">${bpw}</text>`
      );
    }

    // Zero baseline for delta_kld
    let zeroLineSvg = "";
    if (metricMeta.id === "delta_kld" && yMin <= 0 && yMax >= 0) {
      const zy = yPos(0);
      zeroLineSvg = `
        <line x1="${pad.left}" y1="${zy.toFixed(1)}" x2="${W - pad.right}" y2="${zy.toFixed(1)}" class="kvq-zero-line" />
        <text x="${W - pad.right - 4}" y="${(zy - 6).toFixed(1)}" text-anchor="end" class="kvq-zero-label">${escapeHtml(I18N.kvqZeroLabel)}</text>
      `;
    }

    const byEngine = new Map();
    for (const r of plottedRows) {
      if (!byEngine.has(r.engine_id)) byEngine.set(r.engine_id, []);
      byEngine.get(r.engine_id).push(r);
    }

    const engineDrawOrder = [
      ...KV_ACC_CHART_ENGINE_ORDER,
      ...Array.from(byEngine.keys()).filter((eid) => !KV_ACC_CHART_ENGINE_ORDER.includes(eid))
    ];

    const seriesLayers = [];
    const labelLayers = [];
    const hitLayers = [];
    const showFormatLabels = selectedEngineCount === 1;
    const markerR = showFormatLabels ? 6.6 : 5.8;

    for (const engId of engineDrawOrder) {
      const engRows = byEngine.get(engId);
      if (!engRows || !engRows.length) continue;
      const meta = ENGINE_META[engId] || ENGINE_META.shelf;
      const color = getCssVar(meta.colorVar) || "#38bdf8";
      const engLines = [];
      const engMarkers = [];

      // Bucket by effective bpw to handle alternative formats at identical bpw (e.g. q4_0 vs iq4_nl)
      const buckets = new Map();
      for (const r of engRows) {
        const key = r.kv_effective_bpw.toFixed(2);
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(r);
      }
      const sortedKeys = Array.from(buckets.keys()).sort((a, b) => Number(a) - Number(b));
      const mainPts = [];
      const altBranches = [];

      sortedKeys.forEach((key, bIdx) => {
        const group = [...buckets.get(key)].sort((a, b) => {
          const va = metricMeta.getVal(a);
          const vb = metricMeta.getVal(b);
          return metricMeta.lowerIsBetter ? va - vb : vb - va;
        });
        const primary = group[0];
        const pt = {
          row: primary,
          x: xPos(primary.kv_effective_bpw),
          y: yPos(metricMeta.getVal(primary))
        };
        mainPts.push(pt);
        for (let i = 1; i < group.length; i += 1) {
          const alt = group[i];
          altBranches.push({
            bIdx,
            row: alt,
            x: xPos(alt.kv_effective_bpw),
            y: yPos(metricMeta.getVal(alt))
          });
        }
      });

      if (mainPts.length >= 2) {
        const d = mainPts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
        const dashAttr = meta.dash ? ` stroke-dasharray="${meta.dash}"` : "";
        engLines.push(
          `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.6"${dashAttr} stroke-linecap="round" stroke-linejoin="round" opacity="0.9" />`
        );
      }

      for (const alt of altBranches) {
        const neighborIdx = alt.bIdx + 1 < mainPts.length ? alt.bIdx + 1 : alt.bIdx - 1;
        if (neighborIdx >= 0 && neighborIdx < mainPts.length) {
          const nb = mainPts[neighborIdx];
          engLines.push(
            `<line x1="${nb.x.toFixed(1)}" y1="${nb.y.toFixed(1)}" x2="${alt.x.toFixed(1)}" y2="${alt.y.toFixed(1)}" stroke="${color}" stroke-width="1.8" stroke-dasharray="4 3" opacity="0.72" />`
          );
        }
      }

      for (const r of engRows) {
        const px = Number(xPos(r.kv_effective_bpw).toFixed(1));
        const py = Number(yPos(metricMeta.getVal(r)).toFixed(1));
        engMarkers.push(renderMarkerSvg(meta.shape, px, py, markerR, color, true, bgSurface));
        if (showFormatLabels) {
          const anchor = px > pad.left + plotW * 0.72 ? "end" : "start";
          const dx = anchor === "end" ? -10 : 10;
          labelLayers.push(
            `<text x="${(px + dx).toFixed(1)}" y="${(py - 8).toFixed(1)}" text-anchor="${anchor}" class="kvq-point-label">${escapeHtml(kvFormatLabel(r.kv_format, r.engine_id))} (${formatNum(r.kv_effective_bpw, 2)})</text>`
          );
        }
        hitLayers.push(
          `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="15" class="kvq-hit-pt" data-kvq-card="${escapeHtml(card.id)}" data-kvq-row="${escapeHtml(r.id)}" data-kvq-engine="${escapeHtml(engId)}" data-kvq-x="${px.toFixed(1)}" data-kvq-y="${py.toFixed(1)}" />`
        );
      }

      seriesLayers.push(
        `<g class="kvq-series-group" data-kvq-series="${escapeHtml(engId)}">${engLines.join("")}${engMarkers.join("")}</g>`
      );
    }

    return `
      <svg class="kvq-chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img"
           data-x-min="${xMin.toFixed(2)}" data-x-max="${xMax.toFixed(2)}"
           data-y-min="${yMin.toFixed(4)}" data-y-max="${yMax.toFixed(4)}"
           data-engine-count="${byEngine.size}"
           aria-label="${escapeHtml(I18N.kvqChartAria(card.model, metricMeta.label))}">
        <text x="${pad.left}" y="22" class="chart-tick-label">${escapeHtml(metricMeta.axisLabel)}</text>
        <text x="${W - pad.right}" y="22" text-anchor="end" class="ax-pareto-hint">${escapeHtml(metricMeta.hint)}</text>
        ${gridSvg.join("")}
        ${zeroLineSvg}
        <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" class="chart-axis" />
        <text x="${(pad.left + plotW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" class="chart-x-label">${escapeHtml(I18N.kvqXAxis)}</text>
        ${seriesLayers.join("")}
        ${labelLayers.join("")}
        ${hitLayers.join("")}
      </svg>
    `;
  }

  function showKvQuantTooltip(cardId, primaryRowId, hitX, hitY, clientX, clientY) {
    const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
    const card = (baseSnap?.kv_quant_accuracy || []).find((c) => c.id === cardId);
    if (!card) return;

    const metricMeta = KV_ACC_METRIC_META[state.kvAccChartMetric] || KV_ACC_METRIC_META.delta_kld;
    const visibleRows = (card.rows || []).filter(
      (r) =>
        state.kvAccChartEngines.has(r.engine_id) &&
        typeof r.kv_effective_bpw === "number" &&
        typeof metricMeta.getVal(r) === "number"
    );
    const primaryRow = visibleRows.find((r) => r.id === primaryRowId);
    if (!primaryRow) return;

    // Group points using the same coordinates and radius as the rendered hit targets.
    const chart = dom.engineCompareSection.querySelector(`.kvq-hit-pt[data-kvq-card="${CSS.escape(cardId)}"]`)?.ownerSVGElement;
    if (!chart) return;
    const getPtCoord = (point, axis) => {
      const anim = point[axis];
      if (anim && anim.baseVal && typeof anim.baseVal.value === "number") {
        return anim.baseVal.value;
      }
      return Number(point.dataset[axis === "cx" ? "kvqX" : "kvqY"]);
    };
    const nearby = new Set(Array.from(chart.querySelectorAll(".kvq-hit-pt"))
      .filter((point) => Math.hypot(getPtCoord(point, "cx") - hitX, getPtCoord(point, "cy") - hitY) <= 15)
      .map((point) => point.dataset.kvqRow));
    const matched = visibleRows
      .filter((row) => nearby.has(row.id))
      .sort((a, b) => {
        if (a.id === primaryRowId) return -1;
        if (b.id === primaryRowId) return 1;
        const va = metricMeta.getVal(a);
        const vb = metricMeta.getVal(b);
        return metricMeta.lowerIsBetter ? va - vb : vb - va;
      });

    const blocks = matched
      .map((row) => {
        const kbStr =
          typeof row.kv_bytes_per_token === "number" && Number.isFinite(row.kv_bytes_per_token)
            ? `${formatNum(row.kv_bytes_per_token / 1000, 2)} KB/tok`
            : "—";
        const activeVal = metricMeta.fmtVal(metricMeta.getVal(row));
        return `
          <div class="tt-series-block">
            <div class="tt-series-main">
              <span class="tt-series-name">
                ${renderEngineSwatchHtml(row.engine_id)}
                <span>${escapeHtml(row.engine)} · <span class="mono">${escapeHtml(kvFormatLabel(row.kv_format, row.engine_id))}</span></span>
              </span>
              <span class="tt-series-val tabular">${escapeHtml(activeVal)}</span>
            </div>
            <div class="tt-series-secondary tabular">
              <span>${escapeHtml(I18N.kvqTtEffBpw(formatNum(row.kv_effective_bpw, 2), kbStr))}</span>
              <span>${escapeHtml(row.is_uncompressed ? I18N.kvqUncompressedTag : I18N.kvqQuantizedTag)}</span>
            </div>
            <div class="tt-series-secondary tabular">
              <span>ΔKLD ${escapeHtml(formatDeltaKld(row.delta_kld_vs_uncompressed))} · 8K KLD ${formatKld(row.kld_8k_code)}</span>
              <span>Top-1 ${formatNum(row.top1_8k_code_pct, 2)}%</span>
            </div>
          </div>
        `;
      })
      .join("");

    dom.tooltip.innerHTML = `
      <div class="tt-header">
        <span class="tt-title">${escapeHtml(I18N.kvqTtTitle(formatNum(primaryRow.kv_effective_bpw, 2), matched.length))}</span>
        <span class="tt-c-badge">${escapeHtml(metricMeta.label)}</span>
      </div>
      ${blocks}
    `;

    dom.tooltip.hidden = false;

    const ttRect = dom.tooltip.getBoundingClientRect();
    const margin = 14;
    let left = clientX + 16;
    let top = clientY - 24;
    if (left + ttRect.width > window.innerWidth - margin) {
      left = clientX - ttRect.width - 16;
    }
    if (left < margin) left = margin;
    if (top + ttRect.height > window.innerHeight - margin) {
      top = window.innerHeight - ttRect.height - margin;
    }
    if (top < margin) top = margin;
    dom.tooltip.style.left = `${Math.round(left)}px`;
    dom.tooltip.style.top = `${Math.round(top)}px`;
  }

  function renderKvQuantAccuracyCard(card, overlayIds) {
    const allRows = card.rows || [];
    const primaryCompareId = overlayIds[0] || null;
    const primaryCompareMeta = primaryCompareId ? getSnapshotMeta(primaryCompareId) : null;

    const availableEngines = [
      ...KV_ACC_CHART_ENGINE_ORDER.filter((eid) => allRows.some((r) => r.engine_id === eid)),
      ...Array.from(new Set(allRows.map((r) => r.engine_id))).filter((eid) => !KV_ACC_CHART_ENGINE_ORDER.includes(eid))
    ];
    const engineDisplayName = (eid) => {
      const sample = allRows.find((r) => r.engine_id === eid);
      return sample?.engine || ENGINE_META[eid]?.name || eid;
    };

    const selectedEngines = availableEngines.filter((eid) => state.kvAccChartEngines.has(eid));
    const defaultAvailable = KV_ACC_DEFAULT_CHART_ENGINES.filter((eid) => availableEngines.includes(eid));
    const isDefaultPreset =
      selectedEngines.length === defaultAvailable.length &&
      defaultAvailable.every((eid) => state.kvAccChartEngines.has(eid));
    const isAllPreset = availableEngines.length > 0 && selectedEngines.length === availableEngines.length;

    const chartRows = allRows.filter((r) => state.kvAccChartEngines.has(r.engine_id));
    const chartBpws = chartRows.map((r) => r.kv_effective_bpw).filter(Number.isFinite);
    const bpwRangeText = chartBpws.length
      ? `${formatNum(Math.min(...chartBpws), 2)}${I18N.rangeSep}${formatNum(Math.max(...chartBpws), 2)} bpw`
      : "—";

    const chartEngineChipsHtml = availableEngines
      .map((eid) => {
        const active = state.kvAccChartEngines.has(eid);
        const isLastSelected = active && selectedEngines.length === 1;
        const name = engineDisplayName(eid);
        const titleAttr = isLastSelected
          ? ` title="${escapeHtml(I18N.kvqChipLockedTitle)}"`
          : ` title="${escapeHtml(I18N.kvqChipToggleTitle(name, active))}"`;
        return `<button type="button" class="kvq-engine-chip ${active ? "active" : ""}${isLastSelected ? " is-locked" : ""}" data-kvq-engine="${escapeHtml(eid)}" aria-pressed="${active}"${titleAttr}>${renderEngineSwatchHtml(eid)}<span>${escapeHtml(name)}</span></button>`;
      })
      .join("");

    const chartMetricButtons = ["delta_kld", "kld_8k", "top1_pct"]
      .map((mId) => {
        const mm = KV_ACC_METRIC_META[mId];
        const active = state.kvAccChartMetric === mId;
        return `<button type="button" class="seg-btn ${active ? "active" : ""}" data-kvq-metric="${mId}" aria-pressed="${active}">${escapeHtml(mm.label)}</button>`;
      })
      .join("");

    const tableFilterTabs = [{ id: "all", name: "All" }]
      .concat(availableEngines.map((eid) => ({ id: eid, name: engineDisplayName(eid) })))
      .map((item) => {
        const active = state.kvAccEngineFilter === item.id;
        const swatch = item.id === "all" ? "" : renderEngineSwatchHtml(item.id);
        return `<button type="button" class="acc-chip ${active ? "active" : ""}" data-kvacc-filter="${escapeHtml(item.id)}" data-kvacc-card="${escapeHtml(card.id)}" aria-pressed="${active}">${swatch}<span>${escapeHtml(item.name)}</span></button>`;
      })
      .join("");

    let filtered = allRows.filter((r) => state.kvAccEngineFilter === "all" || r.engine_id === state.kvAccEngineFilter);
    if (state.kvAccSort === "kld") {
      filtered = [...filtered].sort((a, b) => (a.kld_8k_code ?? Infinity) - (b.kld_8k_code ?? Infinity));
    }

    const minKld8k = Math.min(...filtered.map((r) => r.kld_8k_code).filter(Number.isFinite));

    let lastEngineId = null;
    const tbodyHtml = filtered
      .map((row) => {
        const prevRow = primaryCompareId
          ? findMatchingAccuracyRow(primaryCompareId, "kv_quant_accuracy", card.id, row.id)
          : null;
        const k8Diff = prevRow ? computeKldDiffBadge(row.kld_8k_code, prevRow.kld_8k_code) : null;
        const c6Diff = prevRow ? computeKldDiffBadge(row.core6_kld, prevRow.core6_kld) : null;

        let dividerHtml = "";
        if (state.kvAccSort === "engine" && state.kvAccEngineFilter === "all" && row.engine_id !== lastEngineId) {
          lastEngineId = row.engine_id;
          dividerHtml = `
            <tr class="kv-ctx-divider">
              <td colspan="7">
                <span class="kv-tier-name-cell">${renderEngineSwatchHtml(row.engine_id)}<span>${escapeHtml(row.engine)}</span></span>
              </td>
            </tr>
          `;
        }

        const isBest = Number.isFinite(row.kld_8k_code) && Math.abs(row.kld_8k_code - minKld8k) < 0.00005;
        const bpwText =
          typeof row.kv_effective_bpw === "number" && Number.isFinite(row.kv_effective_bpw)
            ? `${formatNum(row.kv_effective_bpw, 2)}`
            : "—";
        const kbSubText =
          typeof row.kv_bytes_per_token === "number" && Number.isFinite(row.kv_bytes_per_token)
            ? `${formatNum(row.kv_bytes_per_token / 1000, 2)} KB/tok`
            : "";

        return `${dividerHtml}
          <tr>
            <td>
              <span class="kv-tier-name-cell">
                ${renderEngineSwatchHtml(row.engine_id)}
                <span>${escapeHtml(row.engine)}</span>
              </span>
            </td>
            <td class="mono" style="text-align:left;">
              <span>${escapeHtml(kvFormatLabel(row.kv_format, row.engine_id))}</span>
              ${row.is_uncompressed ? `<span class="base-tag">${escapeHtml(I18N.kvqUncompressedTag)}</span>` : ""}
            </td>
            <td class="tabular">
              <span class="cell-main">${bpwText}</span>
              ${kbSubText ? `<span class="eng-cell-sub">${escapeHtml(kbSubText)}</span>` : ""}
            </td>
            <td class="tabular" title="${prevRow && primaryCompareMeta ? `vs ${escapeHtml(primaryCompareMeta.short_label)}: ${formatKld(prevRow.kld_8k_code)}` : ""}">
              <span class="${isBest ? "kld-best" : "cell-main"}">${formatKld(row.kld_8k_code)}</span>
              ${k8Diff ? `<span class="delta-inline ${k8Diff.cls}">${k8Diff.text}</span>` : ""}
            </td>
            <td class="tabular">${formatNum(row.top1_8k_code_pct, 1)}%</td>
            <td class="tabular">
              <span class="mono ${kldDeltaClass(row.delta_kld_vs_uncompressed)}">${formatDeltaKld(row.delta_kld_vs_uncompressed)}</span>
            </td>
            <td class="tabular" title="${prevRow && primaryCompareMeta ? `vs ${escapeHtml(primaryCompareMeta.short_label)}: ${formatKld(prevRow.core6_kld)}` : ""}">
              <span>${formatKld(row.core6_kld)}</span>
              ${c6Diff ? `<span class="delta-inline ${c6Diff.cls}">${c6Diff.text}</span>` : ""}
            </td>
          </tr>
        `;
      })
      .join("");

    const isTableOpen = state.expandedKvAccTables.has(card.id);
    const tableCountLabel =
      filtered.length === allRows.length
        ? I18N.rowCountAll(allRows.length)
        : I18N.rowCountFiltered(filtered.length, allRows.length);

    return `
      <article class="profile-card kv-acc-card" data-kvacc-card-id="${escapeHtml(card.id)}">
        <div class="card-header">
          <div class="card-header-main">
            <div class="badge-row">
              <span class="gpu-badge gpu-1">${escapeHtml(card.gpu_label)}</span>
              <span class="meta-pill">${escapeHtml(I18N.accOnlyBadge)}</span>
              <span class="meta-pill">${escapeHtml(I18N.compareRefBadge(card.reference_logits))}</span>
            </div>
            <div class="model-line">
              <h2 class="model-name">${escapeHtml(I18N.kvqCardTitle(card.model))}</h2>
              <span class="quant-meta">${escapeHtml(card.eval_suite)}</span>
            </div>
          </div>
        </div>

        <div class="kvq-chart-section">
          <div class="kvq-chart-head">
            <div class="kvq-chart-title-group">
              <span class="kvq-chart-title">${escapeHtml(I18N.kvqChartTitle)}</span>
              <span class="kvq-chart-sub">${escapeHtml(I18N.kvqChartSub)}</span>
            </div>
            <div class="segmented-control kvq-metric-segmented" role="group" aria-label="${escapeHtml(I18N.kvqMetricAria)}">
              ${chartMetricButtons}
            </div>
          </div>

          <div class="kvq-engine-controls">
            <div class="kvq-engine-bar">
              <span class="kvq-engine-label">${escapeHtml(I18N.kvqEngineLabel)}</span>
              <div class="kvq-engine-presets" role="group" aria-label="${escapeHtml(I18N.kvqPresetAria)}">
                <button type="button" class="kvq-preset-btn ${isDefaultPreset ? "active" : ""}" data-kvq-engine-preset="default" aria-pressed="${isDefaultPreset}">${escapeHtml(I18N.kvqPresetDefault)}</button>
                <button type="button" class="kvq-preset-btn ${isAllPreset ? "active" : ""}" data-kvq-engine-preset="all" aria-pressed="${isAllPreset}">${escapeHtml(I18N.kvqPresetAll)}</button>
              </div>
              <span class="kvq-engine-status tabular">${escapeHtml(I18N.kvqEngineStatus(selectedEngines.length, availableEngines.length, bpwRangeText))}</span>
            </div>
            <div class="kvq-engine-chips" role="group" aria-label="${escapeHtml(I18N.kvqEngineChipsAria)}">
              ${chartEngineChipsHtml}
            </div>
          </div>

          <div class="kvq-chart-wrap">
            ${buildKvQuantChartSvg(card, chartRows, selectedEngines.length)}
          </div>
        </div>

        <div class="kv-table-section kv-table-collapsible">
          <details class="table-details" data-kvacc-table-details="${escapeHtml(card.id)}"${isTableOpen ? " open" : ""}>
            <summary class="table-details-summary">
              <span class="table-details-summary-main">
                <span class="table-details-caret" aria-hidden="true">▸</span>
                <span class="table-details-label-closed">${escapeHtml(I18N.detailTableClosed(tableCountLabel))}</span>
                <span class="table-details-label-open">${escapeHtml(I18N.detailTableOpen(tableCountLabel))}</span>
              </span>
              <span class="table-details-meta">${escapeHtml(I18N.kvqTableMeta(availableEngines.length))}${primaryCompareMeta ? ` · ${escapeHtml(I18N.diffVs(primaryCompareMeta.short_label))}` : ""}</span>
            </summary>
            <div class="table-details-body">
              <div class="acc-toolbar acc-toolbar-inside">
                <div class="acc-filter-chips" role="group" aria-label="${escapeHtml(I18N.kvqFilterAria)}">
                  ${tableFilterTabs}
                </div>
                <div class="acc-toolbar-right">
                  <div class="segmented-control" role="group" aria-label="${escapeHtml(I18N.kvqSortAria)}">
                    <button type="button" class="seg-btn ${state.kvAccSort === "engine" ? "active" : ""}" data-kvacc-sort="engine" data-kvacc-card="${escapeHtml(card.id)}" aria-pressed="${state.kvAccSort === "engine"}">${escapeHtml(I18N.sortByEngine)}</button>
                    <button type="button" class="seg-btn ${state.kvAccSort === "kld" ? "active" : ""}" data-kvacc-sort="kld" data-kvacc-card="${escapeHtml(card.id)}" aria-pressed="${state.kvAccSort === "kld"}">${escapeHtml(I18N.sortByKld)}</button>
                  </div>
                  <span class="section-micro-note">${escapeHtml(I18N.showingConfigs(filtered.length, allRows.length))}</span>
                </div>
              </div>
              <div class="kv-table-scroll">
                <table class="kv-tier-table eng-table">
                  <thead>
                    <tr>
                      <th>${escapeHtml(I18N.thEngine)}</th>
                      <th style="text-align:left;">${escapeHtml(I18N.thKvFormat)}</th>
                      <th title="${escapeHtml(I18N.thEffBpwTitle)}">${escapeHtml(I18N.thEffBpw)}</th>
                      <th>${escapeHtml(I18N.th8kKld)}</th>
                      <th>${escapeHtml(I18N.th8kTop1)}</th>
                      <th>${escapeHtml(I18N.thDeltaKldUncomp)}</th>
                      <th>${escapeHtml(I18N.thCore6Kld)}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${tbodyHtml}
                  </tbody>
                </table>
              </div>
            </div>
          </details>
        </div>
      </article>
    `;
  }

  function renderPleQuantAccuracyCard(card, overlayIds) {
    const allRows = card.rows || [];
    const primaryCompareId = overlayIds[0] || null;
    const primaryCompareMeta = primaryCompareId ? getSnapshotMeta(primaryCompareId) : null;

    const engineOrder = ["shelf", "radiance", "yasakani", "llama_cpp", "strata", "strata_gsq_rco", "hipfire", "tensorfold", "rad"];
    const availableEngines = [
      ...engineOrder.filter((eid) => allRows.some((r) => r.engine_id === eid)),
      ...Array.from(new Set(allRows.map((r) => r.engine_id))).filter((eid) => !engineOrder.includes(eid))
    ];
    const engineDisplayName = (eid) => {
      const sample = allRows.find((r) => r.engine_id === eid);
      return sample?.engine || ENGINE_META[eid]?.name || eid;
    };

    const filterTabs = [{ id: "all", name: "All" }]
      .concat(availableEngines.map((eid) => ({ id: eid, name: engineDisplayName(eid) })))
      .map((item) => {
        const active = state.pleAccEngineFilter === item.id;
        const swatch = item.id === "all" ? "" : renderEngineSwatchHtml(item.id);
        return `<button type="button" class="acc-chip ${active ? "active" : ""}" data-pleacc-filter="${escapeHtml(item.id)}" data-pleacc-card="${escapeHtml(card.id)}" aria-pressed="${active}">${swatch}<span>${escapeHtml(item.name)}</span></button>`;
      })
      .join("");

    let filtered = allRows.filter((r) => state.pleAccEngineFilter === "all" || r.engine_id === state.pleAccEngineFilter);
    if (state.pleAccSort === "kld") {
      filtered = [...filtered].sort((a, b) => (a.kld ?? Infinity) - (b.kld ?? Infinity));
    } else if (state.pleAccSort === "size") {
      filtered = [...filtered].sort((a, b) => a.table_gib - b.table_gib || (a.kld ?? Infinity) - (b.kld ?? Infinity));
    }

    const minKld = Math.min(...filtered.map((r) => r.kld).filter(Number.isFinite));
    const maxGib = Math.max(6.4, ...allRows.map((r) => r.table_gib || 0));

    let lastEngineId = null;
    const tbodyHtml = filtered
      .map((row) => {
        const prevRow = primaryCompareId
          ? findMatchingAccuracyRow(primaryCompareId, "ple_quant_accuracy", card.id, row.id)
          : null;
        const kldDiff = prevRow ? computeKldDiffBadge(row.kld, prevRow.kld) : null;
        const meta = ENGINE_META[row.engine_id] || ENGINE_META.shelf;

        let dividerHtml = "";
        if (state.pleAccSort === "engine" && state.pleAccEngineFilter === "all" && row.engine_id !== lastEngineId) {
          lastEngineId = row.engine_id;
          dividerHtml = `
            <tr class="kv-ctx-divider">
              <td colspan="6">
                <span class="kv-tier-name-cell">${renderEngineSwatchHtml(row.engine_id)}<span>${escapeHtml(row.engine)}</span></span>
              </td>
            </tr>
          `;
        }

        const isBest = Number.isFinite(row.kld) && Math.abs(row.kld - minKld) < 0.00005;
        const capPct = Math.min(100, Math.round((row.table_gib / maxGib) * 100));

        return `${dividerHtml}
          <tr>
            <td>
              <span class="kv-tier-name-cell">
                ${renderEngineSwatchHtml(row.engine_id)}
                <span>${escapeHtml(row.engine)}</span>
              </span>
            </td>
            <td class="mono" style="text-align:left;">
              <span>${escapeHtml(row.ple_format)}</span>
              ${row.is_baseline ? `<span class="base-tag">${escapeHtml(I18N.pleBaselineTag)}</span>` : ""}
            </td>
            <td class="tabular">
              <span class="cap-cell">
                <span class="cap-bar-track" aria-hidden="true">
                  <span class="cap-bar-fill" style="width:${capPct}%; background: var(${meta.colorVar}); opacity: 0.85;"></span>
                </span>
                <span class="cell-main">${formatNum(row.table_gib, 2)}</span>
              </span>
            </td>
            <td class="tabular" title="${prevRow && primaryCompareMeta ? `vs ${escapeHtml(primaryCompareMeta.short_label)}: ${formatKld(prevRow.kld)}` : ""}">
              <span class="${isBest ? "kld-best" : "cell-main"}">${formatKld(row.kld)}</span>
              ${kldDiff ? `<span class="delta-inline ${kldDiff.cls}">${kldDiff.text}</span>` : ""}
            </td>
            <td class="tabular">${formatNum(row.top1_pct, 1)}%</td>
            <td class="tabular">
              <span class="mono ${kldDeltaClass(row.delta_kld_vs_baseline)}">${formatDeltaKld(row.delta_kld_vs_baseline)}</span>
            </td>
          </tr>
        `;
      })
      .join("");

    const isTableOpen = state.expandedPleAccTables.has(card.id);
    const pleCountLabel =
      filtered.length === allRows.length
        ? I18N.rowCountAll(allRows.length)
        : I18N.rowCountFiltered(filtered.length, allRows.length);

    return `
      <article class="profile-card ple-acc-card" data-pleacc-card-id="${escapeHtml(card.id)}">
        <div class="card-header">
          <div class="card-header-main">
            <div class="badge-row">
              <span class="gpu-badge gpu-1">${escapeHtml(card.gpu_label)}</span>
              <span class="meta-pill">${escapeHtml(I18N.accOnlyBadge)}</span>
              <span class="meta-pill">${escapeHtml(I18N.compareRefBadge(card.reference_logits))}</span>
            </div>
            <div class="model-line">
              <h2 class="model-name">${escapeHtml(I18N.pleCardTitle(card.model))}</h2>
              <span class="quant-meta">${escapeHtml(card.eval_suite)}</span>
            </div>
          </div>
        </div>

        <div class="kv-table-section kv-table-collapsible">
          <details class="table-details" data-pleacc-table-details="${escapeHtml(card.id)}"${isTableOpen ? " open" : ""}>
            <summary class="table-details-summary">
              <span class="table-details-summary-main">
                <span class="table-details-caret" aria-hidden="true">▸</span>
                <span class="table-details-label-closed">${escapeHtml(I18N.detailTableClosed(pleCountLabel))}</span>
                <span class="table-details-label-open">${escapeHtml(I18N.detailTableOpen(pleCountLabel))}</span>
              </span>
              <span class="table-details-meta">${escapeHtml(I18N.pleTableMeta(availableEngines.length))}${primaryCompareMeta ? ` · ${escapeHtml(I18N.diffVs(primaryCompareMeta.short_label))}` : ""}</span>
            </summary>
            <div class="table-details-body">
              <div class="acc-toolbar acc-toolbar-inside">
                <div class="acc-filter-chips" role="group" aria-label="${escapeHtml(I18N.pleFilterAria)}">
                  ${filterTabs}
                </div>
                <div class="acc-toolbar-right">
                  <div class="segmented-control" role="group" aria-label="${escapeHtml(I18N.pleSortAria)}">
                    <button type="button" class="seg-btn ${state.pleAccSort === "engine" ? "active" : ""}" data-pleacc-sort="engine" data-pleacc-card="${escapeHtml(card.id)}" aria-pressed="${state.pleAccSort === "engine"}">${escapeHtml(I18N.sortByEngine)}</button>
                    <button type="button" class="seg-btn ${state.pleAccSort === "kld" ? "active" : ""}" data-pleacc-sort="kld" data-pleacc-card="${escapeHtml(card.id)}" aria-pressed="${state.pleAccSort === "kld"}">${escapeHtml(I18N.sortByKld)}</button>
                    <button type="button" class="seg-btn ${state.pleAccSort === "size" ? "active" : ""}" data-pleacc-sort="size" data-pleacc-card="${escapeHtml(card.id)}" aria-pressed="${state.pleAccSort === "size"}">${escapeHtml(I18N.sortBySize)}</button>
                  </div>
                  <span class="section-micro-note">${escapeHtml(I18N.showingFormats(filtered.length, allRows.length))}</span>
                </div>
              </div>
              <div class="kv-table-scroll">
                <table class="kv-tier-table eng-table">
                  <thead>
                    <tr>
                      <th>${escapeHtml(I18N.thEngine)}</th>
                      <th style="text-align:left;">${escapeHtml(I18N.thPleFormat)}</th>
                      <th>${escapeHtml(I18N.thTableSize)}</th>
                      <th>KLD</th>
                      <th>${escapeHtml(I18N.thTop1Pct)}</th>
                      <th>${escapeHtml(I18N.thDeltaKldBasePle)}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${tbodyHtml}
                  </tbody>
                </table>
              </div>
            </div>
          </details>
        </div>
      </article>
    `;
  }

  function syncEngineCompareDetailsState() {
    if (!dom.engineCompareSection) return;
    dom.engineCompareSection.querySelectorAll("details[data-eng-summary-details]").forEach((el) => {
      const id = el.dataset.engSummaryDetails;
      if (el.open) state.expandedEngineSummaryTables.add(id);
      else state.expandedEngineSummaryTables.delete(id);
    });
    dom.engineCompareSection.querySelectorAll("details[data-eng-details]").forEach((el) => {
      const id = el.dataset.engDetails;
      if (el.open) state.expandedEngineCmdCards.add(id);
      else state.expandedEngineCmdCards.delete(id);
    });
    dom.engineCompareSection.querySelectorAll("details[data-kvacc-table-details]").forEach((el) => {
      const id = el.dataset.kvaccTableDetails;
      if (el.open) state.expandedKvAccTables.add(id);
      else state.expandedKvAccTables.delete(id);
    });
    dom.engineCompareSection.querySelectorAll("details[data-pleacc-table-details]").forEach((el) => {
      const id = el.dataset.pleaccTableDetails;
      if (el.open) state.expandedPleAccTables.add(id);
      else state.expandedPleAccTables.delete(id);
    });
  }

  function getArTop3Entries(arCard) {
    if (!Array.isArray(arCard?.entries)) return [];
    return arCard.entries.filter((entry) => typeof entry?.id === "string" && entry.id && entry.public !== false);
  }

  function isPositiveRate(value) {
    return Number.isFinite(value) && value > 0;
  }

  function buildArTop3ChartSvg(arCard) {
    const entries = getArTop3Entries(arCard);
    if (!entries.length) return "";

    const W = 760;
    const H = 268;
    const pad = { top: 34, right: 24, bottom: 48, left: 60 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const vals = [];
    for (const e of entries) {
      if (Number.isFinite(e.spec_c1_tok_s)) vals.push(e.spec_c1_tok_s);
      if (Number.isFinite(e.ar_c1_tok_s)) vals.push(e.ar_c1_tok_s);
    }
    const maxRaw = Math.max(...vals, 10);
    const yTicks = computeNiceTicks(maxRaw, 4);
    const yMax = yTicks[yTicks.length - 1] || maxRaw * 1.15;
    const yScale = (v) => pad.top + plotH - (Math.max(0, v) / yMax) * plotH;

    const gridLines = yTicks
      .map((t) => {
        const y = yScale(t);
        return `
          <line class="grid-line" x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" />
          <text class="axis-tick tabular" x="${pad.left - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end">${formatInt(t)}</text>
        `;
      })
      .join("");

    const groupW = plotW / entries.length;
    const barW = Math.min(54, Math.max(26, groupW * 0.24));
    const barGap = Math.min(14, Math.max(6, groupW * 0.06));
    const baseY = pad.top + plotH;

    const groupsHtml = entries
      .map((entry, idx) => {
        const cx = pad.left + groupW * (idx + 0.5);
        const arX = cx - barGap / 2 - barW;
        const specX = cx + barGap / 2;
        const meta = engineMetaFor(entry.id);
        const specColor = getCssVar(meta.colorVar) || "#38bdf8";

        const hasAr = isPositiveRate(entry.ar_c1_tok_s);
        const hasSpec = isPositiveRate(entry.spec_c1_tok_s);
        const arY = hasAr ? yScale(entry.ar_c1_tok_s) : baseY;
        const specY = hasSpec ? yScale(entry.spec_c1_tok_s) : baseY;
        const arH = Math.max(0, baseY - arY);
        const specH = Math.max(0, baseY - specY);

        const arBar = hasAr
          ? `
            <rect class="ar-top3-bar-ar" x="${arX.toFixed(1)}" y="${arY.toFixed(1)}" width="${barW.toFixed(1)}" height="${arH.toFixed(1)}" rx="4" />
            <text class="bar-val-label tabular" x="${(arX + barW / 2).toFixed(1)}" y="${Math.max(pad.top - 4, arY - 6).toFixed(1)}" text-anchor="middle">${formatNum(entry.ar_c1_tok_s, 1)}</text>
          `
          : `
            <text class="axis-tick" x="${(arX + barW / 2).toFixed(1)}" y="${(baseY - 8).toFixed(1)}" text-anchor="middle">—</text>
          `;

        const specBar = hasSpec
          ? `
            <rect class="ar-top3-bar-spec" x="${specX.toFixed(1)}" y="${specY.toFixed(1)}" width="${barW.toFixed(1)}" height="${specH.toFixed(1)}" rx="4" fill="${escapeHtml(specColor)}" />
            <text class="bar-val-label tabular" x="${(specX + barW / 2).toFixed(1)}" y="${Math.max(pad.top - 4, specY - 6).toFixed(1)}" text-anchor="middle">${formatNum(entry.spec_c1_tok_s, 1)}</text>
          `
          : "";

        const topY = Math.min(hasAr ? arY : baseY, hasSpec ? specY : baseY);
        const badgeY = Math.max(15, topY - 22);
        const speedupLabel = hasAr && hasSpec && isPositiveRate(entry.spec_speedup)
          ? `${formatNum(entry.spec_speedup, 2)}×`
          : hasAr
          ? ""
          : "N/A";
        const badgeHtml = speedupLabel
          ? `<text class="bar-val-label tabular" x="${cx.toFixed(1)}" y="${badgeY.toFixed(1)}" text-anchor="middle" fill="${escapeHtml(specColor)}" font-weight="700">${escapeHtml(speedupLabel)}</text>`
          : "";

        const nameLabel = `#${entry.rank || idx + 1} ${entry.name || entry.engine || entry.id}`;
        const modeLabel = entry.speculative_mode || "";

        return `
          <g class="ar-top3-group">
            ${arBar}
            ${specBar}
            ${badgeHtml}
            <text class="axis-tick" x="${cx.toFixed(1)}" y="${(baseY + 18).toFixed(1)}" text-anchor="middle" font-weight="600">${escapeHtml(nameLabel)}</text>
            <text class="axis-tick" x="${cx.toFixed(1)}" y="${(baseY + 34).toFixed(1)}" text-anchor="middle" opacity="0.75">${escapeHtml(modeLabel)}</text>
            <rect class="ar-top3-hit" data-ar-top3-id="${escapeHtml(entry.id)}" x="${(pad.left + groupW * idx).toFixed(1)}" y="${pad.top}" width="${groupW.toFixed(1)}" height="${plotH + 38}" rx="6" />
          </g>
        `;
      })
      .join("");

    return `
      <svg class="ar-top3-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(I18N.arTop3ChartAria(arCard.model || "Qwen4-35B-A3B"))}">
        ${gridLines}
        <line class="axis-line" x1="${pad.left}" y1="${baseY}" x2="${W - pad.right}" y2="${baseY}" />
        <text class="axis-label" x="16" y="${(pad.top + plotH / 2).toFixed(1)}" transform="rotate(-90 16 ${(pad.top + plotH / 2).toFixed(1)})" text-anchor="middle">${escapeHtml(I18N.arTop3YAxis)}</text>
        ${groupsHtml}
      </svg>
    `;
  }

  function renderArTop3Card(baseSnap, filterItem) {
    const arCard = baseSnap?.ar_top3_c1;
    if (!arCard || typeof arCard !== "object") return "";
    if (!filterItem(arCard)) return "";
    const entries = getArTop3Entries(arCard);
    if (!entries.length) return "";

    const gpuCls = `gpu-${arCard.gpu_count || 1}`;
    const protoLabel = arCard.protocol || "pp2048->tg1024";
    const rowsHtml = entries
      .map((entry, idx) => {
        const hasAr = isPositiveRate(entry.ar_c1_tok_s);
        const hasSpec = isPositiveRate(entry.spec_c1_tok_s);
        const speedupHtml = hasAr && hasSpec && isPositiveRate(entry.spec_speedup)
          ? `<span class="ar-top3-speedup-pill tabular">${formatNum(entry.spec_speedup, 2)}×</span>`
          : `<span class="ar-top3-skip-note">${escapeHtml(I18N.arTop3Skipped)}</span>`;
        const prefillStr = isPositiveRate(entry.ar_prefill_tok_s)
          ? `${formatInt(entry.ar_prefill_tok_s)}`
          : isPositiveRate(entry.prefill_tok_s)
          ? `${formatInt(entry.prefill_tok_s)}`
          : "—";
        return `
          <tr>
            <td class="tabular">#${entry.rank || idx + 1}</td>
            <td>
              <span class="kv-tier-name-cell">
                ${renderEngineSwatchHtml(entry.id)}
                <span>${escapeHtml(entry.name || entry.engine || entry.id)}</span>
              </span>
            </td>
            <td class="mono">${escapeHtml(entry.speculative_mode || "—")}</td>
            <td class="tabular">${hasAr ? formatNum(entry.ar_c1_tok_s, 1) : "—"}</td>
            <td class="tabular">${hasSpec ? formatNum(entry.spec_c1_tok_s, 1) : "—"}</td>
            <td class="tabular">${speedupHtml}</td>
            <td class="tabular">${escapeHtml(prefillStr)}</td>
          </tr>
        `;
      })
      .join("");

    return `
      <article class="profile-card ar-top3-card" data-ar-top3-card-id="${escapeHtml(arCard.id || "ar-top3-c1")}">
        <div class="card-header">
          <div class="card-header-main">
            <div class="badge-row">
              <span class="gpu-badge ${escapeHtml(gpuCls)}">${escapeHtml(arCard.gpu_label || "1× R9700")}</span>
              <span class="meta-pill bench-pill">${escapeHtml(I18N.arTop3Pill)}</span>
              <span class="meta-pill mono">${escapeHtml(protoLabel)}</span>
            </div>
            <div class="model-line">
              <h3 class="model-name">${escapeHtml(I18N.arTop3Title)}</h3>
              <span class="quant-meta">${escapeHtml(I18N.arTop3Sub(protoLabel))}</span>
            </div>
          </div>
        </div>
        <div class="ar-top3-legend">
          <span class="ar-top3-legend-item">
            <span class="ar-top3-swatch ar-top3-swatch-ar" aria-hidden="true"></span>
            <span>${escapeHtml(I18N.arTop3LegendAr)}</span>
          </span>
          <span class="ar-top3-legend-item">
            <span class="ar-top3-swatch ar-top3-swatch-spec" aria-hidden="true"></span>
            <span>${escapeHtml(I18N.arTop3LegendSpec)}</span>
          </span>
        </div>
        <div class="ar-top3-chart-wrap">
          ${buildArTop3ChartSvg(arCard)}
        </div>
        <div class="kv-table-scroll">
          <table class="kv-tier-table">
            <thead>
              <tr>
                <th>${escapeHtml(I18N.arTop3ThRank)}</th>
                <th>${escapeHtml(I18N.arTop3ThEngine)}</th>
                <th>${escapeHtml(I18N.arTop3ThSpecMode)}</th>
                <th>${escapeHtml(I18N.arTop3ThAr)}</th>
                <th>${escapeHtml(I18N.arTop3ThSpec)}</th>
                <th>${escapeHtml(I18N.arTop3ThSpeedup)}</th>
                <th>${escapeHtml(I18N.arTop3ThPrefill)}</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      </article>
    `;
  }

  function showArTop3Tooltip(entryId, clientX, clientY) {
    const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
    const arCard = baseSnap?.ar_top3_c1;
    const entry = getArTop3Entries(arCard).find((e) => e.id === entryId);
    if (!arCard || !entry) return;

    const meta = engineMetaFor(entry.id);
    const hasAr = isPositiveRate(entry.ar_c1_tok_s);
    const hasSpec = isPositiveRate(entry.spec_c1_tok_s);
    const gainText =
      hasAr && hasSpec
        ? ` (${entry.spec_c1_tok_s >= entry.ar_c1_tok_s ? "+" : ""}${formatNum(entry.spec_c1_tok_s - entry.ar_c1_tok_s, 1)} tok/s)`
        : "";
    const prefillSpec = isPositiveRate(entry.prefill_tok_s) ? `${formatInt(entry.prefill_tok_s)}` : "—";
    const prefillAr = isPositiveRate(entry.ar_prefill_tok_s) ? `${formatInt(entry.ar_prefill_tok_s)}` : "—";

    dom.tooltip.innerHTML = `
      <div class="tt-header">
        <span class="tt-title">#${entry.rank || ""} ${escapeHtml(entry.name || entry.engine || entry.id)}</span>
        <span class="tt-c-badge">${escapeHtml(entry.speculative_mode || "c=1")}</span>
      </div>
      <div class="tt-series-block">
        <div class="tt-series-main">
          <span class="tt-series-name">
            <span class="kv-tier-dot" style="background: var(${meta.colorVar});"></span>
            <span>${escapeHtml(I18N.arTop3TtSpec)}</span>
          </span>
          <span class="tt-series-val tabular">${hasSpec ? `${formatNum(entry.spec_c1_tok_s, 1)} tok/s` : "—"}</span>
        </div>
        <div class="tt-series-secondary tabular">
          <span>${escapeHtml(I18N.arTop3TtAr)}</span>
          <span>${hasAr ? `${formatNum(entry.ar_c1_tok_s, 1)} tok/s` : escapeHtml(I18N.arTop3Skipped)}</span>
        </div>
        ${hasAr && hasSpec && isPositiveRate(entry.spec_speedup) ? `
          <div class="tt-series-secondary tabular">
            <span>${escapeHtml(I18N.arTop3TtSpeedup)}</span>
            <span>${formatNum(entry.spec_speedup, 2)}×${escapeHtml(gainText)}</span>
          </div>
        ` : ""}
        <div class="tt-series-secondary tabular">
          <span>${escapeHtml(I18N.arTop3TtPrefill)}</span>
          <span>${escapeHtml(prefillSpec)} / ${escapeHtml(prefillAr)} tok/s</span>
        </div>
        ${entry.skip_reason ? `
          <div class="tt-series-secondary">
            <span>${escapeHtml(I18N.arTop3TtSkipReason)} ${escapeHtml(entry.skip_reason)}</span>
          </div>
        ` : ""}
      </div>
    `;

    dom.tooltip.hidden = false;
    const ttRect = dom.tooltip.getBoundingClientRect();
    const margin = 14;
    let left = clientX + 16;
    let top = clientY - 24;
    if (left + ttRect.width + margin > window.innerWidth) {
      left = clientX - ttRect.width - 16;
    }
    if (top + ttRect.height + margin > window.innerHeight) {
      top = window.innerHeight - ttRect.height - margin;
    }
    if (top < margin) top = margin;
    if (left < margin) left = margin;
    dom.tooltip.style.left = `${left}px`;
    dom.tooltip.style.top = `${top}px`;
  }

  function resolveEngineCompareSamplingMode(card) {
    const raw = typeof card?.sampling_mode === "string" ? card.sampling_mode.trim().toLowerCase() : "";
    if (raw === "hf_recommended") return "hf_recommended";
    if (raw === "mixed") return "mixed";
    return "greedy";
  }

  function renderSamplingProtocolStatus(baseSnap) {
    if (!dom.samplingProtocolStatus) return;
    const ecCard = Array.isArray(baseSnap?.engine_compare) ? baseSnap.engine_compare[0] : null;
    const mode = resolveEngineCompareSamplingMode(ecCard);
    const snapDate = baseSnap?.date || baseSnap?.snapshot_id || "—";
    dom.samplingProtocolStatus.dataset.samplingMode = mode;
    if (mode === "hf_recommended") {
      dom.samplingProtocolStatus.textContent = I18N.samplingStatusHf(snapDate);
    } else if (mode === "mixed") {
      dom.samplingProtocolStatus.textContent = I18N.samplingStatusMixed(snapDate);
    } else {
      dom.samplingProtocolStatus.textContent = I18N.samplingStatusGreedy(snapDate);
    }
  }

  function renderEngineCompareSection(baseSnap, overlayIds) {
    syncEngineCompareDetailsState();
    const filterItem = (item) => {
      if (state.publicPreview && item.public === false) return false;
      if (state.gpuFilter === "all") return true;
      return String(item.gpu_count) === state.gpuFilter;
    };

    const engCards = (baseSnap?.engine_compare || []).filter(filterItem);
    const arTop3Html = renderArTop3Card(baseSnap, filterItem);
    const kvAccCards = (baseSnap?.kv_quant_accuracy || []).filter(filterItem);
    const pleAccCards = (baseSnap?.ple_quant_accuracy || []).filter(filterItem);

    if (!engCards.length && !arTop3Html && !kvAccCards.length && !pleAccCards.length) {
      dom.engineCompareSection.hidden = true;
      dom.engineCompareSection.innerHTML = "";
      return;
    }

    const metricMeta = getMetricMeta();
    dom.engineCompareSection.hidden = false;
    dom.engineCompareSection.innerHTML = `
      <div class="kv-section-head section-head-with-toggle">
        <div class="section-head-text">
          <h2 class="kv-section-title">${I18N.engSectionTitle}</h2>
          <span class="kv-section-sub">${escapeHtml(I18N.engSectionSub)}</span>
        </div>
        <div class="section-metric-control">
          ${renderMetricToggleHtml(I18N.engMetricAria)}
          <span class="section-metric-formula">${escapeHtml(metricMeta.formulaNote)}</span>
        </div>
      </div>
      ${engCards.map((c) => renderEngineCompareCard(c, overlayIds)).join("")}
      ${arTop3Html}
      ${kvAccCards.map((c) => renderKvQuantAccuracyCard(c, overlayIds)).join("")}
      ${pleAccCards.map((c) => renderPleQuantAccuracyCard(c, overlayIds)).join("")}
    `;
  }

  function showEngineCompareTooltip(cardId, cVal, clientX, clientY) {
    const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
    const card = (baseSnap?.engine_compare || []).find((c) => c.id === cardId);
    if (!card) return;

    const overlayIds = getOrderedSelectedOverlayIds();
    const baseMeta = getSnapshotMeta(state.baseSnapshotId);
    const metricMeta = getMetricMeta(state.metric);
    const altMetric = state.metric === "total" ? "per_user" : "total";
    const altMeta = getMetricMeta(altMetric);

    const visibleEngines = getSelectedEngines(card);
    const activeEngines = visibleEngines.filter((eng) => getSeriesValue(eng, cVal, state.metric) !== null);
    if (!activeEngines.length) return;

    const blocks = activeEngines
      .map((eng) => {
        const currVal = getSeriesValue(eng, cVal, state.metric);
        const altVal = getSeriesValue(eng, cVal, altMetric);
        const compareRows = overlayIds
          .map((ovId) => {
            const ovMeta = getSnapshotMeta(ovId);
            const ovCard = findMatchingEngineCompareCard(ovId, card.id);
            const ovEng = findMatchingEngineEntry(ovCard, eng.id);
            const ovVal = ovEng ? getSeriesValue(ovEng, cVal, state.metric) : null;
            const d = computeDelta(currVal, ovVal);
            return `
              <div class="tt-compare-row tabular">
                <span>vs ${escapeHtml(ovMeta?.short_label || ovId)} (${escapeHtml(ovMeta?.date || "")})</span>
                <span class="tt-compare-nums">
                  <span>${ovVal !== null ? `${formatNum(ovVal, 1)} ${escapeHtml(metricMeta.shortUnit)}` : "—"}</span>
                  ${d ? `<span class="delta-inline ${d.cls}">${d.pctText}</span><span>${d.ratioText}</span>` : ""}
                </span>
              </div>
            `;
          })
          .join("");

        const cKey = String(cVal);
        const effPar =
          eng.effective_parallelism && typeof eng.effective_parallelism[cKey] === "number"
            ? eng.effective_parallelism[cKey]
            : null;
        const inFlight =
          eng.in_flight_decode_per_user && typeof eng.in_flight_decode_per_user[cKey] === "number"
            ? eng.in_flight_decode_per_user[cKey]
            : null;
        const parParts = [];
        if (effPar !== null && cVal > 1) {
          parParts.push(I18N.effParallelism(formatNum(effPar, 2)));
          if (effPar <= 1.15) parParts.push(I18N.serialQueueDetected);
        }
        if (inFlight !== null && cVal > 1) {
          parParts.push(`in-flight ${formatNum(inFlight, 1)} tok/s/user`);
        }
        const parRow = parParts.length
          ? `<div class="tt-series-secondary tabular"><span>${escapeHtml(parParts.join(" · "))}</span><span></span></div>`
          : "";

        const memParts = [];
        if (typeof eng.model_vram_excl_kv_gib === "number" && Number.isFinite(eng.model_vram_excl_kv_gib)) {
          memParts.push(I18N.ttModelVramShort(formatNum(eng.model_vram_excl_kv_gib, 2)));
        }
        if (typeof eng.kv_available_vram_gib === "number" && Number.isFinite(eng.kv_available_vram_gib)) {
          memParts.push(I18N.ttKvAvailShort(formatNum(eng.kv_available_vram_gib, 2)));
        }
        const memRow = memParts.length
          ? `<div class="tt-series-secondary tabular"><span>${escapeHtml(memParts.join(" · "))}</span><span>${escapeHtml(eng.offload_summary || "")}</span></div>`
          : "";

        return `
          <div class="tt-series-block">
            <div class="tt-series-main">
              <span class="tt-series-name">
                ${renderEngineSwatchHtml(eng.id)}
                <span>${escapeHtml(eng.name)}</span>
              </span>
              <span class="tt-series-val tabular">${formatNum(currVal, 1)} ${escapeHtml(metricMeta.shortUnit)}</span>
            </div>
            <div class="tt-series-secondary tabular">
              <span>${escapeHtml(eng.quant)} · KLD ${formatKld(eng.kld_vs_bf16)}</span>
              <span>${escapeHtml(altMeta.label)}: ${altVal !== null ? `${formatNum(altVal, 1)} ${escapeHtml(altMeta.shortUnit)}` : "—"}</span>
            </div>
            ${memRow}
            ${parRow}
            ${compareRows}
          </div>
        `;
      })
      .join("");

    dom.tooltip.innerHTML = `
      <div class="tt-header">
        <span class="tt-title">${escapeHtml(I18N.ttEngCompareTitle(card.model, visibleEngines.length, baseMeta?.short_label || "Latest"))}</span>
        <span class="tt-c-badge">c = ${cVal} · ${escapeHtml(metricMeta.label)}</span>
      </div>
      ${blocks}
    `;

    dom.tooltip.hidden = false;

    const ttRect = dom.tooltip.getBoundingClientRect();
    const margin = 14;
    let left = clientX + 16;
    let top = clientY - 24;
    if (left + ttRect.width > window.innerWidth - margin) {
      left = clientX - ttRect.width - 16;
    }
    if (left < margin) left = margin;
    if (top + ttRect.height > window.innerHeight - margin) {
      top = window.innerHeight - ttRect.height - margin;
    }
    if (top < margin) top = margin;
    dom.tooltip.style.left = `${Math.round(left)}px`;
    dom.tooltip.style.top = `${Math.round(top)}px`;
  }

  function showEnginePrefillTooltip(cardId, ctx, engineId, clientX, clientY) {
    const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
    const card = (baseSnap?.engine_compare || []).find((c) => c.id === cardId);
    if (!card) return;

    const selectedEngines = getSelectedEngines(card);
    const eng = selectedEngines.find((e) => e.id === engineId);
    if (!eng) return;

    const overlayIds = getOrderedSelectedOverlayIds();
    const primaryCompareId = overlayIds[0] || null;
    const primaryCompareCard = primaryCompareId ? findMatchingEngineCompareCard(primaryCompareId, card.id) : null;
    const primaryCompareEng = primaryCompareCard ? findMatchingEngineEntry(primaryCompareCard, eng.id) : null;
    const hoveredVal = getPrefillValue(eng, ctx);

    const compareRows = overlayIds
      .map((ovId) => {
        const ovMeta = getSnapshotMeta(ovId);
        const ovCard = findMatchingEngineCompareCard(ovId, card.id);
        const ovEng = findMatchingEngineEntry(ovCard, eng.id);
        const ovVal = getPrefillValue(ovEng, ctx);
        const d = computeDelta(hoveredVal, ovVal);
        return `
          <div class="tt-compare-row tabular">
            <span>vs ${escapeHtml(ovMeta?.short_label || ovId)} (${escapeHtml(ovMeta?.date || "")})</span>
            <span class="tt-compare-nums">
              <span>${ovVal !== null ? `${formatInt(Math.round(ovVal))} tok/s` : "—"}</span>
              ${d ? `<span class="delta-inline ${d.cls}">${d.pctText}</span><span>${d.ratioText}</span>` : ""}
            </span>
          </div>
        `;
      })
      .join("");

    const allCtxRows = PREFILL_CONTEXTS.map((cLen) => {
      const v = getPrefillValue(eng, cLen);
      const ovVal = primaryCompareEng ? getPrefillValue(primaryCompareEng, cLen) : null;
      const d = computeDelta(v, ovVal);
      const isHovered = cLen === ctx;
      return `
        <div class="tt-prefill-ctx-row tabular ${isHovered ? "is-active" : ""}">
          <span class="mono">${escapeHtml(cLen)}</span>
          <span class="tt-compare-nums">
            <span>${v !== null ? `${formatInt(Math.round(v))} tok/s` : "—"}</span>
            ${d ? `<span class="delta-inline ${d.cls}">${d.pctText}</span>` : ""}
          </span>
        </div>
      `;
    }).join("");

    const memParts = [];
    if (typeof eng.model_vram_excl_kv_gib === "number" && Number.isFinite(eng.model_vram_excl_kv_gib)) {
      memParts.push(I18N.ttModelVramShort(formatNum(eng.model_vram_excl_kv_gib, 2)));
    }
    if (typeof eng.kv_available_vram_gib === "number" && Number.isFinite(eng.kv_available_vram_gib)) {
      memParts.push(I18N.ttKvAvailShort(formatNum(eng.kv_available_vram_gib, 2)));
    }

    dom.tooltip.innerHTML = `
      <div class="tt-header">
        <span class="tt-title tt-series-name">
          ${renderEngineSwatchHtml(eng.id)}
          <span>${escapeHtml(eng.name)}</span>
        </span>
        <span class="tt-c-badge">${escapeHtml(I18N.ttPrefillBadge(ctx))}</span>
      </div>
      <div class="tt-series-block">
        <div class="tt-series-main">
          <span class="tt-series-name mono">${escapeHtml(ctx)}</span>
          <span class="tt-series-val tabular">${hoveredVal !== null ? `${formatInt(Math.round(hoveredVal))} tok/s` : "—"}</span>
        </div>
        ${compareRows}
      </div>
      <div class="tt-series-block">
        <div class="tt-prefill-subhead">${escapeHtml(I18N.ttPrefillAllCtxTitle)}</div>
        ${allCtxRows}
      </div>
      <div class="tt-series-block">
        <div class="tt-series-secondary tabular">
          <span>${escapeHtml(eng.quant || "—")} · KLD ${formatKld(eng.kld_vs_bf16)}</span>
          <span>${escapeHtml(memParts.join(" · "))}</span>
        </div>
      </div>
    `;

    dom.tooltip.hidden = false;

    const ttRect = dom.tooltip.getBoundingClientRect();
    const margin = 14;
    let left = clientX + 16;
    let top = clientY - 24;
    if (left + ttRect.width > window.innerWidth - margin) {
      left = clientX - ttRect.width - 16;
    }
    if (left < margin) left = margin;
    if (top + ttRect.height > window.innerHeight - margin) {
      top = window.innerHeight - ttRect.height - margin;
    }
    if (top < margin) top = margin;
    dom.tooltip.style.left = `${Math.round(left)}px`;
    dom.tooltip.style.top = `${Math.round(top)}px`;
  }

  function positionTooltipAt(clientX, clientY) {
    const ttRect = dom.tooltip.getBoundingClientRect();
    const margin = 14;
    let left = clientX + 16;
    let top = clientY - 24;
    if (left + ttRect.width > window.innerWidth - margin) {
      left = clientX - ttRect.width - 16;
    }
    if (left < margin) left = margin;
    if (top + ttRect.height > window.innerHeight - margin) {
      top = window.innerHeight - ttRect.height - margin;
    }
    if (top < margin) top = margin;
    dom.tooltip.style.left = `${Math.round(left)}px`;
    dom.tooltip.style.top = `${Math.round(top)}px`;
  }

  function showEngineSpeedKldTooltip(cardId, engineId, clientX, clientY) {
    const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
    const card = (baseSnap?.engine_compare || []).find((c) => c.id === cardId);
    if (!card) return;

    const visibleEngines = getSelectedEngines(card);
    const eng = visibleEngines.find((e) => e.id === engineId);
    if (!eng) return;

    const { frontierIds } = computeEngineSpeedKldPareto(visibleEngines);
    const isPareto = frontierIds.has(eng.id);
    const c1Val = getSeriesValue(eng, 1, "per_user");
    const overlayIds = getOrderedSelectedOverlayIds();

    const modeParts = [];
    if (eng.quant) modeParts.push(eng.quant);
    if (eng.kv_dtype) modeParts.push(`KV ${kvFormatLabel(eng.kv_dtype, eng.id)}`);
    if (eng.note) modeParts.push(eng.note);
    const modeText = modeParts.length ? modeParts.join(" · ") : "—";

    const peakVramText =
      typeof eng.vram_gib === "number" && Number.isFinite(eng.vram_gib)
        ? `${formatNum(eng.vram_gib, 2)} GiB`
        : "—";
    const modelVramText =
      typeof eng.model_vram_excl_kv_gib === "number" && Number.isFinite(eng.model_vram_excl_kv_gib)
        ? `${formatNum(eng.model_vram_excl_kv_gib, 2)} GiB`
        : null;

    const compareRows = overlayIds
      .map((ovId) => {
        const ovMeta = getSnapshotMeta(ovId);
        const ovCard = findMatchingEngineCompareCard(ovId, card.id);
        const ovEng = findMatchingEngineEntry(ovCard, eng.id);
        const ovC1 = ovEng ? getSeriesValue(ovEng, 1, "per_user") : null;
        const speedDelta = computeDelta(c1Val, ovC1);
        const kldDiff = ovEng ? computeKldDiffBadge(eng.kld_vs_bf16, ovEng.kld_vs_bf16) : null;
        return `
          <div class="tt-compare-row tabular">
            <span>vs ${escapeHtml(ovMeta?.short_label || ovId)} (${escapeHtml(ovMeta?.date || "")})</span>
            <span class="tt-compare-nums">
              <span>${ovC1 !== null ? `${formatNum(ovC1, 1)} tok/s` : "—"}</span>
              ${speedDelta ? `<span class="delta-inline ${speedDelta.cls}">${speedDelta.pctText}</span>` : ""}
              ${kldDiff ? `<span class="delta-inline ${kldDiff.cls}">KLD ${kldDiff.text}</span>` : ""}
            </span>
          </div>
        `;
      })
      .join("");

    dom.tooltip.innerHTML = `
      <div class="tt-header">
        <span class="tt-title tt-series-name">
          ${renderEngineSwatchHtml(eng.id)}
          <span>${escapeHtml(eng.name)}</span>
        </span>
        <span class="tt-pareto-badge ${isPareto ? "is-pareto" : "is-dominated"}">${escapeHtml(isPareto ? I18N.paretoOptimalBadge : I18N.paretoDominatedBadge)}</span>
      </div>
      <div class="tt-series-block">
        <div class="tt-series-secondary">
          <span>${escapeHtml(I18N.ttModeLabel)} <span class="mono">${escapeHtml(modeText)}</span></span>
        </div>
        <div class="tt-series-secondary tabular">
          <span>${escapeHtml(I18N.ttC1DecodeLabel)} <strong>${c1Val !== null ? `${formatNum(c1Val, 1)} tok/s` : "—"}</strong></span>
          <span>KLD (all): <strong>${formatKld(eng.kld_vs_bf16)}</strong></span>
        </div>
        <div class="tt-series-secondary tabular">
          <span>${escapeHtml(I18N.ttTop1Label)} <strong>${formatNum(eng.top1_pct, 2)}%</strong></span>
          <span>${escapeHtml(I18N.ttPeakVramLabel)} <strong>${escapeHtml(peakVramText)}</strong></span>
        </div>
        ${modelVramText ? `<div class="tt-series-secondary tabular"><span>${escapeHtml(I18N.ttModelVramLabel)} <strong>${escapeHtml(modelVramText)}</strong></span><span></span></div>` : ""}
        ${compareRows}
        ${(() => { const nf = getCardNoiseFloor(card); return nf ? `<div class="tt-series-secondary tt-noise-floor-note tabular"><span>${escapeHtml(I18N.ttNoiseFloorLine(nf.bandMinShort, nf.bandMaxShort, nf.fp32Short))}</span></div>` : ""; })()}
        <div class="tt-series-secondary">
          <span>${escapeHtml(isPareto ? I18N.ttSpeedKldOnFrontier : I18N.ttSpeedKldDominated)}</span>
        </div>
      </div>
    `;

    dom.tooltip.hidden = false;
    positionTooltipAt(clientX, clientY);
  }

  function showEngineScatterTooltip(cardId, engineId, clientX, clientY) {
    const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
    const card = (baseSnap?.engine_compare || []).find((c) => c.id === cardId);
    if (!card) return;

    const visibleEngines = getSelectedEngines(card);
    const eng = visibleEngines.find((e) => e.id === engineId);
    if (!eng) return;

    const { frontierIds } = computeEngineVramKldPareto(visibleEngines);
    const isPareto = frontierIds.has(eng.id);

    const modelVramText =
      typeof eng.model_vram_excl_kv_gib === "number" && Number.isFinite(eng.model_vram_excl_kv_gib)
        ? `${formatNum(eng.model_vram_excl_kv_gib, 2)} GiB`
        : "—";
    const kvAvailText =
      typeof eng.kv_available_vram_gib === "number" && Number.isFinite(eng.kv_available_vram_gib)
        ? `${formatNum(eng.kv_available_vram_gib, 2)} GiB`
        : "—";
    const offloadText =
      typeof eng.offload_summary === "string" && eng.offload_summary.trim()
        ? eng.offload_summary.trim()
        : I18N.noneText;
    const rssText =
      typeof eng.host_rss_gib === "number" && Number.isFinite(eng.host_rss_gib)
        ? `RSS ${formatNum(eng.host_rss_gib, 2)} GiB`
        : "";

    dom.tooltip.innerHTML = `
      <div class="tt-header">
        <span class="tt-title tt-series-name">
          ${renderEngineSwatchHtml(eng.id)}
          <span>${escapeHtml(eng.name)}</span>
        </span>
        <span class="tt-pareto-badge ${isPareto ? "is-pareto" : "is-dominated"}">${escapeHtml(isPareto ? I18N.paretoOptimalBadge : I18N.paretoDominatedBadge)}</span>
      </div>
      <div class="tt-series-block">
        <div class="tt-series-secondary">
          <span>${escapeHtml(I18N.ttQuantLabel)} <span class="mono">${escapeHtml(eng.quant || "—")}</span></span>
        </div>
        <div class="tt-series-secondary tabular">
          <span>${escapeHtml(I18N.ttModelVramLabel)} <strong>${escapeHtml(modelVramText)}</strong></span>
          <span>${escapeHtml(I18N.ttKvAvailLabel)} <strong>${escapeHtml(kvAvailText)}</strong></span>
        </div>
        <div class="tt-series-secondary tabular">
          <span>${escapeHtml(I18N.ttHostOffloadLabel)} ${escapeHtml(offloadText)}</span>
          <span>${escapeHtml(rssText)}</span>
        </div>
        <div class="tt-series-secondary tabular">
          <span>KLD vs BF16: <strong>${formatKld(eng.kld_vs_bf16)}</strong></span>
          <span>${escapeHtml(I18N.ttTop1Label)} <strong>${formatNum(eng.top1_pct, 2)}%</strong></span>
        </div>
        ${(() => { const nf = getCardNoiseFloor(card); return nf ? `<div class="tt-series-secondary tt-noise-floor-note tabular"><span>${escapeHtml(I18N.ttNoiseFloorLine(nf.bandMinShort, nf.bandMaxShort, nf.fp32Short))}</span></div>` : ""; })()}
        <div class="tt-series-secondary">
          <span>${escapeHtml(isPareto ? I18N.ttParetoOnFrontier : I18N.ttParetoDominated)}</span>
        </div>
      </div>
    `;

    dom.tooltip.hidden = false;

    const ttRect = dom.tooltip.getBoundingClientRect();
    const margin = 14;
    let left = clientX + 16;
    let top = clientY - 24;
    if (left + ttRect.width > window.innerWidth - margin) {
      left = clientX - ttRect.width - 16;
    }
    if (left < margin) left = margin;
    if (top + ttRect.height > window.innerHeight - margin) {
      top = window.innerHeight - ttRect.height - margin;
    }
    if (top < margin) top = margin;
    dom.tooltip.style.left = `${Math.round(left)}px`;
    dom.tooltip.style.top = `${Math.round(top)}px`;
  }

  function renderAll() {
    const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
    if (!baseSnap) return;

    const hiddenPrivateCount = renderPublicPreviewState(baseSnap);
    const overlayIds = getOrderedSelectedOverlayIds();

    renderEngineCompareSection(baseSnap, overlayIds);

    const allProfiles = getActiveProfiles(baseSnap);
    const visibleProfiles = allProfiles.filter((p) => {
      if (state.gpuFilter === "all") return true;
      return String(p.gpu_count) === state.gpuFilter;
    });

    renderProfilesSectionHead(visibleProfiles.length, allProfiles.length);
    renderSummaryStrip(visibleProfiles, allProfiles.length, hiddenPrivateCount);

    if (!visibleProfiles.length) {
      dom.cardsGrid.innerHTML = `<div class="empty-state">${escapeHtml(I18N.emptyProfiles)}</div>`;
    } else {
      dom.cardsGrid.innerHTML = visibleProfiles
        .map((profile) => renderProfileCard(profile, overlayIds))
        .join("");
    }

    renderKvTieringSection(baseSnap, overlayIds);
    renderMultiTurnSection(baseSnap, overlayIds);
    renderSamplingProtocolStatus(baseSnap);
    syncMetricToggleButtons();
    updateSectionNavVisibility();
  }

  function showTooltip(profileId, cVal, clientX, clientY) {
    const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
    const profile = getActiveProfiles(baseSnap).find((p) => p.id === profileId);
    if (!profile) return;

    const visibleSeries = getVisibleSeries(profile);
    if (!visibleSeries.length) return;

    const overlayIds = getOrderedSelectedOverlayIds();
    const baseMeta = getSnapshotMeta(state.baseSnapshotId);
    const metricMeta = getMetricMeta(state.metric);
    const altMetric = state.metric === "total" ? "per_user" : "total";
    const altMeta = getMetricMeta(altMetric);

    const blocks = visibleSeries
      .map((s) => {
        const markerCls =
          s.group === "ar" ? "marker-ar" : s.group === "mtp" ? "marker-mtp" : "marker-dflash";
        const currVal = getSeriesValue(s, cVal, state.metric);
        const altVal = getSeriesValue(s, cVal, altMetric);
        const acceptText = typeof s.mean_accept === "number" ? I18N.ttMeanAccept(s.mean_accept.toFixed(2)) : "";

        const compareRows = overlayIds
          .map((ovId) => {
            const ovMeta = getSnapshotMeta(ovId);
            const ovProfile = findMatchingProfile(ovId, profile.id);
            const ovSeries = findMatchingSeries(ovProfile, s.id);
            const ovVal = ovSeries ? getSeriesValue(ovSeries, cVal, state.metric) : null;
            const d = computeDelta(currVal, ovVal);
            return `
              <div class="tt-compare-row tabular">
                <span>vs ${escapeHtml(ovMeta?.short_label || ovId)} (${escapeHtml(ovMeta?.date || "")})</span>
                <span class="tt-compare-nums">
                  <span>${ovVal !== null ? `${formatNum(ovVal, 1)} ${escapeHtml(metricMeta.shortUnit)}` : "—"}</span>
                  ${d ? `<span class="delta-inline ${d.cls}">${d.pctText}</span><span>${d.ratioText}</span>` : ""}
                </span>
              </div>
            `;
          })
          .join("");

        return `
          <div class="tt-series-block">
            <div class="tt-series-main">
              <span class="tt-series-name">
                <span class="marker-swatch ${markerCls}"></span>
                <span>${escapeHtml(s.label)}</span>
              </span>
              <span class="tt-series-val tabular">${currVal !== null ? `${formatNum(currVal, 1)} ${escapeHtml(metricMeta.shortUnit)}` : "—"}</span>
            </div>
            <div class="tt-series-secondary tabular">
              <span>${escapeHtml(baseMeta?.short_label || "Latest")} (${escapeHtml(baseMeta?.date || "")})${escapeHtml(acceptText)}</span>
              <span>${escapeHtml(altMeta.label)}: ${altVal !== null ? `${formatNum(altVal, 1)} ${escapeHtml(altMeta.shortUnit)}` : "—"}</span>
            </div>
            ${compareRows}
          </div>
        `;
      })
      .join("");

    dom.tooltip.innerHTML = `
      <div class="tt-header">
        <span class="tt-title">${escapeHtml(profile.model)} · ${escapeHtml(profile.gpu_label)} (${escapeHtml(profile.topology)})</span>
        <span class="tt-c-badge">c = ${cVal} · ${escapeHtml(metricMeta.label)}</span>
      </div>
      ${blocks}
    `;

    dom.tooltip.hidden = false;

    const ttRect = dom.tooltip.getBoundingClientRect();
    const margin = 14;
    let left = clientX + 16;
    let top = clientY - 24;

    if (left + ttRect.width > window.innerWidth - margin) {
      left = clientX - ttRect.width - 16;
    }
    if (left < margin) {
      left = margin;
    }
    if (top + ttRect.height > window.innerHeight - margin) {
      top = window.innerHeight - ttRect.height - margin;
    }
    if (top < margin) {
      top = margin;
    }

    dom.tooltip.style.left = `${Math.round(left)}px`;
    dom.tooltip.style.top = `${Math.round(top)}px`;
  }

  function hideTooltip() {
    state.tooltipPinned = false;
    dom.tooltip.hidden = true;
    document.querySelectorAll(".chart-crosshair.visible").forEach((el) => {
      el.classList.remove("visible");
    });
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Fallback below for non-HTTPS origins
      }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function bindEvents() {
    // Public preview switch
    document.querySelectorAll("[data-public-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.publicPreview = btn.dataset.publicMode === "public";
        document.querySelectorAll("[data-public-mode]").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        hideTooltip();
        renderAll();
      });
    });

    // Theme toggle
    dom.themeToggle.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
      renderAll();
    });

    // GPU filter
    dom.gpuFilterGroup.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-gpu]");
      if (!btn) return;
      state.gpuFilter = btn.dataset.gpu;
      dom.gpuFilterGroup.querySelectorAll("[data-gpu]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      hideTooltip();
      renderAll();
    });

    // Speculative series multi-filter
    dom.seriesFilterGroup.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-series]");
      if (!btn) return;
      const key = btn.dataset.series;
      if (state.enabledSeriesGroups.has(key)) {
        if (state.enabledSeriesGroups.size > 1) {
          state.enabledSeriesGroups.delete(key);
        }
      } else {
        state.enabledSeriesGroups.add(key);
      }
      dom.seriesFilterGroup.querySelectorAll("[data-series]").forEach((b) => {
        const active = state.enabledSeriesGroups.has(b.dataset.series);
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      hideTooltip();
      renderAll();
    });

    // Section nav guard for filtered/hidden sections
    if (dom.sectionNav) {
      dom.sectionNav.addEventListener("click", (e) => {
        const link = e.target.closest(".section-nav-link");
        if (!link) return;
        if (link.classList.contains("is-hidden")) {
          e.preventDefault();
        }
      });
    }

    // Synced Y-axis metric toggle (controls dock + section headers)
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-metric-toggle] [data-metric]");
      if (!btn) return;
      const nextMetric = btn.dataset.metric === "total" ? "total" : "per_user";
      if (nextMetric === state.metric) return;
      applyMetric(nextMetric, true);
      hideTooltip();
      renderAll();
    });

    // Snapshot overlay checkboxes
    dom.snapshotSelector.addEventListener("change", (e) => {
      const input = e.target.closest("input[data-overlay-id]");
      if (!input) return;
      const id = input.dataset.overlayId;
      if (input.checked) {
        state.selectedOverlayIds.add(id);
      } else {
        state.selectedOverlayIds.delete(id);
      }
      renderSnapshotSelector();
      hideTooltip();
      renderAll();
    });

    // Delegated card interactions (command tabs, expand, copy)
    dom.cardsGrid.addEventListener("click", async (e) => {
      const tabBtn = e.target.closest("[data-cmd-profile]");
      if (tabBtn) {
        state.activeCommandByProfile.set(tabBtn.dataset.cmdProfile, tabBtn.dataset.cmdSeries);
        renderAll();
        return;
      }

      const toggleBtn = e.target.closest("[data-toggle-cmd]");
      const cmdBox = e.target.closest("[data-cmd-text]");
      if (toggleBtn || cmdBox) {
        const profileId = (toggleBtn || cmdBox).dataset.toggleCmd || (toggleBtn || cmdBox).dataset.cmdText;
        if (state.expandedCommandProfiles.has(profileId)) {
          state.expandedCommandProfiles.delete(profileId);
        } else {
          state.expandedCommandProfiles.add(profileId);
        }
        renderAll();
        return;
      }

      const copyBtn = e.target.closest("[data-copy-cmd]");
      if (copyBtn) {
        const profileId = copyBtn.dataset.copyCmd;
        const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
        const profile = getActiveProfiles(baseSnap).find((p) => p.id === profileId);
        const seriesId = state.activeCommandByProfile.get(profileId);
        const seriesObj = (profile?.series || []).find((s) => s.id === seriesId) || profile?.series?.[0];
        if (seriesObj?.command) {
          const ok = await copyToClipboard(seriesObj.command);
          if (ok) {
            copyBtn.textContent = I18N.cmdCopied;
            copyBtn.classList.add("copied");
            window.setTimeout(() => {
              copyBtn.textContent = I18N.cmdCopy;
              copyBtn.classList.remove("copied");
            }, 1400);
          }
        }
      }
    });

    // Chart hover tooltip & crosshair
    dom.cardsGrid.addEventListener("mousemove", (e) => {
      const col = e.target.closest(".chart-hit-col");
      if (!col) {
        hideTooltip();
        return;
      }
      const profileId = col.dataset.profileId;
      const cVal = Number(col.dataset.c);
      const cx = col.dataset.cx;

      document.querySelectorAll(".chart-crosshair.visible").forEach((el) => {
        if (el.dataset.crosshair !== profileId) {
          el.classList.remove("visible");
        }
      });
      const crosshair = document.querySelector(`.chart-crosshair[data-crosshair="${CSS.escape(profileId)}"]`);
      if (crosshair) {
        crosshair.setAttribute("x1", cx);
        crosshair.setAttribute("x2", cx);
        crosshair.classList.add("visible");
      }

      showTooltip(profileId, cVal, e.clientX, e.clientY);
    });

    dom.cardsGrid.addEventListener("mouseleave", () => {
      hideTooltip();
    });

    // Dedicated KV Tiering card interactions (ctx tabs, expand, copy, hover tooltip)
    dom.kvTieringSection.addEventListener("click", async (e) => {
      const switchBtn = e.target.closest("[data-kv-switch-card]");
      if (switchBtn) {
        state.kvTierCtxByCard.set(switchBtn.dataset.kvSwitchCard, switchBtn.dataset.kvSwitchCtx);
        hideTooltip();
        renderAll();
        return;
      }

      const toggleBtn = e.target.closest("[data-toggle-kv-cmd]");
      const cmdBox = e.target.closest("[data-kv-cmd-text]");
      if (toggleBtn || cmdBox) {
        const cardId = (toggleBtn || cmdBox).dataset.toggleKvCmd || (toggleBtn || cmdBox).dataset.kvCmdText;
        if (state.expandedKvCmdCards.has(cardId)) {
          state.expandedKvCmdCards.delete(cardId);
        } else {
          state.expandedKvCmdCards.add(cardId);
        }
        renderAll();
        return;
      }

      const copyBtn = e.target.closest("[data-copy-kv-cmd]");
      if (copyBtn) {
        const cardId = copyBtn.dataset.copyKvCmd;
        const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
        const card = (baseSnap?.kv_tiering || []).find((c) => c.id === cardId);
        if (card?.command) {
          const ok = await copyToClipboard(card.command);
          if (ok) {
            copyBtn.textContent = I18N.cmdCopied;
            copyBtn.classList.add("copied");
            window.setTimeout(() => {
              copyBtn.textContent = I18N.cmdCopy;
              copyBtn.classList.remove("copied");
            }, 1400);
          }
        }
      }
    });

    dom.kvTieringSection.addEventListener("mousemove", (e) => {
      const hit = e.target.closest(".kv-bar-hit");
      if (!hit) {
        hideTooltip();
        return;
      }
      showKvTierTooltip(hit.dataset.kvCard, hit.dataset.kvCtx, hit.dataset.kvTier, e.clientX, e.clientY);
    });

    dom.kvTieringSection.addEventListener("mouseleave", () => {
      hideTooltip();
    });

    // Dedicated Multi-Turn Agent Workload card interactions (view switch, cmd tabs, expand, copy, hover tooltip)
    dom.multiTurnSection.addEventListener("click", async (e) => {
      const viewBtn = e.target.closest("[data-ax-view-card]");
      if (viewBtn) {
        state.multiTurnViewByCard.set(viewBtn.dataset.axViewCard, viewBtn.dataset.axView);
        hideTooltip();
        renderAll();
        return;
      }

      const cmdTab = e.target.closest("[data-ax-cmd-card]");
      if (cmdTab) {
        state.multiTurnCmdModeByCard.set(cmdTab.dataset.axCmdCard, cmdTab.dataset.axCmdMode);
        renderAll();
        return;
      }

      const toggleBtn = e.target.closest("[data-toggle-ax-cmd]");
      const cmdBox = e.target.closest("[data-ax-cmd-text]");
      if (toggleBtn || cmdBox) {
        const cardId = (toggleBtn || cmdBox).dataset.toggleAxCmd || (toggleBtn || cmdBox).dataset.axCmdText;
        if (state.expandedMultiTurnCmdCards.has(cardId)) {
          state.expandedMultiTurnCmdCards.delete(cardId);
        } else {
          state.expandedMultiTurnCmdCards.add(cardId);
        }
        renderAll();
        return;
      }

      const copyBtn = e.target.closest("[data-copy-ax-cmd]");
      if (copyBtn) {
        const cardId = copyBtn.dataset.copyAxCmd;
        const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
        const card = getMultiTurnItems(baseSnap).find((c) => c.id === cardId);
        const modeId = state.multiTurnCmdModeByCard.get(cardId);
        const modeObj = findMatchingMultiTurnMode(card, modeId) || card?.modes?.[0];
        if (modeObj?.command) {
          const ok = await copyToClipboard(modeObj.command);
          if (ok) {
            copyBtn.textContent = I18N.cmdCopied;
            copyBtn.classList.add("copied");
            window.setTimeout(() => {
              copyBtn.textContent = I18N.cmdCopy;
              copyBtn.classList.remove("copied");
            }, 1400);
          }
        }
      }
    });

    dom.multiTurnSection.addEventListener("mousemove", (e) => {
      const hit = e.target.closest("[data-ax-card][data-ax-mode]");
      if (!hit) {
        hideTooltip();
        return;
      }
      showMultiTurnTooltip(hit.dataset.axCard, hit.dataset.axMode, e.clientX, e.clientY);
    });

    dom.multiTurnSection.addEventListener("mouseleave", () => {
      hideTooltip();
    });

    // Cross-Engine Comparison & KV/PLE Accuracy Card interactions
    dom.engineCompareSection.addEventListener("toggle", (e) => {
      const engSummaryDetails = e.target.closest("details[data-eng-summary-details]");
      if (engSummaryDetails) {
        const cardId = engSummaryDetails.dataset.engSummaryDetails;
        if (engSummaryDetails.open) {
          state.expandedEngineSummaryTables.add(cardId);
        } else {
          state.expandedEngineSummaryTables.delete(cardId);
        }
        return;
      }

      const engDetails = e.target.closest("details[data-eng-details]");
      if (engDetails) {
        const cardId = engDetails.dataset.engDetails;
        if (engDetails.open) {
          state.expandedEngineCmdCards.add(cardId);
        } else {
          state.expandedEngineCmdCards.delete(cardId);
        }
        return;
      }

      const kvTableDetails = e.target.closest("details[data-kvacc-table-details]");
      if (kvTableDetails) {
        const cardId = kvTableDetails.dataset.kvaccTableDetails;
        if (kvTableDetails.open) {
          state.expandedKvAccTables.add(cardId);
        } else {
          state.expandedKvAccTables.delete(cardId);
        }
        return;
      }

      const pleTableDetails = e.target.closest("details[data-pleacc-table-details]");
      if (pleTableDetails) {
        const cardId = pleTableDetails.dataset.pleaccTableDetails;
        if (pleTableDetails.open) {
          state.expandedPleAccTables.add(cardId);
        } else {
          state.expandedPleAccTables.delete(cardId);
        }
      }
    }, true);

    dom.engineCompareSection.addEventListener("click", async (e) => {
      const nfPillLink = e.target.closest('a[href="#bf16-noise-floor-methodology"]');
      if (nfPillLink) {
        const nfDetails = document.getElementById("bf16-noise-floor-methodology");
        if (nfDetails && nfDetails.tagName === "DETAILS") {
          nfDetails.open = true;
        }
        return;
      }

      const engToggleBtn = e.target.closest("[data-eng-toggle-card][data-eng-toggle-id]");
      if (engToggleBtn) {
        const cardId = engToggleBtn.dataset.engToggleCard;
        const engId = engToggleBtn.dataset.engToggleId;
        const hidden = getHiddenEngineSet(cardId);
        if (hidden.has(engId)) {
          hidden.delete(engId);
        } else {
          hidden.add(engId);
        }
        hideTooltip();
        renderAll();
        return;
      }

      const engAllBtn = e.target.closest("[data-eng-select-all]");
      if (engAllBtn) {
        const cardId = engAllBtn.dataset.engSelectAll;
        state.engineCompareHiddenByCard.delete(cardId);
        hideTooltip();
        renderAll();
        return;
      }

      const engTopBtn = e.target.closest("[data-eng-select-top]");
      if (engTopBtn) {
        const cardId = engTopBtn.dataset.engSelectTop;
        const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
        const card = (baseSnap?.engine_compare || []).find((c) => c.id === cardId);
        if (card) {
          const topIds = new Set(getTopEngineIds(card, 3));
          const hidden = new Set(
            getVisibleEngines(card)
              .map((eng) => eng.id)
              .filter((id) => !topIds.has(id))
          );
          state.engineCompareHiddenByCard.set(cardId, hidden);
          hideTooltip();
          renderAll();
        }
        return;
      }

      const cmdTab = e.target.closest("[data-eng-cmd-card]");
      if (cmdTab) {
        state.expandedEngineCmdCards.add(cmdTab.dataset.engCmdCard);
        state.engineCmdByCard.set(cmdTab.dataset.engCmdCard, cmdTab.dataset.engCmdId);
        renderAll();
        return;
      }

      const copyBtn = e.target.closest("[data-copy-eng-cmd]");
      if (copyBtn) {
        const cardId = copyBtn.dataset.copyEngCmd;
        const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
        const card = (baseSnap?.engine_compare || []).find((c) => c.id === cardId);
        const engId = state.engineCmdByCard.get(cardId);
        const engObj = findMatchingEngineEntry(card, engId) || card?.engines?.[0];
        if (engObj?.command) {
          const ok = await copyToClipboard(engObj.command);
          if (ok) {
            copyBtn.textContent = I18N.cmdCopied;
            copyBtn.classList.add("copied");
            window.setTimeout(() => {
              copyBtn.textContent = I18N.cmdCopy;
              copyBtn.classList.remove("copied");
            }, 1400);
          }
        }
        return;
      }

      const kvEngineBtn = e.target.closest("[data-kvq-engine]");
      if (kvEngineBtn) {
        const engId = kvEngineBtn.dataset.kvqEngine;
        if (state.kvAccChartEngines.has(engId)) {
          if (state.kvAccChartEngines.size > 1) {
            state.kvAccChartEngines.delete(engId);
          }
        } else {
          state.kvAccChartEngines.add(engId);
        }
        persistKvChartEngines();
        hideTooltip();
        renderAll();
        return;
      }

      const kvPresetBtn = e.target.closest("[data-kvq-engine-preset]");
      if (kvPresetBtn) {
        const preset = kvPresetBtn.dataset.kvqEnginePreset;
        if (preset === "all") {
          const allIds = new Set(KV_ACC_CHART_ENGINE_ORDER);
          const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
          for (const card of baseSnap?.kv_quant_accuracy || []) {
            for (const row of card.rows || []) {
              if (row.engine_id) allIds.add(row.engine_id);
            }
          }
          state.kvAccChartEngines = allIds;
        } else {
          state.kvAccChartEngines = new Set(KV_ACC_DEFAULT_CHART_ENGINES);
        }
        persistKvChartEngines();
        hideTooltip();
        renderAll();
        return;
      }

      const kvFilter = e.target.closest("[data-kvacc-filter]");
      if (kvFilter) {
        state.kvAccEngineFilter = kvFilter.dataset.kvaccFilter;
        if (kvFilter.dataset.kvaccCard) {
          state.expandedKvAccTables.add(kvFilter.dataset.kvaccCard);
        }
        hideTooltip();
        renderAll();
        return;
      }

      const kvMetric = e.target.closest("[data-kvq-metric]");
      if (kvMetric) {
        state.kvAccChartMetric = kvMetric.dataset.kvqMetric;
        hideTooltip();
        renderAll();
        return;
      }

      const kvSort = e.target.closest("[data-kvacc-sort]");
      if (kvSort) {
        state.kvAccSort = kvSort.dataset.kvaccSort;
        if (kvSort.dataset.kvaccCard) {
          state.expandedKvAccTables.add(kvSort.dataset.kvaccCard);
        }
        renderAll();
        return;
      }

      const pleFilter = e.target.closest("[data-pleacc-filter]");
      if (pleFilter) {
        state.pleAccEngineFilter = pleFilter.dataset.pleaccFilter;
        if (pleFilter.dataset.pleaccCard) {
          state.expandedPleAccTables.add(pleFilter.dataset.pleaccCard);
        }
        renderAll();
        return;
      }

      const pleSort = e.target.closest("[data-pleacc-sort]");
      if (pleSort) {
        state.pleAccSort = pleSort.dataset.pleaccSort;
        if (pleSort.dataset.pleaccCard) {
          state.expandedPleAccTables.add(pleSort.dataset.pleaccCard);
        }
        renderAll();
        return;
      }

      const speedKldPt = e.target.closest(".eng-speed-kld-hit[data-eng-speed-kld-card]");
      if (speedKldPt) {
        const rect = typeof speedKldPt.getBoundingClientRect === "function" ? speedKldPt.getBoundingClientRect() : null;
        const cx = e.clientX || (rect ? rect.left + rect.width / 2 : 320);
        const cy = e.clientY || (rect ? rect.top + rect.height / 2 : 240);
        state.tooltipPinned = true;
        showEngineSpeedKldTooltip(
          speedKldPt.dataset.engSpeedKldCard,
          speedKldPt.dataset.engSpeedKldId,
          cx,
          cy
        );
        return;
      }

      const vramScatterPt = e.target.closest(".eng-pareto-hit[data-eng-scatter-card]");
      if (vramScatterPt) {
        const rect = typeof vramScatterPt.getBoundingClientRect === "function" ? vramScatterPt.getBoundingClientRect() : null;
        const cx = e.clientX || (rect ? rect.left + rect.width / 2 : 320);
        const cy = e.clientY || (rect ? rect.top + rect.height / 2 : 240);
        state.tooltipPinned = true;
        showEngineScatterTooltip(
          vramScatterPt.dataset.engScatterCard,
          vramScatterPt.dataset.engScatterId,
          cx,
          cy
        );
      }
    });

    dom.engineCompareSection.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const speedKldPt = e.target.closest(".eng-speed-kld-hit[data-eng-speed-kld-card]");
      if (speedKldPt) {
        e.preventDefault();
        const rect = typeof speedKldPt.getBoundingClientRect === "function" ? speedKldPt.getBoundingClientRect() : null;
        const cx = rect ? rect.left + rect.width / 2 : 320;
        const cy = rect ? rect.top + rect.height / 2 : 240;
        state.tooltipPinned = true;
        showEngineSpeedKldTooltip(
          speedKldPt.dataset.engSpeedKldCard,
          speedKldPt.dataset.engSpeedKldId,
          cx,
          cy
        );
      }
    });

    dom.engineCompareSection.addEventListener("mousemove", (e) => {
      const arTop3Hit = e.target.closest(".ar-top3-hit[data-ar-top3-id]");
      if (arTop3Hit) {
        state.tooltipPinned = false;
        document.querySelectorAll(".chart-crosshair.visible").forEach((el) => {
          el.classList.remove("visible");
        });
        showArTop3Tooltip(arTop3Hit.dataset.arTop3Id, e.clientX, e.clientY);
        return;
      }

      const prefillBar = e.target.closest(".eng-prefill-hit[data-eng-prefill-card]");
      if (prefillBar) {
        state.tooltipPinned = false;
        document.querySelectorAll(".chart-crosshair.visible").forEach((el) => {
          el.classList.remove("visible");
        });
        showEnginePrefillTooltip(
          prefillBar.dataset.engPrefillCard,
          prefillBar.dataset.engPrefillCtx,
          prefillBar.dataset.engPrefillId,
          e.clientX,
          e.clientY
        );
        return;
      }

      const speedKldPt = e.target.closest(".eng-speed-kld-hit[data-eng-speed-kld-card]");
      if (speedKldPt) {
        state.tooltipPinned = false;
        document.querySelectorAll(".chart-crosshair.visible").forEach((el) => {
          el.classList.remove("visible");
        });
        showEngineSpeedKldTooltip(
          speedKldPt.dataset.engSpeedKldCard,
          speedKldPt.dataset.engSpeedKldId,
          e.clientX,
          e.clientY
        );
        return;
      }

      const scatterPt = e.target.closest(".eng-pareto-hit[data-eng-scatter-card]");
      if (scatterPt) {
        state.tooltipPinned = false;
        document.querySelectorAll(".chart-crosshair.visible").forEach((el) => {
          el.classList.remove("visible");
        });
        showEngineScatterTooltip(
          scatterPt.dataset.engScatterCard,
          scatterPt.dataset.engScatterId,
          e.clientX,
          e.clientY
        );
        return;
      }

      const kvqPt = e.target.closest(".kvq-hit-pt[data-kvq-card]");
      if (kvqPt) {
        state.tooltipPinned = false;
        document.querySelectorAll(".chart-crosshair.visible").forEach((el) => {
          el.classList.remove("visible");
        });
        showKvQuantTooltip(
          kvqPt.dataset.kvqCard,
          kvqPt.dataset.kvqRow,
          Number(kvqPt.dataset.kvqX),
          Number(kvqPt.dataset.kvqY),
          e.clientX,
          e.clientY
        );
        return;
      }

      const col = e.target.closest(".chart-hit-col[data-eng-card]");
      if (!col) {
        if (!state.tooltipPinned) {
          hideTooltip();
        }
        return;
      }
      state.tooltipPinned = false;
      const cardId = col.dataset.engCard;
      const cVal = Number(col.dataset.c);
      const cx = col.dataset.cx;

      document.querySelectorAll(".chart-crosshair.visible").forEach((el) => {
        if (el.dataset.crosshair !== cardId) {
          el.classList.remove("visible");
        }
      });
      const crosshair = document.querySelector(`.chart-crosshair[data-crosshair="${CSS.escape(cardId)}"]`);
      if (crosshair) {
        crosshair.setAttribute("x1", cx);
        crosshair.setAttribute("x2", cx);
        crosshair.classList.add("visible");
      }

      showEngineCompareTooltip(cardId, cVal, e.clientX, e.clientY);
    });

    dom.engineCompareSection.addEventListener("mouseleave", () => {
      if (!state.tooltipPinned) {
        hideTooltip();
      }
    });

    document.addEventListener("click", (e) => {
      if (!state.tooltipPinned) return;
      if (
        e.target.closest(".eng-speed-kld-hit[data-eng-speed-kld-card]") ||
        e.target.closest(".eng-pareto-hit[data-eng-scatter-card]") ||
        e.target.closest("#chart-tooltip")
      ) {
        return;
      }
      hideTooltip();
    });

    window.addEventListener("scroll", hideTooltip, { passive: true });
  }

  async function loadDashboard() {
    try {
      const manifestResp = await fetch("data/manifest.json", { cache: "no-store" });
      if (!manifestResp.ok) {
        throw new Error(I18N.errManifestLoad(manifestResp.status));
      }
      const manifest = await manifestResp.json();
      state.manifest = manifest;
      if (Array.isArray(manifest.archive)) manifest.snapshots.push(...manifest.archive);
      const requested = window.location?.search && new URLSearchParams(window.location.search).get("snapshot");
      state.baseSnapshotId = manifest.snapshots.find((s) => s.id === requested)?.id
        || manifest.default_snapshot_id || manifest.snapshots[0]?.id;

      const { orderedHistoryIds } = resolveCompareSlots();
      const activeIds = new Set([state.baseSnapshotId, ...orderedHistoryIds].filter(Boolean));
      const allowedCompareIds = new Set(orderedHistoryIds);
      for (const id of manifest.default_compare_ids || []) {
        if (id !== state.baseSnapshotId && allowedCompareIds.has(id)) {
          state.selectedOverlayIds.add(id);
        }
      }

      const snapshotsToLoad = manifest.snapshots.filter((s) => activeIds.has(s.id));
      const loaded = await Promise.all(
        snapshotsToLoad.map(async (snapMeta) => {
          if (!/^data\/snapshots\/[a-zA-Z0-9_-]+\.json$/.test(snapMeta.file)) {
            throw new Error(I18N.errInvalidSnapFile);
          }
          const r = await fetch(snapMeta.file, { cache: "no-store" });
          if (!r.ok) {
            throw new Error(I18N.errSnapLoad(snapMeta.file, r.status));
          }
          const data = await r.json();
          return [snapMeta.id, data];
        })
      );

      const isRegisteredEngineId = (eid) =>
        typeof eid === "string" && Object.prototype.hasOwnProperty.call(ENGINE_META, eid);
      for (const [id, data] of loaded) {
        if (data && typeof data === "object") {
          if (Array.isArray(data.engine_compare)) {
            for (const card of data.engine_compare) {
              if (card && Array.isArray(card.engines)) {
                card.engines = card.engines.filter((e) => e && isRegisteredEngineId(e.id));
              }
            }
          }
          if (data.ar_top3_c1 && typeof data.ar_top3_c1 === "object") {
            if (Array.isArray(data.ar_top3_c1.selected_engines)) {
              data.ar_top3_c1.selected_engines = data.ar_top3_c1.selected_engines.filter(isRegisteredEngineId);
            }
            if (Array.isArray(data.ar_top3_c1.entries)) {
              data.ar_top3_c1.entries = data.ar_top3_c1.entries
                .filter((row) => row && isRegisteredEngineId(row.id))
                .map((row, idx) => ({ ...row, rank: idx + 1 }));
            }
          }
          for (const sec of ["kv_quant_accuracy", "ple_quant_accuracy"]) {
            if (Array.isArray(data[sec])) {
              for (const card of data[sec]) {
                if (card && Array.isArray(card.rows)) {
                  card.rows = card.rows.filter((r) => r && isRegisteredEngineId(r.engine_id));
                }
              }
            }
          }
        }
        state.snapshotsById.set(id, data);
      }

      if (manifest.title) {
        if (dom.siteTitle) dom.siteTitle.textContent = manifest.title;
        document.title = manifest.title;
      }

      if (manifest.data_mode === "prototype_dummy") {
        dom.dataModeBadge.hidden = false;
        dom.dataModeBadge.title = manifest.notice || I18N.prototypeBadgeFallback;
      } else {
        dom.dataModeBadge.hidden = true;
      }

      const baseSnap = state.snapshotsById.get(state.baseSnapshotId);
      if (baseSnap?.environment) {
        const env = baseSnap.environment;
        if (dom.envSubtitle) {
          dom.envSubtitle.textContent = `${env.gpu_model} · ROCm ${env.rocm} · shelf ${baseSnap.commit} (${baseSnap.date})`;
        }
        dom.footerMeta.textContent = `Schema v${manifest.schema_version} · ${env.suite} · Pure Static HTML/CSS/SVG (Zero CDN)`;
      }

      renderSnapshotSelector();
      renderAll();
    } catch (err) {
      dom.cardsGrid.innerHTML = `
        <div class="empty-state">
          <p><strong>${escapeHtml(I18N.errDataLoadTitle)}</strong></p>
          <p class="mono">${escapeHtml(err.message || String(err))}</p>
          <p>${I18N.errDataLoadHint}</p>
        </div>
      `;
    }
  }

  initTheme();
  initMetric();
  initKvChartEngines();
  bindEvents();
  loadDashboard();
})();
