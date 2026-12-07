// Text retrieval for the cabinet: TF-IDF vectors + cosine similarity, then the k nearest notes (KNN).

// Latin words, plus Hangul character bigrams: Korean attaches particles to words ("회의는", "회의를"),
// so bigrams let "회의" match both without a morphological analyzer.
export function tokenize(text) {
  const out = [];
  for (const w of String(text).toLowerCase().match(/[a-z0-9]+|[가-힣]+/g) ?? []) {
    if (/^[a-z0-9]/.test(w)) {
      if (w.length > 1) out.push(w);
    } else if (w.length === 1) out.push(w);
    else for (let i = 0; i < w.length - 1; i++) out.push(w.slice(i, i + 2));
  }
  return out;
}

export function cosine(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [w, x] of a) {
    na += x * x;
    dot += x * (b.get(w) ?? 0);
  }
  for (const x of b.values()) nb += x * x;
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

// Every doc with its similarity to the query, best first (ties keep the original order).
export function rank(query, docs) {
  const toks = docs.map(tokenize);
  const df = new Map();
  toks.forEach((ts) => new Set(ts).forEach((w) => df.set(w, (df.get(w) ?? 0) + 1)));
  const idf = (w) => Math.log((1 + docs.length) / (1 + (df.get(w) ?? 0))) + 1; // smoothed IDF
  const vec = (ts) => {
    const v = new Map();
    ts.forEach((w) => v.set(w, (v.get(w) ?? 0) + 1));
    for (const [w, c] of v) v.set(w, (c / ts.length) * idf(w));
    return v;
  };
  const q = vec(tokenize(query));
  return toks.map((ts, index) => ({ index, score: cosine(q, vec(ts)) })).sort((a, b) => b.score - a.score || a.index - b.index);
}
