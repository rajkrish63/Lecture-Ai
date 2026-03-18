export interface EmbeddingVector {
  id: string;
  sourceId: string;
  values: number[];
  dimension: number;
  model: string; // e.g., "bge-small-en-v1.5"
  createdAt: number;
}

export interface EmbedTextInput {
  id: string;
  text: string;
}

export interface EmbedResult {
  vector: EmbeddingVector;
  status: 'success' | 'model_not_loaded' | 'stub_mode';
}

export interface ChunkMetadata {
  docId: string;
  chunkId: string;
  text: string;
}

export interface VectorSearchResult {
  score: number;
  metadata: ChunkMetadata;
}

export interface RetrievedChunk {
  chunkId: string;
  documentId: string;
  text: string;
  score: number;
}
