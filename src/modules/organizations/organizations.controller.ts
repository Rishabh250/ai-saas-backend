import { Body, Controller, Get, NotFoundException, Post, Put, UseGuards, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { org } from '../../common/serialize.js';
import { CurrentOrg, CurrentUser, type AuthOrg, type AuthUser } from '../auth/auth.decorators.js';
import { AddMemberDto, CreateOrgDto, SetPlanDto } from './organizations.dto.js';
import { OrgGuard, Roles } from './org.guard.js';

@Controller('orgs')
export class OrganizationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post() async create(@CurrentUser() u: AuthUser, @Body() dto: CreateOrgDto) {
    return org(await this.prisma.organization.create({ data: { name: dto.name, members: { create: { userId: u.id, role: 'owner' } } } }));
  }

  @Get() async list(@CurrentUser() u: AuthUser) {
    const orgs = await this.prisma.organization.findMany({ where: { members: { some: { userId: u.id } } }, orderBy: { createdAt: 'asc' } });
    return orgs.map(org);
  }

  @UseGuards(OrgGuard) @Get(':orgId/members')
  async members(@CurrentOrg() o: AuthOrg) {
    const ms = await this.prisma.membership.findMany({ where: { organizationId: o.id }, select: { role: true, user: { select: { publicId: true, email: true, name: true } } } });
    return ms.map((m) => ({ role: m.role, user: { id: m.user.publicId, email: m.user.email, name: m.user.name } }));
  }

  // Adds an existing user by email. ponytail: no invite emails/tokens, add when onboarding of new users is needed.
  @UseGuards(OrgGuard) @Roles('owner', 'admin') @Post(':orgId/members')
  async addMember(@CurrentOrg() o: AuthOrg, @Body() dto: AddMemberDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!user) throw new NotFoundException('No user with that email');
    if (await this.prisma.membership.findUnique({ where: { userId_organizationId: { userId: user.id, organizationId: o.id } } }))
      throw new ConflictException('Already a member');
    await this.prisma.membership.create({ data: { userId: user.id, organizationId: o.id, role: dto.role } });
    return { userId: user.publicId, role: dto.role };
  }

  // ponytail: plan is set directly; wire to a payment provider's webhook when billing is real.
  @UseGuards(OrgGuard) @Roles('owner') @Put(':orgId/plan')
  async setPlan(@CurrentOrg() o: AuthOrg, @Body() dto: SetPlanDto) {
    return org(await this.prisma.organization.update({ where: { id: o.id }, data: { plan: dto.plan } }));
  }
}
