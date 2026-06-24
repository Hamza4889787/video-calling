import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateMessageDto } from './dtos/create-message.dto';

@Injectable()
export class ChatService {
  constructor(
    @InjectModel('User') private userModel: Model<any>,
    @InjectModel('Conversation') private conversationModel: Model<any>,
    @InjectModel('Message') private messageModel: Model<any>,
  ) {}

  public getConversationId(userA: string, userB: string) {
    return [userA, userB].sort().join('_');
  }

  private async getCurrentUser(email: string) {
    const user = (await this.userModel.findOne({ email }).lean()) as any;
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  private assertFriendRelationship(currentUser: any, friendId: string) {
    if (!currentUser.friends.includes(friendId)) {
      throw new UnauthorizedException('You can only message friends');
    }
  }

  async getConversations(email: string) {
    const currentUser = await this.getCurrentUser(email);
    const currentUserId = String(currentUser._id);
    const friendIds = currentUser.friends.map(String);

    if (!friendIds.length) {
      return [];
    }

    const friends = await this.userModel
      .find({ _id: { $in: friendIds } })
      .select('name profilePicture email createdAt')
      .lean();

    const conversationIds = friendIds.map((id) => this.getConversationId(currentUserId, id));
    const messages = await this.messageModel
      .find({ conversationId: { $in: conversationIds } })
      .sort({ createdAt: -1 })
      .lean();

    const lastMessageByConversation = new Map<string, any>();
    const unreadCounts = new Map<string, number>();

    for (const message of messages) {
      if (!lastMessageByConversation.has(message.conversationId)) {
        lastMessageByConversation.set(message.conversationId, message);
      }
      if (
        message.recipientId === currentUserId &&
        message.status !== 'seen' &&
        !message.deleted
      ) {
        unreadCounts.set(
          message.conversationId,
          (unreadCounts.get(message.conversationId) ?? 0) + 1,
        );
      }
    }

    return friends
      .map((friend) => {
        const conversationId = this.getConversationId(currentUserId, String(friend._id));
        const lastMessage = lastMessageByConversation.get(conversationId) || null;

        return {
          friendId: String(friend._id),
          name: friend.name,
          profilePicture: friend.profilePicture || '',
          email: friend.email,
          lastMessage: lastMessage
            ? {
                senderId: lastMessage.senderId,
                content: lastMessage.content,
                type: lastMessage.type,
                attachmentUrl: lastMessage.attachmentUrl,
                attachmentName: lastMessage.attachmentName,
                createdAt: lastMessage.createdAt,
                deleted: lastMessage.deleted,
              }
            : null,
          lastActivity: lastMessage?.createdAt || friend.createdAt,
          online: false,
          unreadCount: unreadCounts.get(conversationId) ?? 0,
        };
      })
      .sort((a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime());
  }

  async getMessages(email: string, friendId: string) {
    const currentUser = await this.getCurrentUser(email);
    const currentUserId = String(currentUser._id);
    const friend = (await this.userModel.findById(friendId).lean()) as any;

    if (!friend) {
      throw new NotFoundException('Friend not found');
    }

    this.assertFriendRelationship(currentUser, friendId);

    const conversationId = this.getConversationId(currentUserId, friendId);
    const messages = await this.messageModel
      .find({ conversationId })
      .sort({ createdAt: 1 })
      .lean();

    return {
      friend: {
        _id: String(friend._id),
        name: friend.name,
        profilePicture: friend.profilePicture || '',
        email: friend.email,
      },
      messages,
    };
  }

  async sendMessage(email: string, friendId: string, payload: CreateMessageDto) {
    const currentUser = (await this.userModel.findOne({ email })) as any;
    const friend = (await this.userModel.findById(friendId)) as any;

    if (!currentUser || !friend) {
      throw new NotFoundException('User not found');
    }

    const currentUserId = String(currentUser._id);
    const friendIdStr = String(friend._id);
    this.assertFriendRelationship(currentUser, friendIdStr);

    const conversationId = this.getConversationId(currentUserId, friendIdStr);
    const message = await this.messageModel.create({
      conversationId,
      senderId: currentUserId,
      recipientId: friendIdStr,
      content: payload.content,
      type: payload.type || 'text',
      attachmentUrl: payload.attachmentUrl || '',
      attachmentName: payload.attachmentName || '',
      replyTo: payload.replyTo || undefined,
      status: 'sent',
      createdAt: new Date(),
    });

    await this.conversationModel.updateOne(
      { conversationId },
      {
        conversationId,
        participants: [currentUserId, friendIdStr],
        lastMessage: {
          senderId: currentUserId,
          recipientId: friendIdStr,
          content: message.content,
          type: message.type,
          attachmentUrl: message.attachmentUrl,
          attachmentName: message.attachmentName,
          createdAt: message.createdAt,
        },
        updatedAt: new Date(),
      },
      { upsert: true },
    );

    return message.toObject();
  }

  async markMessagesAsSeen(email: string, friendId: string) {
    const currentUser = await this.getCurrentUser(email);
    this.assertFriendRelationship(currentUser, friendId);

    const conversationId = this.getConversationId(String(currentUser._id), friendId);
    await this.messageModel.updateMany(
      {
        conversationId,
        recipientId: String(currentUser._id),
        status: { $ne: 'seen' },
      },
      {
        status: 'seen',
        readAt: new Date(),
      },
    );

    return { message: 'Marked as seen' };
  }

  async editMessage(email: string, messageId: string, content: string) {
    const currentUser = await this.getCurrentUser(email);
    const message = await this.messageModel.findById(messageId);

    if (!message) {
      throw new NotFoundException('Message not found');
    }
    if (String(message.senderId) !== String(currentUser._id)) {
      throw new UnauthorizedException('You can only edit your own messages');
    }

    message.content = content;
    message.editedAt = new Date();
    await message.save();

    return message.toObject();
  }

  async deleteMessage(email: string, messageId: string) {
    const currentUser = await this.getCurrentUser(email);
    const message = await this.messageModel.findById(messageId);

    if (!message) {
      throw new NotFoundException('Message not found');
    }
    if (String(message.senderId) !== String(currentUser._id)) {
      throw new UnauthorizedException('You can only delete your own messages');
    }

    message.deleted = true;
    await message.save();

    return message.toObject();
  }
}
