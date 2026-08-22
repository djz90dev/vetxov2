import { IsEmail, IsString, IsOptional, MinLength, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Rol } from '@prisma/client';

export class CreateUserDto {
  @ApiProperty({ example: 'Dr. Carlos Mendoza' })
  @IsString()
  @MinLength(2)
  nombre!: string;

  @ApiPropertyOptional({ example: 'Mendoza' })
  @IsOptional()
  @IsString()
  apellido?: string;

  @ApiProperty({ example: 'nuevo@vetxo.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ example: 'VETERINARIO', enum: Rol })
  @IsEnum(Rol)
  rol!: Rol;

  @ApiPropertyOptional({ example: '+51 999 888 777' })
  @IsOptional()
  @IsString()
  telefono?: string;

  @ApiPropertyOptional({ example: 'CMPV 12345' })
  @IsOptional()
  @IsString()
  colegiatura?: string;
}
