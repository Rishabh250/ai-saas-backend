import type { Plan } from '@prisma/client';

// Monthly token allowance per plan (prompt + completion). Placeholder numbers: adjust to taste.
export const PLAN_TOKEN_LIMITS: Record<Plan, number> = { free: 50_000, pro: 1_000_000 };

export const monthStart = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
export const remaining = (limit: number, used: number) => Math.max(limit - used, 0);
