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
const outDir = path.join(repoRoot, "sdk", "typescript", "generated");
const specPath = spawnSync(process.execPath, [prepareScript], { encoding: "utf8" });

if (specPath.status !== 0) process.exit(specPath.status ?? 1);
const spec = specPath.stdout.trim();

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(repoRoot, "sdk", "typescript"), { recursive: true });

// Use a pinned generator-cli version for reproducibility.
const generatorCliVersion = "2.28.2";

// Run npm's JS entrypoint directly. Windows cannot spawn the npx.cmd shim.
const npm = process.env.npm_execpath;
run(npm ? process.execPath : "npx", [
  ...(npm ? [npm, "exec", "--yes", "--"] : ["--yes"]),
  `@openapitools/openapi-generator-cli@${generatorCliVersion}`,
  "generate",
  "-g",
  "typescript-fetch",
  "-i",
  spec,
  "-o",
  outDir,
  "--additional-properties=supportsES6=true,typescriptThreePlus=true,modelPropertyNaming=original,enumPropertyNaming=original,useSingleRequestParameter=true",
  "--global-property=apiTests=false,modelTests=false,modelDocs=false,apiDocs=false"
]);
