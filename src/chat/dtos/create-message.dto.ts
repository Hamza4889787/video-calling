import { IsNotEmpty, IsOptional, IsString, IsIn } from 'class-validator';

export class CreateMessageDto {
  @IsNotEmpty()
  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  @IsIn(['text', 'image', 'file', 'emoji'])
  type?: 'text' | 'image' | 'file' | 'emoji';

  @IsOptional()
  @IsString()
  attachmentUrl?: string;

  @IsOptional()
  @IsString()
  attachmentName?: string;

  @IsOptional()
  @IsString()
  replyTo?: string;
}
