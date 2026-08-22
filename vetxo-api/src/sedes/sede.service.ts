import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { StockService } from '@/stock/stock.service';
import { CreateSedeDto } from './dto/create-sede.dto';
import { UpdateSedeDto } from './dto/update-sede.dto';
import { AssignUserSedeDto } from './dto/assign-user-sede.dto';

@Injectable()
export class SedeService {
  constructor(
    private prisma: PrismaService,
    private stockService: StockService,
  ) {}

  async findAll(clinicaId: string) {
    return this.prisma.sede.findMany({
      where: { clinicaId },
      include: {
        _count: {
          select: {
            usuarios: true,
            citas: true,
            historiales: true,
            stockSedes: true,
          },
        },
      },
      orderBy: { nombre: 'asc' },
    });
  }

  async findOne(id: string, clinicaId: string) {
    const sede = await this.prisma.sede.findFirst({
      where: { id, clinicaId },
      include: {
        usuarios: {
          include: {
            usuario: {
              select: { id: true, nombre: true, email: true, rol: true, avatar: true },
            },
          },
        },
        _count: {
          select: {
            citas: true,
            historiales: true,
            stockSedes: true,
            hospitalizaciones: true,
          },
        },
      },
    });
    if (!sede) throw new NotFoundException('Sede no encontrada');
    return sede;
  }

  async create(clinicaId: string, dto: CreateSedeDto) {
    const existing = await this.prisma.sede.findFirst({
      where: { clinicaId, nombre: dto.nombre },
    });
    if (existing) {
      throw new ConflictException(`Ya existe una sede con el nombre "${dto.nombre}"`);
    }

    const sede = await this.prisma.sede.create({
      data: {
        clinicaId,
        nombre: dto.nombre,
        direccion: dto.direccion,
        telefono: dto.telefono,
        horario: dto.horario ?? undefined,
        activo: dto.activo ?? true,
      },
    });

    await this.stockService.initStockForNewSede(clinicaId, sede.id);

    return sede;
  }

  async update(id: string, clinicaId: string, dto: UpdateSedeDto) {
    const sede = await this.prisma.sede.findFirst({ where: { id, clinicaId } });
    if (!sede) throw new NotFoundException('Sede no encontrada');

    if (dto.nombre && dto.nombre !== sede.nombre) {
      const dup = await this.prisma.sede.findFirst({
        where: { clinicaId, nombre: dto.nombre, id: { not: id } },
      });
      if (dup) throw new ConflictException(`Ya existe una sede con el nombre "${dto.nombre}"`);
    }

    return this.prisma.sede.update({
      where: { id },
      data: {
        nombre: dto.nombre,
        direccion: dto.direccion,
        telefono: dto.telefono,
        horario: dto.horario,
        activo: dto.activo,
      },
    });
  }

  async remove(id: string, clinicaId: string) {
    const sede = await this.prisma.sede.findFirst({ where: { id, clinicaId } });
    if (!sede) throw new NotFoundException('Sede no encontrada');

    return this.prisma.sede.update({
      where: { id },
      data: { activo: false },
    });
  }

  async assignUser(sedeId: string, clinicaId: string, dto: AssignUserSedeDto) {
    const sede = await this.prisma.sede.findFirst({ where: { id: sedeId, clinicaId } });
    if (!sede) throw new NotFoundException('Sede no encontrada');

    const usuario = await this.prisma.usuario.findUnique({ where: { id: dto.usuarioId } });
    if (!usuario || usuario.clinicaId !== clinicaId) {
      throw new NotFoundException('Usuario no encontrado en esta clínica');
    }

    const existing = await this.prisma.usuarioSede.findUnique({
      where: { usuarioId_sedeId: { usuarioId: dto.usuarioId, sedeId } },
    });
    if (existing) {
      throw new ConflictException('El usuario ya está asignado a esta sede');
    }

    return this.prisma.usuarioSede.create({
      data: {
        usuarioId: dto.usuarioId,
        sedeId,
        rol: dto.rol,
      },
      include: {
        usuario: { select: { id: true, nombre: true, email: true, rol: true } },
        sede: { select: { id: true, nombre: true } },
      },
    });
  }

  async removeUser(sedeId: string, clinicaId: string, usuarioId: string) {
    const sede = await this.prisma.sede.findFirst({ where: { id: sedeId, clinicaId } });
    if (!sede) throw new NotFoundException('Sede no encontrada');

    const assignment = await this.prisma.usuarioSede.findUnique({
      where: { usuarioId_sedeId: { usuarioId, sedeId } },
    });
    if (!assignment) throw new NotFoundException('Usuario no asignado a esta sede');

    await this.prisma.usuarioSede.delete({
      where: { usuarioId_sedeId: { usuarioId, sedeId } },
    });

    return { message: 'Usuario removido de la sede' };
  }

  async getUserSedes(usuarioId: string) {
    const assignments = await this.prisma.usuarioSede.findMany({
      where: { usuarioId },
      include: {
        sede: {
          select: { id: true, nombre: true, direccion: true, activo: true },
        },
      },
    });

    return assignments
      .filter((a) => a.sede.activo)
      .map((a) => ({
        sedeId: a.sede.id,
        nombre: a.sede.nombre,
        direccion: a.sede.direccion,
        rol: a.rol,
      }));
  }
}
