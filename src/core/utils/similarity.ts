export function dotProduct(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) return 0;
  return vecA.reduce((sum, a, idx) => sum + a * vecB[idx], 0);
}

export function norm(vec: number[]): number {
  return Math.sqrt(vec.reduce((sum, a) => sum + a * a, 0));
}

export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  const dot = dotProduct(vecA, vecB);
  const normA = norm(vecA);
  const normB = norm(vecB);
  if (normA === 0 || normB === 0) return 0;
  return dot / (normA * normB);
}
