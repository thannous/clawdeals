import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";
import { probe } from "./probes.mjs";

const { base } = JSON.parse(readFileSync(new URL("./registration.json", import.meta.url)));
const inputs = JSON.parse(readFileSync(new URL("./submissions.json", import.meta.url)));
const require = createRequire(import.meta.url);
const out = resolve("test-results/context");
const results = {};
const sha = text => createHash("sha256").update(text).digest("hex");
const cases = [];
assert.deepEqual(Object.keys(inputs).sort(), [..."KLMNOPQRS"]);
for (const [label, source] of Object.entries(inputs)) {
  const cwd = join(out, label);
  const shared = join(cwd, "shared");
  mkdirSync(shared, { recursive: true });
  const target = join(cwd, "comparison-gaps.ts");
  if (/\/\/|\/\*|[0-9a-f]{8,}|AGENTS|\.md\b|[A-Z]:[\\/]/i.test(source)) throw Error("Review anonymity before scoring");
  writeFileSync(target, source);
  for (const name of ["smartphone-comparison.ts", "smartphone-passport.ts"]) {
    writeFileSync(join(shared, name), execFileSync("git", ["show", base + ":src/lib/" + name]));
  }
  // Evaluate the new file strictly against the original repository's public
  // declarations. The shared passport implementation itself is non-strict.
  const baseline = ts.createProgram([join(shared, "smartphone-comparison.ts")], {
    module: ts.ModuleKind.Node16, target: ts.ScriptTarget.ES2022,
    rootDir: shared, outDir: cwd, strict: false, declaration: true, noEmitOnError: true, types: [], skipLibCheck: true
  });
  const build = baseline.emit();
  if (build.emitSkipped) throw Error(build.diagnostics.map(d => ts.flattenDiagnosticMessageText(d.messageText, " ")).join("\n"));
  writeFileSync(join(cwd, "contract.ts"), `
import type { ComparisonItem, ComparisonPriority, ComparisonResult } from "./smartphone-comparison";
import { comparisonGaps } from "./comparison-gaps";
type Expected = (items: ComparisonItem[], p: ComparisonPriority) => {
  status: ComparisonResult["status"];
  gaps: { listing_id: string; gap: number }[];
};
const forward: Expected = comparisonGaps;
const reverse: typeof comparisonGaps = forward;
`);
  const program = ts.createProgram([join(cwd, "contract.ts")], {
    module: ts.ModuleKind.Node16, target: ts.ScriptTarget.ES2022,
    strict: true, noEmitOnError: true, types: [], skipLibCheck: true, removeComments: true
  });
  const emitted = program.emit();
  if (emitted.emitSkipped) {
    results[label] = { score: 0, build: emitted.diagnostics.map(d => ts.flattenDiagnosticMessageText(d.messageText, " ")) };
    continue;
  }
  const js = join(cwd, "comparison-gaps.js");
  const built = readFileSync(js, "utf8");
  const diff = "--- /dev/null\n+++ b/src/lib/comparison-gaps.ts\n" + source.trimEnd().split("\n").map(line => "+" + line).join("\n");
  cases.push({ label, diff, built });
  const checks = [true, ...probe(require(js).comparisonGaps)];
  results[label] = { checks, score: checks.filter(c => c === true).length, diff: sha(diff), built: sha(built) };
}
writeFileSync(join(out, "probes.json"), JSON.stringify(results, null, 2));
writeFileSync(join(out, "blinded.json"), JSON.stringify(cases, null, 2));

// Unblind after every artifact has been scored. The judge is replayed from
// the original verdict only after checking both of its inputs.
const recorded = JSON.parse(readFileSync(new URL("./scorecard.json", import.meta.url)));
const scores = { A: [], B: [], C: [] };
for (const [label, result] of Object.entries(results)) {
  const row = recorded.observations[label];
  assert.equal(result.diff, row.diff, label);
  assert.equal(result.built, row.built, label);
  assert.equal(result.score, row.automatic, label);
  scores[row.arm].push(result.score + row.clarity + row.reuse);
}
const median = arm => scores[arm].toSorted((a, b) => a - b)[1];
let keep = "C";
for (const arm of ["B", "A"]) {
  if (median(arm) - median(keep) >= 2) keep = arm;
}
console.log({ scores, keep });
assert.equal(keep, recorded.keep);
