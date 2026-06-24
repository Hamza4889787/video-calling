import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Server, Socket } from 'socket.io';
import * as jwt from 'jsonwebtoken';
import { ChatService } from './chat.service';

const JWT_SECRET = 'a-string-secret-at-least-256-bits-long';
const CALL_TIMEOUT_MS = 30000;

type CallRecord = {
  callId: string;
  callerId: string;
  receiverId: string;
  conversationId: string;
  callType: string;
  status: 'calling' | 'ringing' | 'connecting' | 'connected' | 'ended' | 'missed' | 'rejected' | 'cancelled';
  startedAt: Date;
  createdAt: Date;
};

@WebSocketGateway({ cors: { origin: true } })
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;
  private onlineUsers = new Map<string, string>();
  private ongoingCalls = new Map<string, CallRecord>();
  private callTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    private readonly chatService: ChatService,
    @InjectModel('User') private userModel: Model<any>,
    @InjectModel('CallHistory') private callHistoryModel: Model<any>,
  ) {}

  afterInit() {}

  async handleConnection(socket: Socket) {
    const token = socket.handshake.auth?.token || socket.handshake.headers.authorization?.toString().split(' ')[1];

    if (!token) {
      socket.disconnect(true);
      return;
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { email: string };
      const user = (await this.userModel.findOne({ email: decoded.email }).lean()) as any;
      if (!user) {
        socket.disconnect(true);
        return;
      }

      socket.data.userId = String(user._id);
      socket.data.email = String(user.email);
      this.onlineUsers.set(String(user._id), socket.id);
      this.server.emit('userStatus', { userId: String(user._id), online: true });
    } catch (error) {
      socket.disconnect(true);
    }
  }

  handleDisconnect(socket: Socket) {
    const userId = socket.data.userId as string;
    if (userId) {
      this.onlineUsers.delete(userId);
      this.server.emit('userStatus', { userId, online: false });
      const records = Array.from(this.ongoingCalls.values());
      for (const call of records) {
        if (call.callerId !== userId && call.receiverId !== userId) {
          continue;
        }

        const otherUserId = call.callerId === userId ? call.receiverId : call.callerId;
        const otherSocketId = this.onlineUsers.get(otherUserId);
        const wasConnected = call.status === 'connected';
        const finalStatus = wasConnected ? 'completed' : 'cancelled';

        if (otherSocketId) {
          this.server.to(otherSocketId).emit('callCancelled', {
            callId: call.callId,
            reason: 'Participant disconnected',
          });
        }

        this.persistCallHistory(call, finalStatus, wasConnected ? 0 : 0);
        this.ongoingCalls.delete(call.callId);
        const timeout = this.callTimers.get(call.callId);
        if (timeout) {
          clearTimeout(timeout);
          this.callTimers.delete(call.callId);
        }
      }
    }
  }

  @SubscribeMessage('joinConversation')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { friendId: string },
  ) {
    if (!client.data.userId) {
      return;
    }

    const roomName = this.chatService.getConversationId(client.data.userId, payload.friendId);
    client.join(roomName);
  }

  @SubscribeMessage('typing')
  async handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { friendId: string; isTyping: boolean },
  ) {
    if (!client.data.userId) {
      return;
    }

    const roomName = this.chatService.getConversationId(client.data.userId, payload.friendId);
    client.to(roomName).emit('typing', {
      conversationId: roomName,
      userId: client.data.userId,
      isTyping: payload.isTyping,
    });
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: {
      friendId: string;
      content: string;
      type?: 'text' | 'image' | 'file' | 'emoji';
      attachmentUrl?: string;
      attachmentName?: string;
      replyTo?: string;
    },
  ) {
    if (!client.data.userId || !client.data.email) {
      return;
    }

    const message = await this.chatService.sendMessage(client.data.email, payload.friendId, {
      content: payload.content,
      type: payload.type,
      attachmentUrl: payload.attachmentUrl,
      attachmentName: payload.attachmentName,
      replyTo: payload.replyTo,
    });

    const roomName = this.chatService.getConversationId(client.data.userId, payload.friendId);
    this.server.to(roomName).emit('message', message);
    return message;
  }

  @SubscribeMessage('initiateCall')
  async handleInitiateCall(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: {
      friendId: string;
      callType: 'audio';
      callId: string;
      callerName: string;
      callerPicture: string;
    },
  ) {
    if (!client.data.userId) {
      return;
    }

    const currentUser = (await this.userModel.findById(client.data.userId).lean()) as any;
    if (!currentUser) {
      return;
    }

    if (!currentUser.friends.includes(payload.friendId)) {
      client.emit('callRejected', { callId: payload.callId, reason: 'Only friends can call each other' });
      return;
    }

    const receiver = (await this.userModel.findById(payload.friendId).lean()) as any;
    if (!receiver) {
      client.emit('callRejected', { callId: payload.callId, reason: 'Receiver not found' });
      return;
    }

    const receiverSocketId = this.onlineUsers.get(payload.friendId);
    const conversationId = this.chatService.getConversationId(client.data.userId, payload.friendId);
    const callRecord: CallRecord = {
      callId: payload.callId,
      callerId: client.data.userId,
      receiverId: payload.friendId,
      conversationId,
      callType: payload.callType,
      status: 'calling',
      startedAt: new Date(),
      createdAt: new Date(),
    };

    this.ongoingCalls.set(payload.callId, callRecord);

    if (!receiverSocketId) {
      client.emit('callRejected', { callId: payload.callId, reason: 'User is offline' });
      await this.persistCallHistory(callRecord, 'missed', 0);
      this.ongoingCalls.delete(payload.callId);
      return;
    }

    this.server.to(receiverSocketId).emit('incomingCall', {
      callId: payload.callId,
      callerId: client.data.userId,
      callerName: payload.callerName,
      callerPicture: payload.callerPicture,
      conversationId,
      callType: payload.callType,
    });
    client.emit('callStarted', { callId: payload.callId });

    const timeout = setTimeout(() => this.handleMissedCall(payload.callId), CALL_TIMEOUT_MS);
    this.callTimers.set(payload.callId, timeout);
  }

  @SubscribeMessage('acceptCall')
  async handleAcceptCall(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { callId: string },
  ) {
    const call = this.ongoingCalls.get(payload.callId);
    if (!call || call.receiverId !== client.data.userId) {
      return;
    }

    call.status = 'connecting';
    this.clearCallTimer(payload.callId);

    const callerSocketId = this.onlineUsers.get(call.callerId);
    if (callerSocketId) {
      this.server.to(callerSocketId).emit('callAccepted', { callId: payload.callId });
    }
    client.emit('callAccepted', { callId: payload.callId });
  }

  @SubscribeMessage('rejectCall')
  async handleRejectCall(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { callId: string; reason?: string },
  ) {
    const call = this.ongoingCalls.get(payload.callId);
    if (!call) {
      return;
    }

    call.status = 'rejected';
    this.clearCallTimer(payload.callId);
    this.persistCallHistory(call, 'rejected', 0, payload.reason ?? 'Rejected');
    this.ongoingCalls.delete(payload.callId);

    const peerSocket = this.onlineUsers.get(call.callerId);
    if (peerSocket) {
      this.server.to(peerSocket).emit('callRejected', { callId: payload.callId, reason: payload.reason ?? 'Call rejected' });
    }
    client.emit('callRejected', { callId: payload.callId, reason: payload.reason ?? 'Call rejected' });
  }

  @SubscribeMessage('cancelCall')
  async handleCancelCall(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { callId: string },
  ) {
    const call = this.ongoingCalls.get(payload.callId);
    if (!call) {
      return;
    }

    call.status = 'cancelled';
    this.clearCallTimer(payload.callId);
    this.persistCallHistory(call, 'cancelled', 0, 'Cancelled by caller');
    this.ongoingCalls.delete(payload.callId);

    const peerSocket = this.onlineUsers.get(call.receiverId);
    if (peerSocket) {
      this.server.to(peerSocket).emit('callCancelled', { callId: payload.callId, reason: 'Caller cancelled' });
    }
    client.emit('callCancelled', { callId: payload.callId, reason: 'Caller cancelled' });
  }

  @SubscribeMessage('endCall')
  async handleEndCall(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { callId: string; reason?: string },
  ) {
    const call = this.ongoingCalls.get(payload.callId);
    if (!call) {
      return;
    }

    const endedAt = new Date();
    const duration = call.status === 'connected' ? Math.max(0, Math.floor((endedAt.getTime() - call.startedAt.getTime()) / 1000)) : 0;
    const finalStatus = call.status === 'connected' ? 'completed' : 'cancelled';

    this.persistCallHistory(call, finalStatus, duration, payload.reason ?? 'Ended');
    this.clearCallTimer(payload.callId);
    this.ongoingCalls.delete(payload.callId);

    const peerId = call.callerId === client.data.userId ? call.receiverId : call.callerId;
    const peerSocket = this.onlineUsers.get(peerId);

    if (peerSocket) {
      this.server.to(peerSocket).emit('callEnded', { callId: payload.callId, reason: payload.reason ?? 'Call ended' });
    }
    client.emit('callEnded', { callId: payload.callId, reason: payload.reason ?? 'Call ended' });
  }

  @SubscribeMessage('callTimeout')
  async handleCallTimeout(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { callId: string },
  ) {
    await this.handleMissedCall(payload.callId);
  }

  @SubscribeMessage('callOffer')
  async handleCallOffer(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { callId: string; offer: any },
  ) {
    const call = this.ongoingCalls.get(payload.callId);
    if (!call) {
      return;
    }

    call.status = 'connecting';
    const receiverSocketId = this.onlineUsers.get(call.receiverId);
    if (receiverSocketId && client.data.userId === call.callerId) {
      this.server.to(receiverSocketId).emit('callOffer', { callId: payload.callId, offer: payload.offer });
    }
  }

  @SubscribeMessage('callAnswer')
  async handleCallAnswer(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { callId: string; answer: any },
  ) {
    const call = this.ongoingCalls.get(payload.callId);
    if (!call) {
      return;
    }

    call.status = 'connected';
    const callerSocketId = this.onlineUsers.get(call.callerId);
    if (callerSocketId && client.data.userId === call.receiverId) {
      this.server.to(callerSocketId).emit('callAnswer', { callId: payload.callId, answer: payload.answer });
    }
  }

  @SubscribeMessage('iceCandidate')
  async handleIceCandidate(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { callId: string; candidate: any },
  ) {
    const call = this.ongoingCalls.get(payload.callId);
    if (!call) {
      return;
    }

    const peerId = client.data.userId === call.callerId ? call.receiverId : call.callerId;
    const peerSocketId = this.onlineUsers.get(peerId);
    if (peerSocketId) {
      this.server.to(peerSocketId).emit('iceCandidate', { callId: payload.callId, candidate: payload.candidate });
    }
  }

  private async handleMissedCall(callId: string) {
    const call = this.ongoingCalls.get(callId);
    if (!call || call.status !== 'calling') {
      return;
    }

    this.clearCallTimer(callId);
    call.status = 'missed';
    await this.persistCallHistory(call, 'missed', 0, 'Missed');
    this.ongoingCalls.delete(callId);

    const callerSocketId = this.onlineUsers.get(call.callerId);
    const receiverSocketId = this.onlineUsers.get(call.receiverId);

    if (callerSocketId) {
      this.server.to(callerSocketId).emit('callMissed', { callId, reason: 'Missed call' });
    }
    if (receiverSocketId) {
      this.server.to(receiverSocketId).emit('callMissed', { callId, reason: 'Missed call' });
    }
  }

  private clearCallTimer(callId: string) {
    const timer = this.callTimers.get(callId);
    if (timer) {
      clearTimeout(timer);
      this.callTimers.delete(callId);
    }
  }

  private async persistCallHistory(
    call: CallRecord,
    status: 'completed' | 'missed' | 'rejected' | 'cancelled',
    duration: number,
    reason?: string,
  ) {
    try {
      await this.callHistoryModel.create({
        callerId: call.callerId,
        receiverId: call.receiverId,
        conversationId: call.conversationId,
        callType: call.callType,
        status,
        duration,
        startedAt: call.startedAt,
        endedAt: new Date(),
        createdAt: new Date(),
      });
    } catch (error) {
      console.error('Unable to save call history', error, reason);
    }
  }

  @SubscribeMessage('markAsSeen')
  async handleMarkAsSeen(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { friendId: string },
  ) {
    if (!client.data.userId || !client.data.email) {
      return;
    }

    await this.chatService.markMessagesAsSeen(client.data.email, payload.friendId);
    const roomName = this.chatService.getConversationId(client.data.userId, payload.friendId);
    this.server.to(roomName).emit('messagesSeen', {
      conversationId: roomName,
      userId: client.data.userId,
    });
  }

  @SubscribeMessage('editMessage')
  async handleEditMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { messageId: string; content: string; friendId: string },
  ) {
    if (!client.data.userId || !client.data.email) {
      return;
    }

    const message = await this.chatService.editMessage(client.data.email, payload.messageId, payload.content);
    const roomName = this.chatService.getConversationId(client.data.userId, payload.friendId);
    this.server.to(roomName).emit('messageEdited', message);
    return message;
  }

  @SubscribeMessage('deleteMessage')
  async handleDeleteMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { messageId: string; friendId: string },
  ) {
    if (!client.data.userId || !client.data.email) {
      return;
    }

    const message = await this.chatService.deleteMessage(client.data.email, payload.messageId);
    const roomName = this.chatService.getConversationId(client.data.userId, payload.friendId);
    this.server.to(roomName).emit('messageDeleted', message);
    return message;
  }
}
