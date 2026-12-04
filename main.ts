// One-line excuse entry for "The Worst Excuse for Replying k to a
// Three-Paragraph Message".
//
// This is a small Node program using only the standard library. It keeps
// the entry — a single original one-line excuse — as a string constant,
// runs a few sanity checks on it, writes it to entry.txt inside the
// directory named by MAKEFUN_OUTPUT_DIR (or /output when that variable is
// unset), and then reads the file back to make sure the bytes on disk are
// exactly the excuse, nothing added and nothing lost.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { join } from "node:path";

const excuseLine =
  "Sorry — my phone autocorrected your three paragraphs into a single letter, and I decided to respect its editorial judgment.";

const MAX_LINE_CHARS = 280;
const MAX_LINE_BYTES = MAX_LINE_CHARS * 4;

function abort(reason: string): never {
  console.error("entry rejected:", reason);
  process.exit(1);
}

function checkExcuse(line: string): { chars: number; bytes: number } {
  if (line.trim() === "") {
    abort("the excuse line is blank");
  }

  if (line.includes("\n") || line.includes("\r")) {
    abort("the excuse must fit on one line");
  }

  const chars = Array.from(line).length;
  if (chars < 1 || chars > MAX_LINE_CHARS) {
    abort(`the excuse is ${chars} characters; the limit is 1-${MAX_LINE_CHARS}`);
  }

  const bytes = Buffer.byteLength(line, "utf8");
  if (bytes > MAX_LINE_BYTES) {
    abort(`the excuse is ${bytes} bytes; the UTF-8 cap is ${MAX_LINE_BYTES}`);
  }

  // Word-count sanity check: a one-line excuse should be a real sentence,
  // not a single word and not a rambling paragraph. Count only tokens that
  // contain a letter, so a standalone em dash does not inflate the count.
  const words = line
    .split(/\s+/)
    .filter((token) => /[A-Za-z]/.test(token)).length;
  if (words < 5 || words > 40) {
    abort(`the excuse has ${words} words; a one-line excuse needs 5-40`);
  }

  return { chars, bytes };
}

function main(): void {
  const { chars, bytes } = checkExcuse(excuseLine);

  const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true });
  }

  const targetPath = join(targetDir, "entry.txt");

  // Write the excuse exactly as it stands — no trailing newline, no extra
  // whitespace, so the file content is the excuse and only the excuse.
  writeFileSync(targetPath, excuseLine, { encoding: "utf8" });

  // Read the file back and compare byte for byte against the excuse. Doing
  // the comparison on raw buffers catches encoding drift that a decoded
  // string comparison would silently smooth over.
  const onDisk = readFileSync(targetPath);
  const wanted = Buffer.from(excuseLine, "utf8");

  if (onDisk.length !== wanted.length || !onDisk.equals(wanted)) {
    abort("entry.txt on disk does not match the excuse byte-for-byte");
  }

  if (onDisk.includes(0x0a) || onDisk.includes(0x0d)) {
    abort("entry.txt contains a newline byte");
  }

  console.log(
    `entry.txt written to ${targetDir} (${chars} characters, ${bytes} bytes, verified byte-for-byte)`,
  );
}

main();
