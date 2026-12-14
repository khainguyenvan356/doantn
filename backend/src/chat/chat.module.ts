import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { ChatController } from './chat.controller';
import { ChatRateLimitGuard } from './chat-rate-limit.guard';
import { ChatService } from './chat.service';

@Module({ imports: [DatabaseModule], controllers: [ChatController], providers: [ChatService, ChatRateLimitGuard] })
export class ChatModule {}
