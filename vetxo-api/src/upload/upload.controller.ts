import {
  Controller, Post, Param, UseGuards, UseInterceptors,
  UploadedFile, BadRequestException, ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { PrismaService } from '@/prisma/prisma.service';
import { Rol } from '@prisma/client';

const UPLOAD_DIR = join(process.cwd(), 'uploads');

function multerOptions(subdir: string) {
  return {
    storage: diskStorage({
      destination: join(UPLOAD_DIR, subdir),
      filename: (_req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      },
    }),
    fileFilter: (_req: any, file: any, cb: any) => {
      if (!file.mimetype.match(/^image\/(jpeg|png|gif|webp)$/)) {
        cb(new Error('Solo imágenes JPEG, PNG, GIF o WebP'), false);
        return;
      }
      cb(null, true);
    },
    limits: { fileSize: 5 * 1024 * 1024 },
  };
}

@ApiTags('Upload')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('upload')
export class UploadController {
  constructor(private prisma: PrismaService) {}

  @Post('avatar')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Upload user avatar' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', multerOptions('avatars')))
  async uploadAvatar(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    if (!file) throw new BadRequestException('Archivo no proporcionado');

    const url = `/uploads/avatars/${file.filename}`;

    await this.prisma.usuario.update({
      where: { id: userId },
      data: { avatar: url },
    });

    return { url };
  }

  @Post('logo')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Upload clinic logo' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', multerOptions('logos')))
  async uploadLogo(
    @UploadedFile() file: Express.Multer.File,
    @CurrentClinicaId() clinicaId: string,
  ) {
    if (!file) throw new BadRequestException('Archivo no proporcionado');
    if (!clinicaId) throw new ForbiddenException();

    const url = `/uploads/logos/${file.filename}`;

    const existing = await this.prisma.configuracion.findUnique({
      where: { clinicaId },
      select: { id: true },
    });

    if (existing) {
      await this.prisma.configuracion.update({
        where: { id: existing.id },
        data: { logo: url },
      });
    } else {
      await this.prisma.configuracion.create({
        data: {
          clinicaId,
          nombreClinica: '',
          direccion: '',
          telefono: '',
          email: '',
          horario: {},
          notificaciones: { email: true, sms: true },
          logo: url,
        },
      });
    }

    return { url };
  }

  @Post('foto/:pacienteId')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Upload patient photo' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', multerOptions('pacientes')))
  async uploadFoto(
    @Param('pacienteId') pacienteId: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentClinicaId() clinicaId: string,
  ) {
    if (!file) throw new BadRequestException('Archivo no proporcionado');

    const paciente = await this.prisma.paciente.findUnique({
      where: { id: pacienteId },
      select: { clinicaId: true },
    });
    if (!paciente || paciente.clinicaId !== clinicaId) {
      throw new ForbiddenException();
    }

    const url = `/uploads/pacientes/${file.filename}`;

    await this.prisma.paciente.update({
      where: { id: pacienteId },
      data: { foto: url },
    });

    return { url };
  }
}
