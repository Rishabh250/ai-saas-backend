import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentOrg, type AuthOrg } from '../auth/auth.decorators.js';
import { OrgGuard } from '../organizations/org.guard.js';
import { UsageService } from './usage.service.js';

@UseGuards(OrgGuard)
@Controller('orgs/:orgId/usage')
export class UsageController {
  constructor(private readonly usage: UsageService) {}

  @Get() get(@CurrentOrg() o: AuthOrg) {
    return this.usage.monthly(o.id);
  }
}
