import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { org } from '../../common/serialize.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CurrentUser, Public, type AuthUser } from './auth.decorators.js';
import { LoginDto, RegisterDto } from './auth.dto.js';
import { AuthService } from './auth.service.js';

@Controller()
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  @Public() @Post('auth/register') register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public() @Post('auth/login') @HttpCode(200) login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me') async me(@CurrentUser() u: AuthUser) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: u.id },
      select: { email: true, name: true, memberships: { select: { role: true, org: true } } },
    });
    return {
      id: u.publicId,
      email: user.email,
      name: user.name,
      memberships: user.memberships.map((m) => ({ role: m.role, org: org(m.org) })),
    };
  }
}
