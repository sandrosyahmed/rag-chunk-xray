#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { chunkDocument } from "../src/chunker.mjs";
import { searchChunksBm25 } from "../src/retriever.mjs";

const args = process.argv.slice(2);
if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
  console.log(`rag-chunk-xray — Compare RAG chunking strategies & test BM25 retrieval

Usage:
  rag-chunk-xray <file.md> [--size 400] [--overlap 60] [--query "search text"]
`);
  process.exit(0);
}

const getFlag = (name, fallback) => {
  const idx = args.indexOf(name);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

const chunkSize = Number(getFlag("--size", "400"));
const overlap = Number(getFlag("--overlap", "60"));
const query = getFlag("--query", "");
const filePath = args.find((a) => !a.startsWith("-"));

const content = fs.readFileSync(path.resolve(process.cwd(), filePath), "utf8");

console.log(`\nRAG Chunk X-Ray — ${filePath} (size=${chunkSize}, overlap=${overlap})`);
console.log("==============================================================");

for (const strategy of ["fixed", "recursive", "markdown"]) {
  const chunks = chunkDocument(content, strategy, { chunkSize, overlap });
  const warnings = chunks.reduce((sum, c) => sum + c.warnings.length, 0);
  const avgTokens = Math.round(
    chunks.reduce((sum, c) => sum + c.tokens, 0) / Math.max(1, chunks.length),
  );
  console.log(
    `\n[${strategy.toUpperCase()}] ${chunks.length} chunks | avg ~${avgTokens} tokens | ${warnings} warning(s)`,
  );
  if (query) {
    const hits = searchChunksBm25(chunks, query, { topK: 2 });
    if (hits.length === 0) {
      console.log("  No BM25 matches found.");
    } else {
      for (const h of hits) {
        console.log(
          `  Hit #${h.chunkIndex} (score ${h.score}, terms: ${h.matchedTerms.join(", ")}) -> ${h.preview}...`,
        );
      }
    }
  }
}
console.log("");
