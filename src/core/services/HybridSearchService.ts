import { EmbeddingVector, RetrievedChunk } from '../types/embedding';
import { VectorStoreService } from './VectorStoreService';

/**
 * Combined result from hybrid search containing individual signal scores.
 */
export interface HybridSearchResult {
  chunkId: string;
  documentId: string;
  text: string;
  vectorScore: number;
  keywordScore: number;
  hybridScore: number;
}

// --------------------------------------------------------------------------
// Configuration
// --------------------------------------------------------------------------

/** Maximum candidates from vector search before hybrid re-ranking. */
const VECTOR_CANDIDATE_LIMIT = 20;

/** Top results to return after hybrid ranking. */
const HYBRID_RESULT_LIMIT = 10;

/** Weight given to semantic (vector) score in the final hybrid score. */
const VECTOR_WEIGHT = 0.7;

/** Weight given to keyword score in the final hybrid score. */
const KEYWORD_WEIGHT = 0.3;

/** Common English stop words excluded from keyword extraction. */
const STOP_WORDS = new Set([
  'the', 'is', 'are', 'a', 'an', 'of', 'and', 'to', 'in', 'for',
  'on', 'at', 'with', 'by', 'from', 'be', 'was', 'were', 'that',
  'this', 'it', 'as', 'or', 'not', 'but', 'what', 'how', 'does',
]);

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

/**
 * Normalizes a text string to lowercase and strips non-alphanumeric characters.
 */
function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
}

/**
 * Tokenizes and removes stop words from a string.
 * Returns a deduplicated keyword Set.
 */
function extractKeywords(text: string): Set<string> {
  const tokens = normalizeText(text).split(/\s+/).filter(t => t.length > 1);
  const keywords = new Set<string>();
  for (const token of tokens) {
    if (!STOP_WORDS.has(token)) {
      keywords.add(token);
    }
  }
  return keywords;
}

/**
 * Scores a chunk text against a set of query keywords.
 * Score = matched keyword count / total keyword count (0–1).
 */
function computeKeywordScore(chunkText: string, queryKeywords: Set<string>): number {
  if (queryKeywords.size === 0) return 0;
  const chunkNorm = normalizeText(chunkText);
  let matched = 0;
  for (const kw of queryKeywords) {
    // Simple substring scan — fast and mobile-safe.
    if (chunkNorm.includes(kw)) {
      matched++;
    }
  }
  return matched / queryKeywords.size;
}

// --------------------------------------------------------------------------
// HybridSearchService
// --------------------------------------------------------------------------

export class HybridSearchService {
  constructor(private vectorStore: VectorStoreService) {}

  /**
   * Performs hybrid retrieval by combining semantic vector search with
   * lightweight keyword scoring and merging via weighted re-ranking.
   *
   * @param question      Raw user question string.
   * @param queryVector   Pre-computed embedding vector for the question.
   * @returns             Top-ranked hybrid search results.
   */
  async search(question: string, queryVector: EmbeddingVector, docId?: string): Promise<HybridSearchResult[]> {
    // ----- Stage 1: Semantic vector search -----
    const vectorCandidates: RetrievedChunk[] = await this.vectorStore.search(
      queryVector,
      VECTOR_CANDIDATE_LIMIT,
      docId,
    );

    if (vectorCandidates.length === 0) {
      return [];
    }

    // ----- Stage 2: Keyword scoring on vector candidates -----
    // We only score chunks that already passed vector selection — this avoids
    // scanning the entire store and keeps workload O(VECTOR_CANDIDATE_LIMIT).
    const queryKeywords = extractKeywords(question);

    // Normalize vector scores to [0, 1] using the max score in this batch.
    const maxVectorScore = vectorCandidates.reduce(
      (max, c) => Math.max(max, c.score),
      0,
    );
    const normalizeVector = (score: number): number =>
      maxVectorScore > 0 ? score / maxVectorScore : 0;

    // ----- Stage 3: Build hybrid result list -----
    const hybridResults: HybridSearchResult[] = vectorCandidates.map(chunk => {
      const vectorScore = normalizeVector(chunk.score);
      const keywordScore = computeKeywordScore(chunk.text, queryKeywords);
      const hybridScore = VECTOR_WEIGHT * vectorScore + KEYWORD_WEIGHT * keywordScore;

      return {
        chunkId: chunk.chunkId,
        documentId: chunk.documentId,
        text: chunk.text,
        vectorScore,
        keywordScore,
        hybridScore,
      };
    });

    // ----- Stage 4: Sort descending by hybrid score -----
    hybridResults.sort((a, b) => b.hybridScore - a.hybridScore);

    // ----- Stage 5: Return top N results -----
    return hybridResults.slice(0, HYBRID_RESULT_LIMIT);
  }
}
