import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import type { Request, Response, NextFunction } from 'express';
import * as express from 'express';
import { AllExceptionsFilter } from '@/common/filters/all-exceptions.filter';
import { ResponseInterceptor } from '@/common/interceptors/response.interceptor';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  // helmet is ESM-only — use dynamic import for CJS compatibility
  const helmet = await import('helmet');

  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  const globalPrefix = configService.get<string>('server.globalPrefix', 'api');
  const port = configService.get<number>('server.port', 3000);
  const uploadDir = configService.get<string>('upload.dir', 'uploads');
  const corsOrigins = configService.get<string>('cors.origins', 'http://localhost:3000,http://localhost:3001,http://localhost:4001,http://localhost:4100');

  // 解析并验证 CORS 源，过滤无效 URL
  const origins = corsOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => {
      try {
        new URL(origin);
        return true;
      } catch {
        console.warn(`[CORS] 忽略无效的源: ${origin}`);
        return false;
      }
    });

  app.setGlobalPrefix(globalPrefix);
  app.enableCors({
    origin: origins,
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Authorization, Accept',
  });
  app.use(helmet.default({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    strictTransportSecurity: { maxAge: 63072000, includeSubDomains: true },
    frameguard: { action: 'deny' },
    contentSecurityPolicy: false, // 由 nginx 统一配置
  }));
  app.use(cookieParser());
  app.use(
    '/uploads',
    (_req: Request, res: Response, next: NextFunction) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(uploadDir),
  );
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  await app.listen(port);
}

void bootstrap();
