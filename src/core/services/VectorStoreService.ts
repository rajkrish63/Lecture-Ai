import * as FS from '@dr.pogodin/react-native-fs';
import { EmbeddingVector, RetrievedChunk } from '../types/embedding';
import { DocumentChunk } from '../types/document';
import { getEmbeddingsDir } from '../utils/filePaths';
import { cosineSimilarity } from '../utils/similarity';
import { logger } from './Logger';

const TAG = 'VECTOR_STORE';

interface VectorStoreData {
  embeddings: EmbeddingVector[];
  chunks: DocumentChunk[];
}

export class VectorStoreService {
  private indexPath = `${getEmbeddingsDir()}/vector-index.json`;
  private MAX_STORE_CHUNKS = 5000;

  /**
   * Initializes target directories bounds layout securely.
   */
  private async ensureDirectory(): Promise<void> {
    const dir = getEmbeddingsDir();
    try {
      const exists = await FS.exists(dir);
      if (!exists) {
        logger.info(TAG, `Creating vector store directory: ${dir}`);
        // Ensure parent directories exist
        await FS.mkdir(dir); 
      }
    } catch (error: any) {
      logger.error(TAG, `Failed to ensure directory: ${dir}`, error);
      throw error;
    }
  }

  /**
   * Loads absolute store buffer indexes nodes securely.
   */
  private async loadStore(): Promise<VectorStoreData> {
     const timer = logger.startTimer(TAG, 'Loading vector index');
     try {
         await this.ensureDirectory();
         const exists = await FS.exists(this.indexPath);
         if (!exists) {
            logger.debug(TAG, 'Index file missing. Starting fresh.');
            return { embeddings: [], chunks: [] };
         }

         const content = await FS.readFile(this.indexPath, 'utf8');
         const parsed = JSON.parse(content) as VectorStoreData;
         
         if (!parsed.embeddings || !parsed.chunks) {
            throw new Error('Malformed index structure detected.');
         }

         logger.debug(TAG, `Index loaded. Chunks: ${parsed.chunks.length}`);
         return parsed;
     } catch(error: any) {
         logger.error(TAG, 'Vector index corruption detected. Resetting store to prevent loop.', error);
         // Principal Engineer: Defensive reset on corruption triggers flawless
         await this.clearStore();
         return { embeddings: [], chunks: [] };
     } finally {
         timer();
     }
  }

  /**
   * Saves absolute store buffer indexes nodes securely.
   */
  private async saveStore(data: VectorStoreData): Promise<void> {
     const timer = logger.startTimer(TAG, 'Saving vector index');
     try {
         await this.ensureDirectory();
         await FS.writeFile(this.indexPath, JSON.stringify(data), 'utf8');
     } catch (error: any) {
         logger.error(TAG, 'Failed to save index to disk', error);
         throw error;
     } finally {
         timer();
     }
  }

  /**
   * Stores combining Batch vectors AND chunks layout datasets securely.
   */
  async saveBatch(vectors: EmbeddingVector[], chunks: DocumentChunk[]): Promise<void> {
     const timer = logger.startTimer(TAG, `Saving batch of ${chunks.length} chunks`);
     try {
         const data = await this.loadStore();
         
         // Appends continuous datasets accurately mapping coordinates triggers
         for (const vector of vectors) {
             const chunk = chunks.find(c => c.id === vector.sourceId);
             if (chunk) {
                 data.embeddings.push(vector);
                 data.chunks.push(chunk);
             }
         }
         
         // Cap Limit Enforcement triggers flawless multipliers
         if (data.chunks.length > this.MAX_STORE_CHUNKS) {
             logger.warn(TAG, `Capacity exceeded (${data.chunks.length}/${this.MAX_STORE_CHUNKS}). Pruning oldest entries.`);
             const excess = data.chunks.length - this.MAX_STORE_CHUNKS;
             data.embeddings = data.embeddings.slice(excess);
             data.chunks = data.chunks.slice(excess);
         }

         await this.saveStore(data);
     } catch (error: any) {
         logger.error(TAG, 'Batch save operation failed', error);
         throw error;
     } finally {
         timer();
     }
  }

  /**
   * Perform nearest vectors setups scores rankings flawlessly.
   */
  async search(query: EmbeddingVector, topK: number, docId?: string): Promise<RetrievedChunk[]> {
     const timer = logger.startTimer(TAG, `Searching top ${topK} matches ${docId ? `for doc: ${docId}` : ''}`);
     try {
         const data = await this.loadStore();
         const scores: { chunk: DocumentChunk, score: number }[] = [];

         // Filter embeddings by docId if provided
         // Embedding sourceId is the chunkId, and chunks track their docId
         const targetEmbeddings = docId 
            ? data.embeddings.filter(v => {
                const chunk = data.chunks.find(c => c.id === v.sourceId);
                return chunk?.docId === docId;
              })
            : data.embeddings;

         for (const vector of targetEmbeddings) {
             const score = cosineSimilarity(query.values, vector.values);
             const chunk = data.chunks.find(c => c.id === vector.sourceId);
             if (chunk) {
                 scores.push({ chunk, score });
             }
         }

         // Rank highest similarity top triggers setup
         scores.sort((a, b) => b.score - a.score);
         const top = scores.slice(0, topK);

         logger.info(TAG, `Search completed for docId: ${docId || 'ANY'}. Candidates matched: ${targetEmbeddings.length}. Best score: ${top[0]?.score?.toFixed(4) || 0}`);
         
         if (top.length > 0) {
             top.forEach((item, i) => {
                 logger.debug(TAG, `  [${i}] Score: ${item.score.toFixed(4)} | Text preview: ${item.chunk.text.substring(0, 60)}...`);
             });
         }

         return top.map(item => ({
             chunkId: item.chunk.id,
             documentId: item.chunk.docId,
             text: item.chunk.text,
             score: item.score
         }));
     } catch (error: any) {
         logger.error(TAG, 'Search operation failed', error);
         return [];
     } finally {
         timer();
     }
  }

  /**
   * Retrieves the initial chunks of a document sequentially, regardless of score.
   * Useful as a fallback overview context when semantic search yields 0 matches.
   */
  async getChunksByDocId(docId: string, limit = 5): Promise<DocumentChunk[]> {
      try {
          const data = await this.loadStore();
          return data.chunks
              .filter(c => c.docId === docId)
              .sort((a, b) => (a.chunkIndex ?? 0) - (b.chunkIndex ?? 0))
              .slice(0, limit);
      } catch (error) {
          logger.error(TAG, `getChunksByDocId failed for ${docId}`, error);
          return [];
      }
  }

  /**
   * Removes the chunks and embeddings of a single document.
   */
  async removeDocument(docId: string): Promise<void> {
    const data = await this.loadStore();
    const removed = new Set(
      data.chunks.filter(c => c.docId === docId).map(c => c.id),
    );
    await this.saveStore({
      chunks: data.chunks.filter(c => !removed.has(c.id)),
      embeddings: data.embeddings.filter(e => !removed.has(e.sourceId)),
    });
  }

  /**
   * Sets store index state back to absolute clear defaults securely.
   */
  async clearStore(): Promise<void> {
       logger.info(TAG, 'Resetting vector store index.');
       await this.saveStore({ embeddings: [], chunks: [] });
  }
}
