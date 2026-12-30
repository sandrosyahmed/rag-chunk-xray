export function tokenize(text) {
  if (!text) return [];
  const normalized = text
    .toLowerCase()
    // Normalize Arabic diacritics and common letter variants
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");

  return normalized.match(/[\p{L}\p{N}_]+/gu) ?? [];
}

export function searchChunksBm25(chunks, query, { topK = 3, k1 = 1.5, b = 0.75 } = {}) {
  const queryTerms = [...new Set(tokenize(query))];
  if (queryTerms.length === 0 || chunks.length === 0) return [];

  const docs = chunks.map((chunk) => ({
    chunk,
    tokens: tokenize(chunk.text),
  }));

  const avgDocLen =
    docs.reduce((sum, d) => sum + d.tokens.length, 0) / Math.max(1, docs.length);

  const docFreq = new Map();
  for (const term of queryTerms) {
    let df = 0;
    for (const d of docs) {
      if (d.tokens.includes(term)) df += 1;
    }
    docFreq.set(term, df);
  }

  const N = docs.length;
  const scored = docs.map(({ chunk, tokens }) => {
    const tfMap = new Map();
    for (const t of tokens) tfMap.set(t, (tfMap.get(t) ?? 0) + 1);

    let score = 0;
    const matchedTerms = [];
    for (const term of queryTerms) {
      const tf = tfMap.get(term) ?? 0;
      if (tf === 0) continue;
      matchedTerms.push(term);
      const df = docFreq.get(term) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const denom = tf + k1 * (1 - b + b * (tokens.length / Math.max(1, avgDocLen)));
      score += idf * ((tf * (k1 + 1)) / denom);
    }

    return {
      chunkIndex: chunk.index,
      heading: chunk.heading,
      score: Number(score.toFixed(3)),
      matchedTerms,
      preview: chunk.text.slice(0, 140).replace(/\s+/g, " "),
    };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
