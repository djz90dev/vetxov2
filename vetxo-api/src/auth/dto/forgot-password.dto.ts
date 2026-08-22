import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'carlos@vetxo.com' })
  @IsEmail()
  email!: string;
}
