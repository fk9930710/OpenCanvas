import type { CommandBatch } from '../command-api/types';

export interface AIRequest {
  prompt: string;
  context?: {
    canvasSize: number;
    layerCount: number;
    frameCount: number;
    paletteSize: number;
  };
}

export interface AIResponse {
  batches: CommandBatch[];
  text?: string;
}

export interface AIProvider {
  send(request: AIRequest): Promise<AIResponse>;
}
