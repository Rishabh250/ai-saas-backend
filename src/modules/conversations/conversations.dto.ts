import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateConversationDto {
  @IsOptional() @IsString() @MaxLength(200) title?: string;
}

export class SendMessageDto {
  @IsString() @MinLength(1) @MaxLength(20000) content: string;
}
