import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsStrongPassword } from '@/common/decorators/is-strong-password.decorator';

export class RegisterDto {
  @ApiProperty({ example: 'Carlos' })
  @IsString()
  @MinLength(2)
  nombre!: string;

  @ApiProperty({ example: 'Mendoza' })
  @IsString()
  @MinLength(2)
  apellido!: string;

  @ApiProperty({ example: 'carlos@vetxo.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Vetxo Centro' })
  @IsString()
  @MinLength(2)
  clinica!: string;

  @ApiProperty({ example: 'Password123!' })
  @IsString()
  @IsStrongPassword()
  password!: string;
}
