import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateConversationDto {
  @ApiProperty()
  @IsUUID()
  listingId!: string;
}

export class SendMessageDto {
  @ApiProperty({ example: 'Hi, is this book still available for weekend pickup?' })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  messageText!: string;
}
