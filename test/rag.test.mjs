import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chunkDocument } from "../src/chunker.mjs";
import { searchChunksBm25 } from "../src/retriever.mjs";

const sampleDoc = fs.readFileSync(path.resolve("examples/sample-doc.md"), "utf8");

test("markdown strategy preserves code fences and attaches section headings", () => {
  const chunks = chunkDocument(sampleDoc, "markdown", { chunkSize: 320 });
  const brokenFenceWarnings = chunks.flatMap((c) => c.warnings).filter((w) => w.includes("code fence"));
  assert.equal(brokenFenceWarnings.length, 0);
  assert.ok(chunks.some((c) => c.heading === "Rate Limits and Retry Policy"));
});

test("fixed chunking flags broken code fence when slicing through code block", () => {
  const chunks = chunkDocument(sampleDoc, "fixed", { chunkSize: 220, overlap: 20 });
  const allWarnings = chunks.flatMap((c) => c.warnings);
  assert.ok(allWarnings.some((w) => w.includes("code fence")));
});

test("BM25 retriever matches both English and Arabic queries accurately", () => {
  const chunks = chunkDocument(sampleDoc, "markdown", { chunkSize: 450 });

  const enHits = searchChunksBm25(chunks, "rate limit retry backoff");
  assert.ok(enHits.length >= 1);
  assert.equal(enHits[0].heading, "Rate Limits and Retry Policy");

  const arHits = searchChunksBm25(chunks, "استرداد الفاتورة");
  assert.ok(arHits.length >= 1);
  assert.ok(arHits[0].heading.includes("Arabic Billing Policy"));
});
