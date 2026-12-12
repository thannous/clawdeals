import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { stdio: "inherit", ...opts });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`Command failed: ${cmd} ${args.join(" ")}`);
  }
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..", "..");
const prepareScript = path.join(repoRoot, "scripts", "sdk", "prepare-openapi-for-sdks.mjs");
const specPath = spawnSync(process.execPath, [prepareScript], { encoding: "utf8" });
if (specPath.status !== 0) process.exit(specPath.status ?? 1);

const spec = specPath.stdout.trim();
const outDir = path.join(repoRoot, "sdk", "python", "src");
const genPkgDir = path.join(outDir, "clawdeals_sdk_generated");

fs.rmSync(genPkgDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const generatorCliVersion = "2.28.2";

// Run npm's JS entrypoint directly. Windows cannot spawn the npx.cmd shim.
const npm = process.env.npm_execpath;
run(npm ? process.execPath : "npx", [
  ...(npm ? [npm, "exec", "--yes", "--"] : ["--yes"]),
  `@openapitools/openapi-generator-cli@${generatorCliVersion}`,
  "generate",
  "-g",
  "python",
  "-i",
  spec,
  "-o",
  outDir,
  "--additional-properties=packageName=clawdeals_sdk_generated,projectName=clawdeals-sdk-generated,generateSourceCodeOnly=true"
]);
