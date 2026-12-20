import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { CurrentOrg, CurrentUser, type AuthOrg, type AuthUser } from '../auth/auth.decorators.js';
import { OrgGuard } from '../organizations/org.guard.js';
import { CreateConversationDto, SendMessageDto } from './conversations.dto.js';
import { ConversationsService } from './conversations.service.js';

@UseGuards(OrgGuard)
@Controller('orgs/:orgId/conversations')
export class ConversationsController {
  constructor(private readonly svc: ConversationsService) {}

  @Post() create(@CurrentOrg() o: AuthOrg, @CurrentUser() u: AuthUser, @Body() dto: CreateConversationDto) {
    return this.svc.create(o.id, u.id, dto.title);
  }
  @Get() list(@CurrentOrg() o: AuthOrg) {
    return this.svc.list(o.id);
  }
  @Get(':id') get(@CurrentOrg() o: AuthOrg, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.getView(o.id, id);
  }
  @Post(':id/messages') @HttpCode(200)
  send(@CurrentOrg() o: AuthOrg, @Param('id', ParseUUIDPipe) id: string, @CurrentUser() u: AuthUser, @Body() dto: SendMessageDto) {
    return this.svc.send(o.id, u.id, id, dto.content);
  }
}
