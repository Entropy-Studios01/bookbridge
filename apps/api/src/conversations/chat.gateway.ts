import { Inject, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import {
  AccessTokenPayload,
  JWT_RUNTIME_SECRETS,
  JwtRuntimeSecrets,
} from '../auth/strategies/jwt.strategy';
import { ConversationsService } from './conversations.service';

interface AuthenticatedSocket extends Socket {
  data: {
    userId?: string;
  };
}

@WebSocketGateway({
  namespace: '/chat',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    @Inject(JWT_RUNTIME_SECRETS) private readonly secrets: JwtRuntimeSecrets,
    private readonly conversationsService: ConversationsService,
  ) {}

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    const token = this.extractToken(client);
    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: this.secrets.accessSecret,
      });
      if (payload.type !== 'access' || !payload.sub) {
        client.disconnect(true);
        return;
      }
      client.data.userId = payload.sub;
    } catch {
      this.logger.warn(`Rejected unauthorized WebSocket connection ${client.id}`);
      client.disconnect(true);
    }
  }

  @SubscribeMessage('conversation:join')
  async handleJoin(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { conversationId?: string },
  ) {
    const userId = client.data.userId;
    if (!userId || !payload?.conversationId) {
      throw new WsException('Unauthorized or missing conversationId');
    }

    await this.conversationsService.getMessages(payload.conversationId, userId);
    await client.join(payload.conversationId);
    return { joined: payload.conversationId };
  }

  @SubscribeMessage('message:send')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { conversationId?: string; messageText?: string },
  ) {
    const userId = client.data.userId;
    if (!userId || !payload?.conversationId || !payload?.messageText?.trim()) {
      throw new WsException('Invalid message payload');
    }

    const message = await this.conversationsService.sendMessage(payload.conversationId, userId, {
      messageText: payload.messageText,
    });

    this.server.to(payload.conversationId).emit('message:new', message);
    return message;
  }

  @SubscribeMessage('conversation:read')
  async handleMarkRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { conversationId?: string },
  ) {
    const userId = client.data.userId;
    if (!userId || !payload?.conversationId) {
      throw new WsException('Invalid read receipt payload');
    }

    const receipt = await this.conversationsService.markRead(payload.conversationId, userId);
    this.server.to(payload.conversationId).emit('conversation:read', {
      conversationId: payload.conversationId,
      userId,
      readAt: receipt.readAt,
    });
    return receipt;
  }

  private extractToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim().length > 0) {
      return authToken.replace(/^Bearer\s+/i, '').trim();
    }
    const header = client.handshake.headers?.authorization;
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      return header.slice(7).trim();
    }
    return null;
  }
}
