//! Full-vocab FP32 logits dumper for TensorFold Flash Next HIP (R9700 benchmark).
//!
//! Builds cleanly as the `tf-flashnext-hip-test` executable target without modifying
//! tracked files in upstream `ashhart/TensorFold` (swapped temporarily at build time
//! and restored immediately after compilation).
//!
//! Usage:
//!   tensorfold_hip_dump_logits --model <MODEL_DIR> --cases-spec <TSV>
//!                              [--chunk 256] [--sub-chunk 64] [--capacity 16384] [--policy P]
//!
//! Reads a TSV file where each non-empty line is:
//!   <case_id>\t<out_f32_path>\t<comma_separated_u32_token_ids>
//! and writes raw little-endian float32 full-vocab logits [N, vocab] to <out_f32_path>.

const std = @import("std");
const hip = @import("hip");
const fx = @import("flashnext");

/// No per-thread alternate signal stack: its thread-local leaves RCCL's and HIP's threads too little stack to start.
pub const std_options: std.Options = .{ .signal_stack_size = null };

const usage =
    "usage: tensorfold_hip_dump_logits --model <model_dir> --cases-spec <cases.tsv> " ++
    "[--chunk N] [--sub-chunk N] [--capacity N] [--policy P]\n";

const Args = struct {
    model_dir: []const u8 = "",
    cases_spec: []const u8 = "",
    chunk: usize = 256,
    sub_chunk: usize = 64,
    capacity: usize = 16384,
    policy: []const u8 = "",
    help: bool = false,
};

fn parseArgs(args: []const [:0]const u8) !Args {
    var a: Args = .{};
    var i: usize = 0;
    while (i < args.len) : (i += 1) {
        const name = args[i];
        if (std.mem.eql(u8, name, "-h") or std.mem.eql(u8, name, "--help")) {
            a.help = true;
            return a;
        }
        i += 1;
        if (i >= args.len) return error.MissingArgument;
        const v = args[i];
        if (std.mem.eql(u8, name, "--model")) {
            a.model_dir = v;
        } else if (std.mem.eql(u8, name, "--cases-spec")) {
            a.cases_spec = v;
        } else if (std.mem.eql(u8, name, "--chunk")) {
            a.chunk = try std.fmt.parseInt(usize, v, 10);
        } else if (std.mem.eql(u8, name, "--sub-chunk")) {
            a.sub_chunk = try std.fmt.parseInt(usize, v, 10);
        } else if (std.mem.eql(u8, name, "--capacity")) {
            a.capacity = try std.fmt.parseInt(usize, v, 10);
        } else if (std.mem.eql(u8, name, "--policy")) {
            a.policy = v;
        } else {
            return error.UnknownOption;
        }
    }
    if (a.model_dir.len == 0 or a.cases_spec.len == 0) return error.MissingRequiredOption;
    if (a.chunk == 0 or a.sub_chunk == 0 or a.capacity == 0) return error.InvalidNumericOption;
    return a;
}

fn nowNs(io: std.Io) i96 {
    return std.Io.Timestamp.now(io, .awake).nanoseconds;
}

const CaseSpec = struct {
    id: []const u8,
    out_path: []const u8,
    tokens: []u32,
};

fn parseCasesTsv(gpa: std.mem.Allocator, text: []const u8) ![]CaseSpec {
    var cases: std.ArrayList(CaseSpec) = .empty;
    errdefer {
        for (cases.items) |c| gpa.free(c.tokens);
        cases.deinit(gpa);
    }

    var lines = std.mem.splitScalar(u8, text, '\n');
    while (lines.next()) |raw_line| {
        const line = std.mem.trim(u8, raw_line, " \t\r");
        if (line.len == 0) continue;

        var fields = std.mem.splitScalar(u8, line, '\t');
        const cid = fields.next() orelse return error.MalformedCasesTsv;
        const out_path = fields.next() orelse return error.MalformedCasesTsv;
        const tok_str = fields.next() orelse return error.MalformedCasesTsv;

        var toks: std.ArrayList(u32) = .empty;
        errdefer toks.deinit(gpa);
        var tok_it = std.mem.splitScalar(u8, tok_str, ',');
        while (tok_it.next()) |tok_raw| {
            const t = std.mem.trim(u8, tok_raw, " \t\r");
            if (t.len == 0) continue;
            try toks.append(gpa, try std.fmt.parseInt(u32, t, 10));
        }
        if (toks.items.len == 0) return error.EmptyCaseTokens;

        try cases.append(gpa, .{
            .id = cid,
            .out_path = out_path,
            .tokens = try toks.toOwnedSlice(gpa),
        });
    }
    if (cases.items.len == 0) return error.NoCasesProvided;
    return try cases.toOwnedSlice(gpa);
}

fn convertToF32Le(kind: hip.ops.Kind, raw_bytes: []const u8, f32_out: []u8, count: usize) void {
    switch (kind) {
        .f32 => {
            @memcpy(f32_out[0 .. count * 4], raw_bytes[0 .. count * 4]);
        },
        .bf16 => {
            for (0..count) |idx| {
                const bits16 = std.mem.readInt(u16, raw_bytes[idx * 2 ..][0..2], .little);
                const bits32: u32 = @as(u32, bits16) << 16;
                std.mem.writeInt(u32, f32_out[idx * 4 ..][0..4], bits32, .little);
            }
        },
        .f16 => {
            for (0..count) |idx| {
                const bits16 = std.mem.readInt(u16, raw_bytes[idx * 2 ..][0..2], .little);
                const val_f16: f16 = @bitCast(bits16);
                const val_f32: f32 = @floatCast(val_f16);
                std.mem.writeInt(u32, f32_out[idx * 4 ..][0..4], @bitCast(val_f32), .little);
            }
        },
    }
}

fn run(gpa: std.mem.Allocator, io: std.Io, a: Args) !void {
    const tsv_text = try std.Io.Dir.cwd().readFileAlloc(io, a.cases_spec, gpa, .limited(64 << 20));
    defer gpa.free(tsv_text);
    const cases = try parseCasesTsv(gpa, tsv_text);
    defer {
        for (cases) |c| gpa.free(c.tokens);
        gpa.free(cases);
    }

    var max_len: usize = 0;
    for (cases) |c| max_len = @max(max_len, c.tokens.len);
    const cap = @max(a.capacity, max_len + 64);

    var notes: hip.Policy.Notes = .{};
    const policy = try hip.Policy.resolve(a.policy, .current, &notes);

    const t0 = nowNs(io);
    const e = try fx.engine.Engine.open(gpa, io, a.model_dir, .{
        .device = 0,
        .rank = 0,
        .world = 1,
        .group = null,
        .policy = policy,
        .capacity = cap,
        .chunk = a.chunk,
    });
    defer e.deinit();

    const load_s = @as(f64, @floatFromInt(nowNs(io) - t0)) / 1e9;
    const vram_gib = @as(f64, @floatFromInt(hip.usage(false).device)) / @as(f64, 1 << 30);
    std.debug.print(
        "tensorfold_hip_dump_logits: loaded in {d:.2}s, vram={d:.2} GiB, vocab={d}, capacity={d}, chunk={d}\n",
        .{ load_s, vram_gib, e.cfg.vocab, cap, e.o.chunk },
    );

    const vocab = e.cfg.vocab;
    const hidden = e.model_().dims.hidden;
    const sub_cap = @min(a.sub_chunk, e.o.chunk);
    const raw_buf = try gpa.alloc(u8, sub_cap * vocab * 4);
    defer gpa.free(raw_buf);
    const f32_buf = try gpa.alloc(u8, sub_cap * vocab * 4);
    defer gpa.free(f32_buf);

    const cwd = std.Io.Dir.cwd();
    for (cases) |cs| {
        const ct0 = nowNs(io);
        var c = try e.lease(0);
        defer e.unlease(c);

        const out_f = try cwd.createFile(io, cs.out_path, .{ .truncate = true });
        defer out_f.close(io);

        var written: u64 = 0;
        var at: usize = 0;
        while (at < cs.tokens.len) {
            const n = @min(e.o.chunk, cs.tokens.len - at);
            const out = try e.prompt(&c, cs.tokens[at..][0..n]);

            var sub_off: usize = 0;
            while (sub_off < n) {
                const sub_n = @min(sub_cap, n - sub_off);
                const mark = e.arena.mark();
                defer e.arena.release(mark);

                const sub_mixed = fx.forward.at(out.mixed, sub_off * hidden);
                const y = try e.logits(e.ops(&e.arena), sub_mixed, sub_n);
                try e.stream.synchronize();

                const elem_count = sub_n * vocab;
                const raw_len = elem_count * y.kind.size();
                try hip.runtime.check(e.driver.api.hipMemcpyDtoH(raw_buf.ptr, @ptrFromInt(y.ptr), raw_len));

                const f32_len = elem_count * 4;
                convertToF32Le(y.kind, raw_buf[0..raw_len], f32_buf[0..f32_len], elem_count);
                try out_f.writePositionalAll(io, f32_buf[0..f32_len], written);
                written += f32_len;
                sub_off += sub_n;
            }
            at += n;
        }
        const dt_s = @as(f64, @floatFromInt(nowNs(io) - ct0)) / 1e9;
        std.debug.print(
            "tensorfold_hip_dump_logits: case={s} rows={d} bytes={d} elapsed={d:.2}s\n",
            .{ cs.id, cs.tokens.len, written, dt_s },
        );
    }
}

pub fn main(init: std.process.Init) !u8 {
    const args = try init.minimal.args.toSlice(init.arena.allocator());
    const a = parseArgs(args[1..]) catch |err| {
        std.debug.print("error: {t}\n{s}", .{ err, usage });
        return 2;
    };
    if (a.help) {
        std.debug.print("{s}", .{usage});
        return 0;
    }
    run(init.gpa, init.io, a) catch |err| {
        std.debug.print("FAIL {t}\n", .{err});
        if (@errorReturnTrace()) |t| std.debug.dumpErrorReturnTrace(t);
        return 1;
    };
    return 0;
}
