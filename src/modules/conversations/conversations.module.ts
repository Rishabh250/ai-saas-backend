import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { UsageModule } from '../usage/usage.module.js';
import { ConversationsController } from './conversations.controller.js';
import { ConversationsService } from './conversations.service.js';
import { GatewayClient } from './gateway.client.js';

@Module({
  imports: [OrganizationsModule, UsageModule],
  controllers: [ConversationsController],
  providers: [ConversationsService, GatewayClient],
})
export class ConversationsModule {}
