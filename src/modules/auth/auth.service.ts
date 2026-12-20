import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hashPassword, verifyPassword } from '../../common/password.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { LoginDto, RegisterDto } from './auth.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  private token(u: { publicId: string; email: string }) {
    return this.jwt.signAsync({ sub: u.publicId, email: u.email });
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email } })) throw new ConflictException('Email already registered');
    // user + first org (as owner) in one transaction
    const user = await this.prisma.user.create({
      data: {
        email,
        name: dto.name,
        passwordHash: await hashPassword(dto.password),
        memberships: { create: { role: 'owner', org: { create: { name: dto.orgName } } } },
      },
      include: { memberships: { select: { org: { select: { publicId: true } } } } },
    });
    return { token: await this.token(user), user: { id: user.publicId, email, name: user.name }, orgId: user.memberships[0].org.publicId };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    // same error for unknown email and wrong password
    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) throw new UnauthorizedException('Invalid credentials');
    return { token: await this.token(user), user: { id: user.publicId, email: user.email, name: user.name } };
  }
}
