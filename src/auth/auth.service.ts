import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { RegisterDto } from './dtos/register.dto';
import { LoginDto } from './dtos/login.dto';
import { UpdateProfileDto } from './dtos/update-profile.dto';

import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import * as nodemailer from 'nodemailer';

const JWT_SECRET = 'a-string-secret-at-least-256-bits-long';

@Injectable()
export class AuthService {
  constructor(@InjectModel('User') private userModel: Model<any>) {}

  async register(registerDto: RegisterDto) {
    try {
      const existingUser = await this.userModel.findOne({
        email: registerDto.email,
      });

      if (existingUser) {
        throw new BadRequestException('Email already exists');
      }

      const hashedPassword = await bcrypt.hash(
        registerDto.password,
        10,
      );

      const newUser = await this.userModel.create({
        name: registerDto.name,
        email: registerDto.email,
        password: hashedPassword,
        createdAt: new Date(),
      });

      return {
        message: 'User registered successfully',
        id: newUser._id.toString(),
      };
    } catch (error: unknown) {
      console.error('Register error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(
        (error as Error)?.message || 'Registration failed',
      );
    }
  }

  async login(loginDto: LoginDto) {
    try {
      const user = await this.userModel.findOne({
        email: loginDto.email,
      });

      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const isMatch = await bcrypt.compare(
        loginDto.password,
        user.password,
      );

      if (!isMatch) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const token = jwt.sign(
        {
          email: user.email,
        },
        JWT_SECRET,
        {
          expiresIn: '7d',
        },
      );

      return {
        token,
        user: {
          name: user.name,
          email: user.email,
        },
      };
    } catch (error: unknown) {
      console.error('Login error:', error);
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new InternalServerErrorException(
        (error as Error)?.message || 'Login failed',
      );
    }
  }

  async getProfile(email: string) {
    const user = await this.userModel.findOne({ email }).lean();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async getAllUsers(currentEmail: string) {
    const currentUser = (await this.userModel.findOne({ email: currentEmail }).lean()) as any;

    if (!currentUser) {
      throw new NotFoundException('Current user not found');
    }

    const users = (await this.userModel
      .find({ email: { $ne: currentEmail } })
      .select('firstName lastName name bio profilePicture friends friendRequestsSent friendRequestsReceived email')
      .lean()) as any[];

    return users.map((user) => {
      const userId = String(user._id);
      const isFriend = currentUser.friends.includes(userId);
      const isRequestSent = currentUser.friendRequestsSent.includes(userId);
      const isRequestReceived = currentUser.friendRequestsReceived.includes(userId);

      return {
        _id: userId,
        name: user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        bio: user.bio || '',
        profilePicture: user.profilePicture || '',
        email: user.email,
        relationshipStatus: isFriend ? 'friend' : isRequestSent ? 'requestSent' : isRequestReceived ? 'requestReceived' : 'none',
      };
    });
  }

  async getUserById(id: string) {
    const user = await this.userModel.findById(id).lean();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async sendFriendRequest(email: string, targetId: string) {
    const currentUser = await this.userModel.findOne({ email });
    const targetUser = await this.userModel.findById(targetId);

    if (!currentUser || !targetUser) {
      throw new NotFoundException('User not found');
    }

    const currentId = String(currentUser._id);
    const targetIdStr = String(targetUser._id);

    if (currentId === targetIdStr) {
      throw new BadRequestException('Cannot send friend request to yourself');
    }

    const alreadyFriend = currentUser.friends.includes(targetIdStr);
    const requestSent = currentUser.friendRequestsSent.includes(targetIdStr);
    const targetSentRequest = targetUser.friendRequestsSent.includes(currentId);

    if (alreadyFriend || requestSent) {
      return currentUser.toObject();
    }

    if (targetSentRequest) {
      currentUser.friends.push(targetIdStr);
      targetUser.friends.push(currentId);
      currentUser.friendRequestsReceived = currentUser.friendRequestsReceived.filter(
        (id: string) => id !== targetIdStr,
      );
      targetUser.friendRequestsSent = targetUser.friendRequestsSent.filter(
        (id: string) => id !== currentId,
      );
    } else {
      currentUser.friendRequestsSent.push(targetIdStr);
      targetUser.friendRequestsReceived.push(currentId);
    }

    await currentUser.save();
    await targetUser.save();

    return currentUser.toObject();
  }

  async acceptFriendRequest(email: string, requesterId: string) {
    const currentUser = await this.userModel.findOne({ email });
    const requesterUser = await this.userModel.findById(requesterId);

    if (!currentUser || !requesterUser) {
      throw new NotFoundException('User not found');
    }

    const currentId = String(currentUser._id);
    const requesterIdStr = String(requesterUser._id);
    const incomingRequest = currentUser.friendRequestsReceived.includes(requesterIdStr);

    if (!incomingRequest) {
      throw new BadRequestException('Friend request not found');
    }

    if (!currentUser.friends.includes(requesterIdStr)) {
      currentUser.friends.push(requesterIdStr);
    }
    if (!requesterUser.friends.includes(currentId)) {
      requesterUser.friends.push(currentId);
    }

    currentUser.friendRequestsReceived = currentUser.friendRequestsReceived.filter(
      (id: string) => id !== requesterIdStr,
    );
    requesterUser.friendRequestsSent = requesterUser.friendRequestsSent.filter(
      (id: string) => id !== currentId,
    );

    await currentUser.save();
    await requesterUser.save();

    return currentUser.toObject();
  }

  async removeFriend(email: string, targetId: string) {
    const currentUser = await this.userModel.findOne({ email });
    const targetUser = await this.userModel.findById(targetId);

    if (!currentUser || !targetUser) {
      throw new NotFoundException('User not found');
    }

    const currentId = String(currentUser._id);
    const targetIdStr = String(targetUser._id);

    currentUser.friends = currentUser.friends.filter((id: string) => id !== targetIdStr);
    currentUser.friendRequestsSent = currentUser.friendRequestsSent.filter((id: string) => id !== targetIdStr);
    currentUser.friendRequestsReceived = currentUser.friendRequestsReceived.filter((id: string) => id !== targetIdStr);

    targetUser.friends = targetUser.friends.filter((id: string) => id !== currentId);
    targetUser.friendRequestsSent = targetUser.friendRequestsSent.filter((id: string) => id !== currentId);
    targetUser.friendRequestsReceived = targetUser.friendRequestsReceived.filter((id: string) => id !== currentId);

    await currentUser.save();
    await targetUser.save();

    return currentUser.toObject();
  }

  async forgotPassword(email: string) {
    const user = await this.userModel.findOne({ email });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24 hours

    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = expiresAt;
    await user.save();

    const frontendUrl = process.env.FRONTEND_URL || 'app://';
    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;
    console.log(`Password reset link for ${email}: ${resetLink}`);

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || '',
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
      },
    });

    const mailOptions = {
      from: process.env.SMTP_FROM || `no-reply@${process.env.SMTP_HOST || 'example.com'}`,
      to: email,
      subject: 'Password Reset Request',
      text: `You requested a password reset. Use the link below to reset your password:\n\n${resetLink}\n\nThis link expires in 24 hours. If you did not request this, ignore this email.`,
      html: `<p>You requested a password reset.</p><p>Use the link below to reset your password:</p><p><a href="${resetLink}">${resetLink}</a></p><p>This link expires in 24 hours. If you did not request this, ignore this email.</p>`,
    };

    let sent = false;
    try {
      if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        await transporter.sendMail(mailOptions);
        sent = true;
      } else {
        console.warn('SMTP is not configured. Skipping email send.');
      }
    } catch (error) {
      console.error('Failed to send reset email:', error);
    }

    const response: any = {
      message: 'Password reset instructions have been sent to your email address.',
      emailSent: sent,
    };

    if (process.env.NODE_ENV !== 'production') {
      response.resetLink = resetLink;
      response.resetToken = resetToken;
      response.expiresAt = expiresAt;
    }

    return response;
  }

  async resetPassword(token: string, password: string) {
    if (!token || !password) {
      throw new BadRequestException('Token and password are required');
    }

    const user = await this.userModel.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return {
      message: 'Password has been reset successfully',
    };
  }

  async updateProfile(email: string, profileDto: UpdateProfileDto) {
    const updatedUser = await this.userModel
      .findOneAndUpdate(
        { email },
        {
          ...profileDto,
          name: `${profileDto.firstName || ''} ${profileDto.lastName || ''}`.trim() || undefined,
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .lean();

    if (!updatedUser) {
      throw new NotFoundException('User not found');
    }

    return updatedUser;
  }
}