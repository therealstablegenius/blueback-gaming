// Read-only Node adapter: no dependencies, no network, no game edits.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { inspectPack } from "./verify-pck.mjs";

const arg = process.argv[2];
if (!arg) {
  console.error("Usage: node audit-pck.mjs <Godot 4.3 unencrypted PCK v2 file>");
  process.exitCode = 2;
} else {
  const bytes = readFileSync(arg);
  const hash = data => createHash("md5").update(data).digest("hex");
  try {
    const report = inspectPack(bytes, hash);
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
