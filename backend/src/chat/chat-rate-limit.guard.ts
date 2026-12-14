import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class ChatRateLimitGuard implements CanActivate {
  private readonly clients = new Map<string, { startedAt: number; count: number }>();
  private readonly windowMs = 60_000;
  private readonly maxRequests = 12;

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    const key = request.ip || request.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const current = this.clients.get(key);
    if (!current || now - current.startedAt >= this.windowMs) {
      this.clients.set(key, { startedAt: now, count: 1 });
      return true;
    }
    if (current.count >= this.maxRequests) {
      throw new HttpException('Bạn gửi yêu cầu quá nhanh. Vui lòng chờ một phút rồi thử lại.', HttpStatus.TOO_MANY_REQUESTS);
    }
    current.count += 1;
    if (this.clients.size > 1000) {
      for (const [client, state] of this.clients) {
        if (now - state.startedAt >= this.windowMs * 2) this.clients.delete(client);
      }
    }
    return true;
  }
}
