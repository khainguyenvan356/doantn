import 'reflect-metadata';
import { setDefaultResultOrder } from 'node:dns';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { ApiExceptionFilter } from './common/api-exception.filter';

async function bootstrap() {
  // Prefer IPv4 on networks where the provider's IPv6 connection is reset.
  setDefaultResultOrder('ipv4first');
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.enableCors({ origin: (config.get<string>('FRONTEND_ORIGIN') || 'http://localhost:5173,http://localhost:5175').split(',').map(value => value.trim()), credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableShutdownHooks();
  const port = config.get<number>('PORT', 3000);
  await app.listen(port, '0.0.0.0');
  console.log(`Lube Center API listening on http://localhost:${port}`);
}
bootstrap();


