import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { UsageController } from './usage.controller.js';
import { UsageService } from './usage.service.js';

@Module({ imports: [OrganizationsModule], controllers: [UsageController], providers: [UsageService], exports: [UsageService] })
export class UsageModule {}
