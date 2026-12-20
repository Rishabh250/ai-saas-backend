import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './modules/auth/auth.module.js';
import { ConversationsModule } from './modules/conversations/conversations.module.js';
import { OrganizationsModule } from './modules/organizations/organizations.module.js';
import { UsageModule } from './modules/usage/usage.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `env/${process.env.APP_ENV ?? 'local'}/app.env`,
      validate: (c) => {
        for (const k of ['DATABASE_URL', 'JWT_SECRET', 'GATEWAY_URL', 'GATEWAY_API_KEY', 'GATEWAY_MODEL'])
          if (!c[k]) throw new Error(`Missing env var ${k}`);
        return c;
      },
    }),
    PrismaModule,
    AuthModule,
    OrganizationsModule,
    UsageModule,
    ConversationsModule,
  ],
})
export class AppModule {}
