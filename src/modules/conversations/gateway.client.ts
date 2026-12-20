import { BadGatewayException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ChatMsg {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// Thin client for the central llm-gateway (OpenAI-compatible).
@Injectable()
export class GatewayClient {
  constructor(private readonly config: ConfigService) {}

  async chat(messages: ChatMsg[]) {
    let res: Response;
    try {
      res = await fetch(`${this.config.getOrThrow('GATEWAY_URL')}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${this.config.getOrThrow('GATEWAY_API_KEY')}` },
        body: JSON.stringify({ model: this.config.getOrThrow('GATEWAY_MODEL'), messages }),
        signal: AbortSignal.timeout(120_000),
      });
    } catch (e) {
      throw new BadGatewayException(`LLM gateway unreachable: ${(e as Error).message}`);
    }
    if (!res.ok) throw new BadGatewayException(`LLM gateway ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const j = (await res.json()) as {
      choices: { message: { content: string } }[];
      usage: { prompt_tokens: number; completion_tokens: number };
    };
    return { content: j.choices[0].message.content, promptTokens: j.usage.prompt_tokens, completionTokens: j.usage.completion_tokens };
  }
}
