import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ConversationsService } from './conversations.service';
import { CreateConversationDto, SendMessageDto } from './dto/conversations.dto';

@ApiTags('Chat & Conversations')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Get()
  @ApiOperation({ summary: 'List conversations for current user' })
  listMine(@CurrentUser('id') userId: string) {
    return this.conversationsService.listMine(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Start or get a listing conversation' })
  startOrGet(@CurrentUser('id') userId: string, @Body() dto: CreateConversationDto) {
    return this.conversationsService.startOrGet(userId, dto);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'List messages in a conversation (participants only)' })
  getMessages(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') userId: string) {
    return this.conversationsService.getMessages(id, userId);
  }

  @Post(':id/messages')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Send a message in a conversation (participants only)' })
  sendMessage(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.conversationsService.sendMessage(id, userId, dto);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark conversation messages as read for current participant' })
  markRead(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') userId: string) {
    return this.conversationsService.markRead(id, userId);
  }
}
