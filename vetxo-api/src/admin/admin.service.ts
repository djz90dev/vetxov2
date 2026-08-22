import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async listClinicas() {
    return this.prisma.clinica.findMany({
      include: {
        plan: { select: { nombre: true } },
        _count: { select: { usuarios: true, pacientes: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getClinica(id: string) {
    return this.prisma.clinica.findUnique({
      where: { id },
      include: {
        plan: true,
        configuracion: true,
        _count: { select: { usuarios: true, pacientes: true, citas: true, medicamentos: true } },
      },
    });
  }

  async updateClinicaPlan(clinicaId: string, planId: string) {
    return this.prisma.clinica.update({
      where: { id: clinicaId },
      data: { planId, planStatus: 'active' },
      include: { plan: true },
    });
  }
}
