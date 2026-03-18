# Low RAM Safety Guide (Android)

This document outlines memory safety boundaries integrated into coordinates pipeline preventing Blowout overflows flawlessly position triggers.

## 1. Context Compression (Prompt limits)
- **Capping**: `ContextCompressionService` restricts supported outputs using `maxSentences = 10`.
- **Impact**: Keeps prompt sizes small preventing large attention contexts blowouts multipliers.

## 2. Vector Store Capacity
- **Capping**: `VectorStoreService` enforces `MAX_STORE_CHUNKS = 5000` cap limit.
- **Impact**: Avoids bloated JSON loads restricting background memory consumption indexes flawlessly.

## 3. Stateful Lifecycles
- **Releasing triggers**: `EmbeddingService` and `SpeechToTextService` load models, complete buffers, and invoke callback releases memory triggers securely flawless positions.
