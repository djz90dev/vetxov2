import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsStrongPassword } from '@/common/decorators/is-strong-password.decorator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIs...' })
  @IsString()
  token!: string;

  @ApiProperty({ example: 'NewPass123!' })
  @IsString()
  @IsStrongPassword()
  newPassword!: string;
}
