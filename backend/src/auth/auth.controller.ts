import { Body, Controller, Get, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { DatabaseService } from '../database/database.service';
import { AuthenticatedRequest, AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';

class RegisterDto {
  @IsString() @MinLength(2) fullName: string;
  @IsEmail() email: string;
  @IsString() @Matches(/^[0-9+()\s-]{9,20}$/) phone: string;
  @IsString() @MinLength(8) password: string;
}
class LoginDto { @IsEmail() email: string; @IsString() @MinLength(1) password: string; }
class ProfileDto {
  @IsOptional() @IsString() @MinLength(2) fullName?: string;
  @IsOptional() @IsString() @Matches(/^[0-9+()\s-]{9,20}$/) phone?: string;
  @IsOptional() @IsString() address?: string;
}
class ChangePasswordDto {
  @IsString() @MinLength(1) currentPassword: string;
  @IsString() @MinLength(8) newPassword: string;
}

@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly db: DatabaseService) {}
  @Post('register') register(@Body() body: RegisterDto) { return this.auth.register(body); }
  @Post('login') login(@Body() body: LoginDto) { return this.auth.login(body.email, body.password); }
  @UseGuards(AuthGuard) @Get('me') async me(@Req() req: AuthenticatedRequest) {
    const result = await this.db.query('SELECT id,full_name,email,phone,address,role,created_at FROM users WHERE id=$1 AND is_active=true', [req.user.sub]);
    return result.rows[0] || null;
  }
  @UseGuards(AuthGuard) @Patch('me') async updateMe(@Req() req: AuthenticatedRequest, @Body() body: ProfileDto) {
    const result = await this.db.query(
      `UPDATE users SET full_name=COALESCE($2,full_name), phone=COALESCE($3,phone), address=COALESCE($4,address), updated_at=now() WHERE id=$1 RETURNING id,full_name,email,phone,address,role,created_at`,
      [req.user.sub, body.fullName?.trim(), body.phone?.trim(), body.address?.trim()],
    );
    return result.rows[0];
  }
  @UseGuards(AuthGuard) @Patch('me/password') changePassword(@Req() req: AuthenticatedRequest, @Body() body: ChangePasswordDto) {
    return this.auth.changePassword(req.user.sub, body.currentPassword, body.newPassword);
  }
}
