import { Module } from '@nestjs/common';
import { OrgGuard } from './org.guard.js';
import { OrganizationsController } from './organizations.controller.js';

@Module({ controllers: [OrganizationsController], providers: [OrgGuard], exports: [OrgGuard] })
export class OrganizationsModule {}
