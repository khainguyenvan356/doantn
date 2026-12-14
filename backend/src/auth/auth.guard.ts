import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { DatabaseService } from '../database/database.service';

export interface AuthenticatedRequest extends Request {
  user: { sub: number; email: string; role: 'CUSTOMER' | 'ADMIN' };
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly db: DatabaseService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new UnauthorizedException('Vui lòng đăng nhập.');
    let claims: AuthenticatedRequest['user'];
    try { claims = await this.jwt.verifyAsync(token); }
    catch { throw new UnauthorizedException('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'); }
    const result = await this.db.query<{ role: AuthenticatedRequest['user']['role'] }>(
      'SELECT role FROM users WHERE id=$1 AND is_active=true', [claims.sub],
    );
    if (!result.rowCount) throw new UnauthorizedException('Tài khoản không còn hoạt động.');
    request.user = { ...claims, role: result.rows[0].role };
    return true;
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (request.user?.role !== 'ADMIN') throw new ForbiddenException('Bạn không có quyền quản trị.');
    return true;
  }
}
