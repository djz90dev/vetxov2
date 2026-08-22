import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';

const GRACE_PERIOD_DAYS = 7;

@Injectable()
export class SubscriptionService {
  constructor(private prisma: PrismaService) {}

  private async findFreePlanId(): Promise<string | null> {
    const free = await this.prisma.plan.findFirst({ where: { nombre: 'Free' }, select: { id: true } });
    return free?.id ?? null;
  }

  async getCurrent(clinicaId: string) {
    const clinica = await this.prisma.clinica.findUnique({
      where: { id: clinicaId },
      include: { plan: true },
    });
    if (!clinica) throw new ForbiddenException('Clinica not found');

    return {
      plan: clinica.plan,
      planStatus: clinica.planStatus,
      nextBillingAt: clinica.nextBillingAt,
      billingPeriod: clinica.billingPeriod,
      paymentMethod: clinica.paymentMethod,
    };
  }

  async getUsage(clinicaId: string) {
    const clinica = await this.prisma.clinica.findUnique({
      where: { id: clinicaId },
      include: { plan: true },
    });
    if (!clinica || !clinica.plan) throw new ForbiddenException();

    const [pacientes, usuarios, medicamentos] = await Promise.all([
      this.prisma.paciente.count({ where: { clinicaId, activo: true } }),
      this.prisma.usuario.count({ where: { clinicaId, activo: true } }),
      this.prisma.medicamento.count({ where: { clinicaId } }),
    ]);

    return {
      pacientes: {
        current: pacientes,
        limit: clinica.plan.maxPacientes,
        percentage: clinica.plan.maxPacientes
          ? Math.round((pacientes / clinica.plan.maxPacientes) * 100)
          : 0,
      },
      usuarios: {
        current: usuarios,
        limit: clinica.plan.maxUsuarios,
        percentage: clinica.plan.maxUsuarios
          ? Math.round((usuarios / clinica.plan.maxUsuarios) * 100)
          : 0,
      },
      medicamentos: { current: medicamentos },
      planStatus: clinica.planStatus,
    };
  }

  async upgrade(clinicaId: string, planId: string, billingPeriod?: string) {
    const [clinica, plan] = await Promise.all([
      this.prisma.clinica.findUnique({ where: { id: clinicaId } }),
      this.prisma.plan.findUnique({ where: { id: planId } }),
    ]);

    if (!clinica) throw new ForbiddenException();
    if (!plan || !plan.activo) throw new BadRequestException('Plan not available');
    if (plan.nombre === 'Free') throw new BadRequestException('Free plan is the default and cannot be purchased');

    const data: Record<string, unknown> = {
      planId,
      planStatus: 'active',
      nextBillingAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    };
    if (billingPeriod && ['monthly', 'annual'].includes(billingPeriod)) {
      data.billingPeriod = billingPeriod;
    }

    return this.prisma.clinica.update({
      where: { id: clinicaId },
      data,
      include: { plan: true },
    });
  }

  async cancel(clinicaId: string) {
    const clinica = await this.prisma.clinica.findUnique({ where: { id: clinicaId } });
    if (!clinica) throw new ForbiddenException();
    const freePlanId = await this.findFreePlanId();

    return this.prisma.clinica.update({
      where: { id: clinicaId },
      data: {
        planStatus: 'cancelled',
        planId: freePlanId,
        nextBillingAt: null,
      },
    });
  }

  async refreshPlanStatus(clinicaId: string) {
    const clinica = await this.prisma.clinica.findUnique({
      where: { id: clinicaId },
      select: { planStatus: true, nextBillingAt: true, planId: true },
    });

    if (!clinica) return null;

    const now = new Date();
    const freePlanId = await this.findFreePlanId();

    // Paid plan past due (only if planId is NOT Free)
    if (clinica.planStatus === 'active' && clinica.nextBillingAt && now > clinica.nextBillingAt) {
      const isPaidPlan = freePlanId && clinica.planId !== freePlanId;
      if (!isPaidPlan) return clinica.planStatus;

      const graceEnd = new Date(clinica.nextBillingAt.getTime() + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000);
      if (now > graceEnd) {
        await this.prisma.clinica.update({
          where: { id: clinicaId },
          data: { planStatus: 'expired', planId: freePlanId, nextBillingAt: null },
        });
        return 'expired';
      }

      await this.prisma.clinica.update({
        where: { id: clinicaId },
        data: { planStatus: 'past_due' },
      });
      return 'past_due';
    }

    // Past due -> expired after grace
    if (clinica.planStatus === 'past_due' && clinica.nextBillingAt) {
      const graceEnd = new Date(clinica.nextBillingAt.getTime() + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000);
      if (now > graceEnd) {
        await this.prisma.clinica.update({
          where: { id: clinicaId },
          data: { planStatus: 'expired', planId: freePlanId, nextBillingAt: null },
        });
        return 'expired';
      }
    }

    return clinica.planStatus;
  }

  async checkCanCreate(clinicaId: string, resource: 'paciente' | 'usuario'): Promise<void> {
    const clinica = await this.prisma.clinica.findUnique({
      where: { id: clinicaId },
      include: { plan: true },
    });
    if (!clinica || !clinica.plan) return;

    await this.refreshPlanStatus(clinicaId);

    const updated = await this.prisma.clinica.findUnique({
      where: { id: clinicaId },
      include: { plan: true },
    });
    if (!updated || !updated.plan) return;

    // Past due: block creating
    if (updated.planStatus === 'past_due') {
      throw new ForbiddenException('Tu pago está vencido. Realiza el pago para reactivar tu plan.');
    }

    // Check limits of current plan (Free or paid)
    const limit = resource === 'paciente' ? updated.plan.maxPacientes : updated.plan.maxUsuarios;
    if (limit === null) return;

    const count = resource === 'paciente'
      ? await this.prisma.paciente.count({ where: { clinicaId, activo: true } })
      : await this.prisma.usuario.count({ where: { clinicaId, activo: true } });

    if (count >= limit) {
      const label = resource === 'paciente' ? 'pacientes' : 'usuarios';
      throw new BadRequestException(
        `Límite de ${limit} ${label} alcanzado. Tienes ${count} registrados. Actualiza tu plan para agregar más.`,
      );
    }
  }

  async checkFeatureAccess(clinicaId: string, feature: string): Promise<boolean> {
    const clinica = await this.prisma.clinica.findUnique({
      where: { id: clinicaId },
      include: { plan: true },
    });
    if (!clinica || !clinica.plan) return false;

    const features = clinica.plan.features as Record<string, boolean>;
    return features[feature] === true;
  }

  async processPayPalPayment(clinicaId: string, planId: string, paypalOrderId: string) {
    const subscription = await this.upgrade(clinicaId, planId);

    await this.prisma.clinica.update({
      where: { id: clinicaId },
      data: { paymentMethod: 'paypal', paypalOrderId },
    });

    return subscription;
  }

  async enforcePlanStatuses() {
    const now = new Date();
    const graceCutoff = new Date(now.getTime() - GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000);
    const freePlan = await this.prisma.plan.findFirst({ where: { nombre: 'Free' }, select: { id: true } });
    const freePlanId = freePlan?.id ?? '';

    // Active -> past_due (only paid plans)
    await this.prisma.clinica.updateMany({
      where: {
        planStatus: 'active',
        planId: { not: freePlanId },
        nextBillingAt: { lte: now, gt: graceCutoff },
      },
      data: { planStatus: 'past_due' },
    });

    // Active -> expired + fallback to Free
    await this.prisma.clinica.updateMany({
      where: {
        planStatus: 'active',
        planId: { not: freePlanId },
        nextBillingAt: { lte: graceCutoff },
      },
      data: { planStatus: 'expired', planId: freePlanId, nextBillingAt: null },
    });

    // Past_due -> expired + fallback to Free
    await this.prisma.clinica.updateMany({
      where: {
        planStatus: 'past_due',
        nextBillingAt: { lte: graceCutoff },
      },
      data: { planStatus: 'expired', planId: freePlanId, nextBillingAt: null },
    });
  }
}
