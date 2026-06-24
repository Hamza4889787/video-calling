import {
  Controller,
  Get,
  Put,
  Request,
  Param,
  UseGuards,
  UploadedFile,
  Post,
  UseInterceptors,
  Delete,
  Body,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { JwtGuard } from '../auth/jwt.guard';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('conversations')
  @UseGuards(JwtGuard)
  async getConversations(@Request() req: any) {
    return {
      message: 'Conversations retrieved successfully',
      conversations: await this.chatService.getConversations(req.user.email),
    };
  }

  @Get('conversations/:friendId/messages')
  @UseGuards(JwtGuard)
  async getMessages(@Request() req: any, @Param('friendId') friendId: string) {
    return {
      message: 'Messages retrieved successfully',
      ...(await this.chatService.getMessages(req.user.email, friendId)),
    };
  }

  @Post('conversations/:friendId/messages')
  @UseGuards(JwtGuard)
  async sendMessage(
    @Request() req: any,
    @Param('friendId') friendId: string,
    @Body('content') content: string,
  ) {
    return {
      message: 'Message sent successfully',
      messageData: await this.chatService.sendMessage(req.user.email, friendId, {
        content,
        type: 'text',
      }),
    };
  }

  @Put('conversations/:friendId/read')
  @UseGuards(JwtGuard)
  async markAsSeen(@Request() req: any, @Param('friendId') friendId: string) {
    return await this.chatService.markMessagesAsSeen(req.user.email, friendId);
  }

  @Put('messages/:messageId/edit')
  @UseGuards(JwtGuard)
  async editMessage(
    @Request() req: any,
    @Param('messageId') messageId: string,
    @Body('content') content: string,
  ) {
    return {
      message: 'Message edited successfully',
      messageData: await this.chatService.editMessage(req.user.email, messageId, content),
    };
  }

  @Delete('messages/:messageId')
  @UseGuards(JwtGuard)
  async deleteMessage(@Request() req: any, @Param('messageId') messageId: string) {
    return {
      message: 'Message deleted successfully',
      messageData: await this.chatService.deleteMessage(req.user.email, messageId),
    };
  }

  @Post('upload')
  @UseGuards(JwtGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: join(__dirname, '..', 'uploads'),
        filename: (_req, file, callback) => {
          const timestamp = Date.now();
          const fileExtName = extname(file.originalname);
          const safeName = `${file.fieldname}-${timestamp}${fileExtName}`;
          callback(null, safeName);
        },
      }),
    }),
  )
  async uploadFile(@UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return {
      message: 'File uploaded successfully',
      url: `/uploads/${file.filename}`,
      name: file.originalname,
      type: file.mimetype,
    };
  }
}
