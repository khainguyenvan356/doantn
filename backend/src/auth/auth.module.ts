import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { DatabaseModule } from '../database/database.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';

@Module({
  imports: [DatabaseModule, JwtModule.registerAsync({ inject: [ConfigService], useFactory: (config: ConfigService) => ({ secret: config.get<string>('JWT_SECRET') || randomBytes(64).toString('hex'), signOptions: { expiresIn: config.get<string>('JWT_EXPIRES_IN', '8h') as any } }) })],
  controllers: [AuthController], providers: [AuthService, AuthGuard], exports: [AuthGuard, JwtModule],
})
export class AuthModule {}
