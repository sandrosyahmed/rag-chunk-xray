export function estimateTokens(text) {
  if (!text) return 0;
  // Approximate BPE tokens: ~4 chars per token for Latin, ~2.5 chars for Arabic/CJK
  const nonAscii = (text.match(/[^\x00-\x7F]/g) || []).length;
  const ascii = text.length - nonAscii;
  return Math.max(1, Math.ceil(ascii / 4 + nonAscii / 2.5));
}

export function diagnoseChunk(chunkText, maxChars) {
  const warnings = [];
  const fenceCount = (chunkText.match(/```/g) || []).length;
  if (fenceCount % 2 !== 0) {
    warnings.push("Broken Markdown code fence (unclosed ```)");
  }
  if (chunkText.trim().length < Math.min(60, maxChars * 0.15)) {
    warnings.push("Tiny orphan chunk");
  }
  if (chunkText.length > maxChars * 1.35) {
    warnings.push("Oversized chunk (>135% target)");
  }
  return warnings;
}

function finalizeChunks(rawChunks, maxChars) {
  return rawChunks
    .map((item, idx) => {
      const text = typeof item === "string" ? item : item.text;
      const heading = typeof item === "string" ? null : item.heading ?? null;
      return {
        index: idx,
        heading,
        text,
        chars: text.length,
        tokens: estimateTokens(text),
        warnings: diagnoseChunk(text, maxChars),
      };
    })
    .filter((c) => c.text.trim().length > 0);
}

export function chunkFixed(text, { chunkSize = 400, overlap = 60 } = {}) {
  const safeOverlap = Math.min(overlap, Math.max(0, chunkSize - 20));
  const step = Math.max(1, chunkSize - safeOverlap);
  const chunks = [];
  for (let i = 0; i < text.length; i += step) {
    chunks.push(text.slice(i, i + chunkSize));
    if (i + chunkSize >= text.length) break;
  }
  return finalizeChunks(chunks, chunkSize);
}

export function chunkRecursive(text, { chunkSize = 400, overlap = 60 } = {}) {
  const separators = ["\n\n", "\n", ". ", "؟ ", "! ", " "];

  function splitBlock(block, sepIdx) {
    if (block.length <= chunkSize || sepIdx >= separators.length) {
      return [block];
    }
    const sep = separators[sepIdx];
    const parts = block.split(sep);
    if (parts.length === 1) return splitBlock(block, sepIdx + 1);

    const merged = [];
    let current = "";
    for (const part of parts) {
      const candidate = current ? `${current}${sep}${part}` : part;
      if (candidate.length <= chunkSize) {
        current = candidate;
      } else {
        if (current) merged.push(current);
        if (part.length > chunkSize) {
          merged.push(...splitBlock(part, sepIdx + 1));
          current = "";
        } else {
          current = part;
        }
      }
    }
    if (current) merged.push(current);
    return merged;
  }

  const baseChunks = splitBlock(text.trim(), 0);
  const withOverlap = baseChunks.map((chunk, idx) => {
    if (idx === 0 || overlap <= 0) return chunk;
    const prevTail = baseChunks[idx - 1].slice(-overlap).trim();
    return prevTail ? `${prevTail}\n${chunk}` : chunk;
  });

  return finalizeChunks(withOverlap, chunkSize);
}

export function chunkMarkdown(text, { chunkSize = 450, overlap = 0 } = {}) {
  const lines = text.split(/\r?\n/);
  const sections = [];
  let currentHeading = "Introduction";
  let buffer = [];
  let inFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      buffer.push(line);
      continue;
    }
    if (!inFence && /^#{1,3}\s+/.test(line)) {
      if (buffer.length > 0) {
        sections.push({ heading: currentHeading, text: buffer.join("\n").trim() });
      }
      currentHeading = line.replace(/^#{1,3}\s+/, "").trim();
      buffer = [line];
    } else {
      buffer.push(line);
    }
  }
  if (buffer.length > 0) {
    sections.push({ heading: currentHeading, text: buffer.join("\n").trim() });
  }

  const chunks = [];
  for (const sec of sections) {
    if (sec.text.length <= chunkSize || sec.text.includes("```")) {
      chunks.push(sec);
    } else {
      const sub = chunkRecursive(sec.text, { chunkSize, overlap });
      for (const s of sub) {
        chunks.push({ heading: sec.heading, text: s.text });
      }
    }
  }

  return finalizeChunks(chunks, chunkSize);
}

export function chunkDocument(text, strategy = "markdown", options = {}) {
  if (strategy === "fixed") return chunkFixed(text, options);
  if (strategy === "recursive") return chunkRecursive(text, options);
  return chunkMarkdown(text, options);
}
