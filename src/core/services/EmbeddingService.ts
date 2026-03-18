import { EmbeddingVector, EmbedTextInput, EmbedResult } from '../types/embedding';
import * as FS from '@dr.pogodin/react-native-fs';
import { initLlama, LlamaContext } from 'llama.rn';
import { EmbeddingCache } from './EmbeddingCache';

export class EmbeddingService {
  private isLoaded = false;
  private modelPath: string | null = null;
  private currentModel = 'local-embedding-model';
  private context: LlamaContext | null = null;

  /**
   * In-memory LRU cache with disk persistence.
   * Bounded at 200 entries (~600 kB at 768-dim).
   * Cleared when the embedding model path changes.
   */
  private cache = new EmbeddingCache(200);

  // ---------------------------------------------------------------------------
  // Module 22: Double-load guard
  // loadModel() is called from both DocumentQAService and ContextCompressionService
  // in the same request cycle. We skip re-initialization if the same model is
  // already loaded — preserving the load → use → release contract while being
  // safe to call idempotently for the same path.
  // ---------------------------------------------------------------------------

  async loadModel(path: string): Promise<void> {
    // Guard: skip if already loaded with the same model
    if (this.isLoaded && this.context && this.modelPath === path) {
      console.log('EmbeddingService: Model already loaded, skipping re-init.');
      return;
    }

    console.log('EmbeddingService: Initializing from:', path);

    // Invalidate cache on model switch (cross-model poisoning prevention)
    if (this.modelPath !== null && this.modelPath !== path) {
      console.log('EmbeddingService: Model changed — clearing embedding cache.');
      this.cache.clear();
    }

    // Release previous context before loading a different model
    if (this.context && this.modelPath !== path) {
      await this.context.release();
      this.context = null;
      this.isLoaded = false;
    }

    if (path === 'embeddings_stub_mode') {
      throw new Error("Invalid model path: 'embeddings_stub_mode'. A real local embedding model is required.");
    }

    console.log('EmbeddingService: Verifying model existence on disk...');
    const exists = await FS.exists(path);
    if (!exists) {
      throw new Error(`Embedding model file not found at path: ${path}`);
    }

    this.modelPath = path;

    try {
      this.context = await initLlama({
        model: path,
        embedding: true,
        n_ctx: 512,
      });
      this.isLoaded = true;

      // Module 19: Load persisted cache from disk lazily on first model init
      await this.cache.loadFromDisk();
    } catch (e) {
      console.error('EmbeddingService: Load failed:', e);
      throw e;
    }
  }

  // ---------------------------------------------------------------------------
  // embedText — transparent cache (Module 18 + 19)
  // ---------------------------------------------------------------------------

  async embedText(input: EmbedTextInput): Promise<EmbedResult> {
    if (!this.isLoaded || !this.context) {
      return {
        status: 'model_not_loaded',
        vector: {
          id: 'emb_empty',
          sourceId: input.id,
          values: [],
          dimension: 0,
          model: this.currentModel,
          createdAt: Date.now(),
        },
      };
    }

    const cacheKey = this.cache.buildKey(
      this.modelPath ?? this.currentModel,
      input.text,
    );
    const cached = this.cache.get(cacheKey);

    if (cached) {
      console.log(`EmbeddingService: Cache HIT (${this.cache.size} entries in cache)`);
      return {
        status: 'success',
        vector: {
          id: `emb_cached_${Date.now()}`,
          sourceId: input.id,
          values: cached,
          dimension: cached.length,
          model: this.currentModel,
          createdAt: Date.now(),
        },
      };
    }

    try {
      const { embedding } = await this.context.embedding(input.text);

      // Store in cache; disk flush is fire-and-forget inside cache.set()
      this.cache.set(cacheKey, embedding);
      console.log(
        `EmbeddingService: Cache MISS — stored. Size: ${this.cache.size}/${this.cache.maxSize}`,
      );

      return {
        status: 'success',
        vector: {
          id: `emb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          sourceId: input.id,
          values: embedding,
          dimension: embedding.length,
          model: this.currentModel,
          createdAt: Date.now(),
        },
      };
    } catch (e: any) {
      console.error('EmbeddingService: Embed query failed:', e.message);
      throw e;
    }
  }

  async embedBatch(inputs: EmbedTextInput[]): Promise<EmbedResult[]> {
    const results: EmbedResult[] = [];
    for (const input of inputs) {
      const res = await this.embedText(input);
      results.push(res);
    }
    return results;
  }

  // ---------------------------------------------------------------------------
  // releaseModel — modelPath preserved so cache remains valid on next load
  // ---------------------------------------------------------------------------

  async releaseModel(): Promise<void> {
    if (this.context) {
      console.log('EmbeddingService: Releasing context safely.');
      await this.context.release();
      this.context = null;
    }
    this.isLoaded = false;
    // modelPath intentionally kept: cache stays valid when re-loading same model
  }

  /**
   * Clears the embedding cache from both memory and disk (Module 23).
   */
  clearCache(): void {
      this.cache.clear();
      console.log('EmbeddingService: Cache cleared.');
  }
}
