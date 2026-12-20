import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UUID_RE } from '../../common/serialize.js';
import { PUBLIC } from './auth.decorators.js';

// Global guard: every route needs a valid JWT unless marked @Public().
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, [ctx.getHandler(), ctx.getClass()])) return true;
    const req = ctx.switchToHttp().getRequest();
    const h: string | undefined = req.headers.authorization;
    if (!h?.startsWith('Bearer ')) throw new UnauthorizedException();
    try {
      const p = await this.jwt.verifyAsync<{ sub: string; email: string }>(h.slice(7));
      if (!UUID_RE.test(p.sub)) throw new UnauthorizedException();
      // sub is the user's public_id; resolve the internal id (also rejects deleted users)
      const u = await this.prisma.user.findUnique({ where: { publicId: p.sub }, select: { id: true } });
      if (!u) throw new UnauthorizedException();
      req.user = { id: u.id, publicId: p.sub, email: p.email };
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
