import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '@/prisma/prisma.service';
import { SubscriptionService } from '@/subscription/subscription.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { Rol } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private subscription: SubscriptionService,
  ) {}

  async findAll(clinicaId: string, query: QueryUserDto, userRol?: Rol) {
    const { search, rol, activo, page = 1, limit = 10 } = query;

    const where: any = {};
    if (userRol === Rol.OWNER) {
      if (query.clinicaId) where.clinicaId = query.clinicaId;
    } else {
      where.clinicaId = clinicaId;
    }

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (rol) where.rol = rol;
    if (activo !== undefined) where.activo = activo === 'true';

    const [data, total] = await Promise.all([
      this.prisma.usuario.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          nombre: true,
          apellido: true,
          email: true,
        rol: true,
        telefono: true,
        colegiatura: true,
        avatar: true,
        activo: true,
        ultimoAcceso: true,
        createdAt: true,
        clinica: { select: { id: true, nombre: true } },
        },
      }),
      this.prisma.usuario.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string, clinicaId?: string, userRol?: Rol) {
    const user = await this.prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        rol: true,
        telefono: true,
        colegiatura: true,
        avatar: true,
        activo: true,
        ultimoAcceso: true,
        createdAt: true,
        clinicaId: true,
        clinica: { select: { nombre: true } },
      },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (userRol !== Rol.OWNER && clinicaId && user.clinicaId !== clinicaId) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return user;
  }

  async create(clinicaId: string, dto: CreateUserDto) {
    const existing = await this.prisma.usuario.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('El email ya está registrado');

    await this.subscription.checkCanCreate(clinicaId, 'usuario');

    const password = await bcrypt.hash(dto.password, 10);

    return this.prisma.usuario.create({
      data: {
        clinicaId,
        nombre: dto.nombre,
        apellido: dto.apellido,
        email: dto.email,
        password,
        rol: dto.rol,
        telefono: dto.telefono,
        colegiatura: dto.colegiatura,
      },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        rol: true,
        telefono: true,
        colegiatura: true,
        activo: true,
        createdAt: true,
      },
    });
  }

  async update(id: string, dto: UpdateUserDto, currentUserClinicaId?: string, userRol?: Rol) {
    const user = await this.prisma.usuario.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    if (userRol !== Rol.OWNER && currentUserClinicaId && user.clinicaId !== currentUserClinicaId) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const data: any = { ...dto };
    if (dto.password) {
      data.password = await bcrypt.hash(dto.password, 10);
    } else {
      delete data.password;
    }

    if (dto.email && dto.email !== user.email) {
      const existing = await this.prisma.usuario.findUnique({ where: { email: dto.email } });
      if (existing) throw new ConflictException('El email ya está registrado');
    }

    return this.prisma.usuario.update({
      where: { id },
      data,
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        rol: true,
        telefono: true,
        colegiatura: true,
        avatar: true,
        activo: true,
        ultimoAcceso: true,
      },
    });
  }

  async remove(id: string, currentUserId?: string) {
    const user = await this.prisma.usuario.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    if (currentUserId && id === currentUserId) {
      throw new ForbiddenException('No puedes desactivar tu propio usuario');
    }

    return this.prisma.usuario.update({
      where: { id },
      data: { activo: false },
    });
  }
}
