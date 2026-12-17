import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { ChatGateway } from './chat.gateway';
import { ConversationsService } from './conversations.service';

describe('ChatGateway', () => {
  let gateway: ChatGateway;
  let jwtService: { verifyAsync: jest.Mock };
  let conversationsService: {
    getMessages: jest.Mock;
    sendMessage: jest.Mock;
    markRead: jest.Mock;
  };
  let prisma: { user: { findFirst: jest.Mock } };
  let emitMock: jest.Mock;

  beforeEach(() => {
    jwtService = { verifyAsync: jest.fn() };
    conversationsService = {
      getMessages: jest.fn(),
      sendMessage: jest.fn(),
      markRead: jest.fn(),
    };
    prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue({ id: 'user-1' }),
      },
    };
    gateway = new ChatGateway(
      jwtService as unknown as JwtService,
      {
        accessSecret: 'test-access-secret-min-32-characters',
        refreshSecret: 'test-refresh-secret-min-32-chars',
      },
      conversationsService as unknown as ConversationsService,
      prisma as unknown as PrismaService,
    );
    emitMock = jest.fn();
    gateway.server = { to: jest.fn().mockReturnValue({ emit: emitMock }) } as never;
  });

  it('disconnects unauthorized socket connections without a valid access token', async () => {
    const disconnect = jest.fn();
    const client = {
      id: 'sock-1',
      handshake: { auth: {}, headers: {} },
      data: {},
      disconnect,
    } as unknown as Socket & { data: { userId?: string } };

    await gateway.handleConnection(client);
    expect(disconnect).toHaveBeenCalledWith(true);
  });

  it('rejects suspended or deleted users even with a syntactically valid JWT', async () => {
    jwtService.verifyAsync.mockResolvedValue({ sub: 'user-suspended', type: 'access' });
    prisma.user.findFirst.mockResolvedValue(null);
    const disconnect = jest.fn();
    const client = {
      id: 'sock-suspended',
      handshake: { auth: { token: 'Bearer valid-jwt' }, headers: {} },
      data: {},
      disconnect,
    } as unknown as Socket & { data: { userId?: string } };

    await gateway.handleConnection(client);
    expect(disconnect).toHaveBeenCalledWith(true);
  });

  it('authenticates active socket connection from handshake auth token', async () => {
    jwtService.verifyAsync.mockResolvedValue({ sub: 'user-1', type: 'access' });
    const disconnect = jest.fn();
    const client = {
      id: 'sock-2',
      handshake: { auth: { token: 'Bearer valid-jwt' }, headers: {} },
      data: {},
      disconnect,
    } as unknown as Socket & { data: { userId?: string } };

    await gateway.handleConnection(client);
    expect(disconnect).not.toHaveBeenCalled();
    expect(client.data.userId).toBe('user-1');
  });

  it('joins room after verifying conversation access and broadcasts new messages', async () => {
    conversationsService.getMessages.mockResolvedValue([]);
    conversationsService.sendMessage.mockResolvedValue({
      id: 'msg-1',
      messageText: 'Is this textbook still available?',
    });

    const join = jest.fn();
    const client = {
      id: 'sock-3',
      data: { userId: 'user-1' },
      join,
    } as unknown as Socket & { data: { userId?: string } };

    await expect(gateway.handleJoin(client, { conversationId: 'conv-1' })).resolves.toEqual({
      joined: 'conv-1',
    });
    expect(join).toHaveBeenCalledWith('conv-1');

    const sent = await gateway.handleSendMessage(client, {
      conversationId: 'conv-1',
      messageText: 'Is this textbook still available?',
    });
    expect(sent.id).toBe('msg-1');
    expect(emitMock).toHaveBeenCalledWith('message:new', sent);
  });

  it('rejects unauthenticated or empty WebSocket message payloads', async () => {
    const client = {
      id: 'sock-4',
      data: {},
    } as unknown as Socket & { data: { userId?: string } };

    await expect(
      gateway.handleSendMessage(client, { conversationId: 'conv-1', messageText: 'Hi' }),
    ).rejects.toThrow(WsException);
  });

  it('waits for in-flight handleConnection authentication before handling immediate join', async () => {
    jwtService.verifyAsync.mockImplementation(
      () =>
        new Promise((resolve) => setTimeout(() => resolve({ sub: 'user-1', type: 'access' }), 15)),
    );
    conversationsService.getMessages.mockResolvedValue([]);

    const join = jest.fn();
    const disconnect = jest.fn();
    const client = {
      id: 'sock-race',
      handshake: { auth: { token: 'Bearer valid-jwt' }, headers: {} },
      data: {},
      join,
      disconnect,
    } as unknown as Socket & { data: { userId?: string; authPromise?: Promise<void> } };

    const connectionPromise = gateway.handleConnection(client);
    await expect(gateway.handleJoin(client, { conversationId: 'conv-race' })).resolves.toEqual({
      joined: 'conv-race',
    });
    await connectionPromise;
    expect(join).toHaveBeenCalledWith('conv-race');
    expect(disconnect).not.toHaveBeenCalled();
  });
});
