import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

process.env.TZ = 'UTC';

const app = await NestFactory.create(AppModule);
// forbidNonWhitelisted: DTOs must declare every accepted field
app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
app.enableCors(); // browser frontend (dev: :5174)
app.enableShutdownHooks();
await app.listen(process.env.PORT ?? 3200);
