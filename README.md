# rag-chunk-xray

**Visual RAG Chunking & Retrieval Debugger for Markdown, Code, and Bilingual (English/Arabic) Documents.**

**Live Visual Debugger:** [sandrosyahmed.github.io/rag-chunk-xray](https://sandrosyahmed.github.io/rag-chunk-xray/)

## Why This Matters in 2027

Most production RAG pipelines fail not because of the LLM, but because naive chunking slices code blocks, Markdown tables, or bilingual sections mid-thought—causing retrieval to miss the right context. `rag-chunk-xray` lets you inspect exact chunk boundaries, detect broken code fences or orphan chunks, and test live BM25 retrieval hits across **Fixed**, **Recursive**, and **Markdown-Aware** strategies.

## Features

- **3 Chunking Strategies:** `fixed`, `recursive`, and `markdown` (heading + code-fence aware with section metadata)
- **Chunk Quality Diagnostics:** Flags unclosed code fences, tiny orphan chunks, and oversized chunks
- **Unicode BM25 Retrieval Tester:** Works seamlessly on English, code identifiers, and Arabic text
- **Zero-Dependency CLI + ESM Library + Interactive Browser X-Ray UI**

## Quick Start

```bash
# Compare strategies & test a retrieval query in the terminal
npm run demo

# Run unit tests
npm test
```

## License

MIT
