import { EmbeddingService } from './EmbeddingService';
import { VectorStoreService } from './VectorStoreService';
import { ContextCompressionService } from './ContextCompressionService';
import { HybridSearchService, HybridSearchResult } from './HybridSearchService';
import { modelStore } from '../../store/ModelStore';
import { buildRetrievalPrompt } from '../utils/prompts';

export interface QAResponse {
  answer: string;
  sourceChunks: {
    chunkId: string;
    documentId: string;
    text: string;
    score: number;
  }[];
  usedContext: string;
}

export class DocumentQAService {
  private hybridSearch: HybridSearchService;

  constructor(
    private embeddingService: EmbeddingService,
    private vectorStore: VectorStoreService,
    private compressionService: ContextCompressionService
  ) {
    // HybridSearchService wraps VectorStoreService — no extra dependencies.
    this.hybridSearch = new HybridSearchService(vectorStore);
  }

  /**
   * Retrieves and compresses context for a question without generating an answer.
   * Useful for context injection into external chat sessions.
   */
  async retrieveContext(
    question: string,
    embeddingModelPath: string,
    docId?: string,
    maxSentences?: number
  ): Promise<{ context: string; sourceChunks: QAResponse['sourceChunks'] }> {
    await this.embeddingService.loadModel(embeddingModelPath);
    try {
      const embedResult = await this.embeddingService.embedText({
        id: `query_${Date.now()}`,
        text: question,
      });

      if (embedResult.status !== 'success' && embedResult.status !== 'stub_mode') {
        throw new Error(`Embedding failed: ${embedResult.status}`);
      }

      const queryVector = embedResult.vector;
      const hybridResults = await this.hybridSearch.search(question, queryVector, docId);

      if (hybridResults.length === 0) {
        return { context: '', sourceChunks: [] };
      }

      const matchedChunks = hybridResults.map(r => ({
        chunkId: r.chunkId,
        documentId: r.documentId,
        text: r.text,
        score: r.hybridScore,
      }));

      const { uiStore } = await import('../../store/UIStore');
      const finalMaxSentences = maxSentences ?? (uiStore.lowMemoryMode ? 5 : 12);

      const compressedContext = await this.compressionService.compress(
        matchedChunks,
        queryVector,
        embeddingModelPath,
        finalMaxSentences,
        question
      );

      return {
        context: compressedContext,
        sourceChunks: matchedChunks,
      };
    } finally {
      await this.embeddingService.releaseModel();
    }
  }

  /**
   * Answers a question based on retrieved document context using local LLM inference models.
   * Retrieval uses Hybrid Search (semantic + keyword) for improved accuracy.
   *
   * @param question          The user string query.
   * @param embeddingModelPath  The path to embedding weights model buffer.
   * @param onToken           Optional callback for streaming tokens.
   */
  async answerQuestion(
    question: string, 
    embeddingModelPath: string,
    onToken?: (token: string) => void,
    docId?: string
  ): Promise<QAResponse> {
    // 1. Use retrieveContext for the RAG part
    const { context, sourceChunks } = await this.retrieveContext(question, embeddingModelPath, docId);

    if (sourceChunks.length === 0) {
      return {
        answer: 'No relevant content found inside your processed document context.',
        sourceChunks: [],
        usedContext: '',
      };
    }

    // --- Low Memory Mode Tweak (Module 23) ---
    const { uiStore } = await import('../../store/UIStore');
    const nPredict = uiStore.lowMemoryMode ? 200 : 500;

    // 2. Build retrieval prompt
    const prompt = buildRetrievalPrompt(context, question);

    // 3. Generate answer with active LLM context
    if (!modelStore.context) {
        throw new Error(
            'LLM context not ready. Please select and load a Chat Model first.',
        );
    }

    const completionPromise = modelStore.context.completion(
        {
            prompt,
            n_predict: nPredict, // Dynamic based on LMM
        },
        data => {
            if (onToken && data.token) {
                onToken(data.token);
            }
        },
    );

    const completion = await completionPromise;

    return {
        answer: completion.text,
        sourceChunks,
        usedContext: context,
    };
  }
}
