export type CallStatus =
  | 'idle'
  | 'calling'
  | 'ringing'
  | 'connecting'
  | 'connected'
  | 'ended'
  | 'missed'
  | 'rejected'
  | 'cancelled';

export type CallRole = 'caller' | 'receiver' | 'none';

export const CALL_TIMEOUT_MS = 30000;

export function generateCallId(): string {
  return `call_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function formatCallDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const remaining = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remaining}`;
}

export const audioOutputs = ['speaker', 'earpiece', 'bluetooth'] as const;
export type AudioOutput = (typeof audioOutputs)[number];
