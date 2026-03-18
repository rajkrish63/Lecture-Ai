export function buildRetrievalPrompt(context: string, question: string): string {
  return `You are an assistant answering questions using only the provided context.

Context:
${context}

Question:
${question}

Instructions:
- answer clearly
- use only the context
- if context is insufficient, say so
- do not hallucinate`;
}
