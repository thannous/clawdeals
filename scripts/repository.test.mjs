import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { posix as path } from "node:path";
import { test } from "node:test";

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const tracked = new Set(files);
const read = file => readFileSync(file, "utf8");

test("generated builds and private QA evidence stay out of Git", () => {
  assert.deepEqual(files.filter(file =>
    /(^|\/)(?:\.next|\.open-next|coverage|test-results|playwright-report|\.e2e)\//.test(file)), []);
});

test("journeys are discoverable by the intended runner", () => {
  assert.deepEqual(files.filter(file =>
    (/\.e2e\.ts$/.test(file) && !file.startsWith("e2e/testerarmy/")) ||
    (file.startsWith("e2e/") && /\.spec\.ts$/.test(file) && !/^e2e\/(ui|integration)\//.test(file))), []);
});

test("relative documentation links resolve to tracked paths, including on case-sensitive hosts", () => {
  const failures = [];
  for (const file of files.filter(f => f.endsWith(".md"))) {
    const markdown = read(file).replace(/^```[^\n]*\n[\s\S]*?^```/gm, "");
    for (const [, href] of markdown.matchAll(/\[[^\]\n]*\]\(<?([^\s)>]+)>?\)/g)) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(href)) continue;
      const [relative, fragment] = href.split("#");
      const target = relative ? path.join(path.dirname(file), decodeURIComponent(relative.split("?")[0])) : file;
      if (!tracked.has(target)) {
        const prefix = target.endsWith("/") ? target : target + "/";
        if (!files.some(f => f.startsWith(prefix))) failures.push(file + " -> " + href);
      } else if (fragment && target.endsWith(".md")) {
        const headings = [...read(target).matchAll(/^#+\s+(.+)$/gm)].map(([, heading]) =>
          heading.trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, "").replaceAll(" ", "-"));
        if (!headings.includes(decodeURIComponent(fragment))) failures.push(file + " -> " + href);
      }
    }
  }
  assert.deepEqual(failures, []);
});
