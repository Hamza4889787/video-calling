import { Schema } from 'mongoose';

export const ConversationSchema = new Schema(
  {
    conversationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    participants: {
      type: [String],
      required: true,
      validate: {
        validator: (value: string[]) => value.length === 2,
        message: 'A conversation must have exactly two participants',
      },
    },
    lastMessage: {
      senderId: String,
      recipientId: String,
      content: String,
      type: {
        type: String,
        enum: ['text', 'image', 'file', 'emoji'],
        default: 'text',
      },
      attachmentUrl: String,
      attachmentName: String,
      createdAt: Date,
    },
    updatedAt: {
      type: Date,
      default: () => new Date(),
    },
  },
  {
    timestamps: true,
  },
);
