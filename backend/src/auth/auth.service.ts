import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class AuthService {
  constructor(private readonly db: DatabaseService, private readonly jwt: JwtService) {}

  async register(input: { fullName: string; email: string; phone: string; password: string }) {
    const passwordHash = await hash(input.password, 12);
    try {
      const result = await this.db.query(
        `INSERT INTO users (full_name,email,phone,password_hash,role) VALUES ($1,lower($2),$3,$4,'CUSTOMER') RETURNING id,full_name,email,phone,address,role,created_at`,
        [input.fullName.trim(), input.email.trim(), input.phone.trim(), passwordHash],
      );
      return this.issue(result.rows[0]);
    } catch (error) {
      if ((error as { code?: string }).code === '23505') throw new ConflictException('Email hoặc số điện thoại đã được sử dụng.');
      throw error;
    }
  }

  async login(email: string, password: string) {
    const result = await this.db.query('SELECT id,full_name,email,phone,address,role,password_hash FROM users WHERE email=lower($1) AND is_active=true', [email.trim()]);
    const user = result.rows[0];
    if (!user || !(await compare(password, user.password_hash))) throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.');
    const { password_hash, ...safeUser } = user;
    return this.issue(safeUser);
  }

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const result = await this.db.query('SELECT password_hash FROM users WHERE id=$1 AND is_active=true', [userId]);
    if (!result.rowCount || !(await compare(currentPassword, result.rows[0].password_hash))) throw new UnauthorizedException('Mật khẩu hiện tại không chính xác.');
    const nextHash = await hash(newPassword, 12);
    await this.db.query('UPDATE users SET password_hash=$2,updated_at=now() WHERE id=$1', [userId,nextHash]);
    return { success: true };
  }

  private async issue(user: Record<string, unknown>) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), user };
  }
}
