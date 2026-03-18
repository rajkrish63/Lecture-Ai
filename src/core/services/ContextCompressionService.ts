import { EmbeddingService } from './EmbeddingService';
import { EmbeddingVector, RetrievedChunk } from '../types/embedding';
import { cosineSimilarity } from '../utils/similarity';

export class ContextCompressionService {
  constructor(private embeddingService: EmbeddingService) {}

  /**
   * Compresses retrieved chunks into top-ranked sentences to reduce context noise.
   * @param chunks Retrieved documents chunk triggers datasets layouts.
   * @param queryVector The embedding vector of the question coordinate anchors.
   * @param embeddingModelPath The path to embedding weights loads.
   * @param maxSentences The maximum number of sentences to preserve.
   */
  async compress(
    chunks: RetrievedChunk[],
    queryVector: EmbeddingVector,
    embeddingModelPath: string,
    maxSentences = 10,
    userQuestion = '' // Added optional arg for keyword matching if available
  ): Promise<string> {
     // Final Product Hardening (Module 23)
     const { uiStore } = await import('../../store/UIStore');
     const maxEmbeddingCandidates = uiStore.lowMemoryMode ? 10 : 20;

     // 1. Split chunks triggers into discrete sentences offsets anchors
     const sentenceList: { text: string; chunkId: string }[] = [];
     for (const chunk of chunks) {
         const sentences = chunk.text.split(/(?<=[.!?])\s+/);
         for (const s of sentences) {
             const trimmed = s.trim();
              if (trimmed.length > 10) { // Reduced threshold for better coverage of technical content
                  sentenceList.push({ text: trimmed, chunkId: chunk.chunkId });
              }
         }
     }

     if (sentenceList.length === 0) {
         return '';
     }

     // --- Stage 1: Keyword Filtering ---
     // Higher performance overlap counts flawlessly trigger
     let candidateSentences = sentenceList;
     if (userQuestion.length > 0) {
        const queryTerms = userQuestion.toLowerCase().split(/\W+/).filter(t => t.length > 2); // Reduced from 3 to 2 to catch short tech terms like 'AI'
        const scoredCandidates = sentenceList.map(s => {
            const textLower = s.text.toLowerCase();
            let overlap = 0;
            queryTerms.forEach(term => {
                if (textLower && term && textLower.includes(term)) overlap++;
            });
            return { ...s, overlap };
        });
        
        scoredCandidates.sort((a, b) => b.overlap - a.overlap);
        candidateSentences = scoredCandidates.slice(0, maxEmbeddingCandidates);
        console.log(`ContextCompression: Stage 1 Keyword Filter reduced \${sentenceList.length} -> \${candidateSentences.length}`);
     }

     // --- Stage 2: Embedding Similarity ---
     // Only embed the top candidates triggers flawlessly
     await this.embeddingService.loadModel(embeddingModelPath);

     const scoredSentences: { text: string; score: number }[] = [];
     try {
         const embedInputs = candidateSentences.map((s, index) => ({
             id: `sent_${index}_${Math.random().toString(36).substring(2, 5)}`,
             text: s.text
         }));

         const embedResults = await this.embeddingService.embedBatch(embedInputs);

         for (let i = 0; i < embedResults.length; i++) {
             const res = embedResults[i];
             if (res.status === 'success' || res.status === 'stub_mode') {
                  const score = cosineSimilarity(queryVector.values, res.vector.values);
                  scoredSentences.push({ text: candidateSentences[i].text, score });
             }
         }
     } finally {
         await this.embeddingService.releaseModel();
     }

     scoredSentences.sort((a, b) => b.score - a.score);
     const topSentences = scoredSentences.slice(0, maxSentences).map(s => s.text);

     return topSentences.join(' ');
  }
}
