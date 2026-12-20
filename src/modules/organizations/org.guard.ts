import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@prisma/client';
import { UUID_RE } from '../../common/serialize.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export const ROLES = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

// Tenant isolation: every /orgs/:orgId/... route requires membership; @Roles narrows it further.
@Injectable()
export class OrgGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const publicId: string = req.params.orgId;
    // resolve org public id + membership in one query; everything downstream uses the internal org id
    const m = UUID_RE.test(publicId)
      ? await this.prisma.membership.findFirst({ where: { userId: req.user.id, org: { publicId } }, select: { role: true, org: { select: { id: true, publicId: true } } } })
      : null;
    // 404-style opacity isn't needed here; 403 for both "no such org" and "not a member"
    if (!m) throw new ForbiddenException('Not a member of this organization');
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES, [ctx.getHandler(), ctx.getClass()]);
    if (roles && !roles.includes(m.role)) throw new ForbiddenException('Insufficient role');
    req.membership = m;
    req.org = m.org;
    return true;
  }
}
