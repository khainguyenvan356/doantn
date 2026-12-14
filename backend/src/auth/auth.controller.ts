import { Body, ConflictException, Controller, Get, Patch, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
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
const trimField = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
class ProfileDto {
  @Transform(trimField)
  @IsOptional() @IsString()
  @MinLength(2, { message: 'Họ và tên cần ít nhất 2 ký tự.' })
  @MaxLength(160, { message: 'Họ và tên không được vượt quá 160 ký tự.' })
  fullName?: string;

  @Transform(trimField)
  @IsOptional() @IsString()
  @Matches(/^(?=(?:\D*\d){9})[0-9+() -]{9,20}$/, { message: 'Vui lòng nhập số điện thoại hợp lệ, có ít nhất 9 chữ số.' })
  phone?: string;

  @Transform(trimField)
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
    try {
      const result = await this.db.query(
        `UPDATE users SET full_name=COALESCE($2,full_name), phone=COALESCE($3,phone), address=COALESCE($4,address), updated_at=now()
         WHERE id=$1 AND is_active=true RETURNING id,full_name,email,phone,address,role,created_at`,
        [req.user.sub, body.fullName, body.phone, body.address],
      );
      if (!result.rowCount) throw new UnauthorizedException('Tài khoản không còn hoạt động.');
      return result.rows[0];
    } catch (error) {
      const databaseError = error as { code?: string; constraint?: string };
      if (databaseError.code === '23505' && databaseError.constraint === 'users_phone_key') {
        throw new ConflictException('Số điện thoại đã được tài khoản khác sử dụng.');
      }
      throw error;
    }
  }
  @UseGuards(AuthGuard) @Patch('me/password') changePassword(@Req() req: AuthenticatedRequest, @Body() body: ChangePasswordDto) {
    return this.auth.changePassword(req.user.sub, body.currentPassword, body.newPassword);
  }
}
