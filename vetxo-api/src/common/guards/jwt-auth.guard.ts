import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '@/prisma/prisma.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

interface AuthenticatedUser {
  id: string;
  nombre: string;
  email: string;
  rol: string;
  clinicaId: string;
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const authenticated = (await super.canActivate(context)) as boolean;
    if (!authenticated) return false;

    const user = context.switchToHttp().getRequest().user as AuthenticatedUser | undefined;
    if (!user) return false;

    if (user.rol === 'OWNER') return true;

    // Auto-refresh plan status on each request (no blocking)
    if (user.clinicaId) {
      const clinica = await this.prisma.clinica.findUnique({
        where: { id: user.clinicaId },
        select: { planStatus: true, nextBillingAt: true, planId: true },
      });
      if (!clinica) return false;

      const now = new Date();
      const freePlan = await this.prisma.plan.findFirst({ where: { nombre: 'Free' }, select: { id: true } });
      const freePlanId = freePlan?.id;

      // Paid plan past due -> grace period or expired + fallback to Free
      if (clinica.planStatus === 'active' && clinica.nextBillingAt && now > clinica.nextBillingAt) {
        const isPaidPlan = !!freePlanId && clinica.planId !== freePlanId;
        if (isPaidPlan) {
          const graceEnd = new Date(clinica.nextBillingAt.getTime() + 7 * 24 * 60 * 60 * 1000);
          if (now > graceEnd) {
            await this.prisma.clinica.update({
              where: { id: user.clinicaId },
              data: { planStatus: 'expired', planId: freePlanId, nextBillingAt: null },
            });
          } else {
            await this.prisma.clinica.update({
              where: { id: user.clinicaId },
              data: { planStatus: 'past_due' },
            });
          }
        }
      }

      // Past due -> expired + fallback to Free
      if (clinica.planStatus === 'past_due' && clinica.nextBillingAt) {
        const graceEnd = new Date(clinica.nextBillingAt.getTime() + 7 * 24 * 60 * 60 * 1000);
        if (now > graceEnd) {
          await this.prisma.clinica.update({
            where: { id: user.clinicaId },
            data: { planStatus: 'expired', planId: freePlanId, nextBillingAt: null },
          });
        }
      }
    }

    return true;
  }

  handleRequest<TUser = any>(err: Error | null, user: TUser): TUser {
    if (err || !user) {
      throw err || new UnauthorizedException('Invalid or expired token');
    }
    return user;
  }
}
