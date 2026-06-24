import { Schema } from 'mongoose';

export const CallHistorySchema = new Schema({
  callerId: {
    type: String,
    required: true,
  },
  receiverId: {
    type: String,
    required: true,
  },
  conversationId: {
    type: String,
    required: true,
  },
  callType: {
    type: String,
    enum: ['audio'],
    default: 'audio',
    required: true,
  },
  status: {
    type: String,
    enum: ['completed', 'missed', 'rejected', 'cancelled'],
    required: true,
  },
  duration: {
    type: Number,
    default: 0,
  },
  startedAt: {
    type: Date,
    default: () => new Date(),
  },
  endedAt: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: () => new Date(),
  },
});
