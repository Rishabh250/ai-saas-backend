import type { Conversation, Message, Organization } from '@prisma/client';

// API exposes only public_id (as `id`); internal BigInt ids must never reach JSON.
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const org = (o: Pick<Organization, 'publicId' | 'name' | 'plan' | 'createdAt'>) => ({
  id: o.publicId,
  name: o.name,
  plan: o.plan,
  createdAt: o.createdAt,
});

export const message = (m: Pick<Message, 'publicId' | 'role' | 'content' | 'createdAt'>) => ({
  id: m.publicId,
  role: m.role,
  content: m.content,
  createdAt: m.createdAt,
});

export const conversation = (c: Pick<Conversation, 'publicId' | 'title' | 'createdAt'> & { messages?: Message[] }) => ({
  id: c.publicId,
  title: c.title,
  createdAt: c.createdAt,
  ...(c.messages && { messages: c.messages.map(message) }),
});
