export interface Document {
  id: string;
  name: string;
  type: string; // 'pdf' | 'txt' | 'md'
  size: number;
  uri: string;
  createdAt: number;
  updatedAt: number;
}

export interface DocumentChunk {
  id: string;
  docId: string;
  text: string;
  chunkIndex: number;
  embeddingId?: string; // Reference to the vector position index
}

export interface DocumentWithChunks extends Document {
  chunks: DocumentChunk[];
}
