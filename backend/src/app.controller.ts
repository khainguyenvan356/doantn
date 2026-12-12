import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from './database/database.service';

@Controller('api')
export class AppController {
  constructor(private readonly db: DatabaseService) {}
  @Get('health') health() { return { status: 'ok', database: this.db.connected ? 'connected' : 'disconnected' }; }
}
