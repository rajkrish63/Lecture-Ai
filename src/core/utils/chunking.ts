export interface ChunkOptions {
  size: number;
  overlap: number;
}

export function chunkText(text: string, options: ChunkOptions): string[] {
  const { size, overlap } = options;
  if (!text || size <= 0) return [];

  const chunks: string[] = [];
  let index = 0;

  while (index < text.length) {
    let end = index + size;
    if (end < text.length) {
      // Attempt to end on sentence or paragraph boundary to preserve semantic coherence
      const remaining = text.substring(end, end + 100);
      const nextBreak = remaining.indexOf('\n\n');
      if (nextBreak !== -1) {
        end += nextBreak + 2;
      } else {
        const nextSentence = remaining.indexOf('. ');
        if (nextSentence !== -1) {
          end += nextSentence + 2;
        }
      }
    }

    const chunk = text.substring(index, end).trim();
    if (chunk) chunks.push(chunk);
    // Stop here, otherwise the overlap alone would be emitted as an extra chunk
    if (end >= text.length) break;
    index = end - overlap;
  }

  return chunks;
}
