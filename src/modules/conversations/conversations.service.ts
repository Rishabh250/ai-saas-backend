import { Injectable, NotFoundException } from '@nestjs/common';
import { conversation, message } from '../../common/serialize.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UsageService } from '../usage/usage.service.js';
import { GatewayClient, type ChatMsg } from './gateway.client.js';

// Only the last N stored messages are sent as context, keeps prompts bounded.
const HISTORY_LIMIT = 20;

@Injectable()
export class ConversationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: GatewayClient,
    private readonly usage: UsageService,
  ) {}

  async create(orgId: bigint, userId: bigint, title?: string) {
    return conversation(await this.prisma.conversation.create({ data: { organizationId: orgId, userId, title: title?.trim() || 'New conversation' } }));
  }

  async list(orgId: bigint) {
    const cs = await this.prisma.conversation.findMany({ where: { organizationId: orgId }, orderBy: { createdAt: 'desc' }, take: 100 });
    return cs.map(conversation);
  }

  // always scoped by the org's internal id so one tenant can never read another's conversation by id
  private async find(orgId: bigint, publicId: string) {
    const c = await this.prisma.conversation.findFirst({
      where: { publicId, organizationId: orgId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!c) throw new NotFoundException('Conversation not found');
    return c;
  }

  async getView(orgId: bigint, publicId: string) {
    return conversation(await this.find(orgId, publicId));
  }

  async send(orgId: bigint, userId: bigint, publicId: string, content: string) {
    const conv = await this.find(orgId, publicId);
    await this.usage.assertWithinQuota(orgId);

    const history: ChatMsg[] = conv.messages.slice(-HISTORY_LIMIT).map((m) => ({ role: m.role as ChatMsg['role'], content: m.content }));
    const reply = await this.gateway.chat([...history, { role: 'user', content }]);

    // persist only after a successful LLM call so failures leave no half-turn behind
    const [, assistant] = await this.prisma.$transaction([
      this.prisma.message.create({ data: { conversationId: conv.id, role: 'user', content } }),
      this.prisma.message.create({ data: { conversationId: conv.id, role: 'assistant', content: reply.content } }),
      this.prisma.usageEvent.create({ data: { organizationId: orgId, userId, promptTokens: reply.promptTokens, completionTokens: reply.completionTokens } }),
    ]);
    return { message: message(assistant), usage: { promptTokens: reply.promptTokens, completionTokens: reply.completionTokens } };
  }
}
