import { io, type Socket } from 'socket.io-client';
import { BASE_URL, getToken } from '@/utils/api';

export async function createRealtimeSocket(): Promise<Socket | null> {
  const token = await getToken();
  if (!token) {
    return null;
  }

  return io(BASE_URL, {
    auth: { token },
    transports: ['websocket'],
    upgrade: false,
  });
}

export type CallOfferPayload = {
  callId: string;
  offer: RTCSessionDescriptionInit;
};

export type CallAnswerPayload = {
  callId: string;
  answer: RTCSessionDescriptionInit;
};

export type IceCandidatePayload = {
  callId: string;
  candidate: RTCIceCandidateInit;
};

export type IncomingCallPayload = {
  callId: string;
  callerId: string;
  callerName: string;
  callerPicture: string;
  conversationId: string;
  callType: 'audio';
};

export type CallEventPayload = {
  callId: string;
  reason?: string;
};
