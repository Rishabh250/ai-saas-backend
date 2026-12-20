import { HttpException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PLAN_TOKEN_LIMITS, monthStart, remaining } from './plans.js';

@Injectable()
export class UsageService {
  constructor(private readonly prisma: PrismaService) {}

  async monthly(orgId: bigint) {
    const [org, agg] = await Promise.all([
      this.prisma.organization.findUniqueOrThrow({ where: { id: orgId }, select: { plan: true } }),
      this.prisma.usageEvent.aggregate({
        where: { organizationId: orgId, createdAt: { gte: monthStart() } },
        _sum: { promptTokens: true, completionTokens: true },
        _count: { _all: true },
      }),
    ]);
    const used = (agg._sum.promptTokens ?? 0) + (agg._sum.completionTokens ?? 0);
    const limit = PLAN_TOKEN_LIMITS[org.plan];
    return { plan: org.plan, requests: agg._count._all, tokensUsed: used, tokenLimit: limit, tokensRemaining: remaining(limit, used) };
  }

  // ponytail: checked before the call, so one request may overshoot the limit slightly
  async assertWithinQuota(orgId: bigint) {
    const u = await this.monthly(orgId);
    if (u.tokensRemaining <= 0) throw new HttpException(`Monthly token limit reached for the ${u.plan} plan`, 402);
  }

  record(orgId: bigint, userId: bigint, promptTokens: number, completionTokens: number) {
    return this.prisma.usageEvent.create({ data: { organizationId: orgId, userId, promptTokens, completionTokens } });
  }
}
