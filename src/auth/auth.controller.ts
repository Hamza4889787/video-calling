import { Body, Controller, Post, Get, Put, Param, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dtos/login.dto';
import { RegisterDto } from './dtos/register.dto';
import { ForgotPasswordDto } from './dtos/forgot-password.dto';
import { ResetPasswordDto } from './dtos/reset-password.dto';
import { UpdateProfileDto } from './dtos/update-profile.dto';
import { JwtGuard } from './jwt.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto.email);
  }

  @Post('reset-password')
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(
      resetPasswordDto.token,
      resetPasswordDto.password,
    );
  }

  @Get('profile')
  @UseGuards(JwtGuard)
  async getProfile(@Request() req: any) {
    return {
      message: 'Profile retrieved successfully',
      user: await this.authService.getProfile(req.user.email),
    };
  }

  @Put('profile')
  @UseGuards(JwtGuard)
  async updateProfile(
    @Request() req: any,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return {
      message: 'Profile updated successfully',
      user: await this.authService.updateProfile(req.user.email, updateProfileDto),
    };
  }

  @Get('users')
  @UseGuards(JwtGuard)
  async getUsers(@Request() req: any) {
    return {
      message: 'Users retrieved successfully',
      users: await this.authService.getAllUsers(req.user.email),
    };
  }

  @Get('users/:id')
  @UseGuards(JwtGuard)
  async getUserById(@Param('id') id: string) {
    return {
      message: 'User profile retrieved successfully',
      user: await this.authService.getUserById(id),
    };
  }

  @Put('friends/request/:targetId')
  @UseGuards(JwtGuard)
  async sendFriendRequest(@Request() req: any, @Param('targetId') targetId: string) {
    return {
      message: 'Friend request sent',
      user: await this.authService.sendFriendRequest(req.user.email, targetId),
    };
  }

  @Put('friends/accept/:requesterId')
  @UseGuards(JwtGuard)
  async acceptFriendRequest(@Request() req: any, @Param('requesterId') requesterId: string) {
    return {
      message: 'Friend request accepted',
      user: await this.authService.acceptFriendRequest(req.user.email, requesterId),
    };
  }

  @Put('friends/remove/:targetId')
  @UseGuards(JwtGuard)
  async removeFriend(@Request() req: any, @Param('targetId') targetId: string) {
    return {
      message: 'Friend removed successfully',
      user: await this.authService.removeFriend(req.user.email, targetId),
    };
  }
}
