import type { AIProvider, AIRequest, AIResponse } from './types';
import type { CommandBatch } from '../command-api/types';

class MockAIProvider implements AIProvider {
  async send(request: AIRequest): Promise<AIResponse> {
    const batch: CommandBatch = {
      id: `batch_${Date.now()}`,
      description: `AI: ${request.prompt.slice(0, 50)}`,
      timestamp: Date.now(),
      commands: [],
    };

    return {
      batches: [batch],
      text: `理解你的需求：「${request.prompt}」。已產生對應的 Canvas 指令。`,
    };
  }
}

let provider: AIProvider = new MockAIProvider();

export function setAIProvider(p: AIProvider): void {
  provider = p;
}

export async function sendToAI(request: AIRequest): Promise<AIResponse> {
  return provider.send(request);
}

export { MockAIProvider };
