import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { PrismaService } from '@/prisma/prisma.service'
import { FEATURE_KEY } from '../decorators/feature.decorator'
import { PLUGINS_DISPONIBLES } from '@/plugins/plugins.config'

@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const featureKey = this.reflector.getAllAndOverride<string>(FEATURE_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (!featureKey) return true

    const request = context.switchToHttp().getRequest()
    const user = request.user
    if (!user) throw new ForbiddenException('No user found')

    if (user.rol === 'OWNER') return true

    const clinicaId = user.clinicaId
    if (!clinicaId) {
      throw new ForbiddenException('No clinic assigned')
    }

    const pluginDef = PLUGINS_DISPONIBLES.find(p => p.key === featureKey)

    const clinica = await this.prisma.clinica.findUnique({
      where: { id: clinicaId },
      select: {
        plan: { select: { features: true } },
        configuracion: { select: { pluginsActivos: true } },
      },
    })

    if (!clinica) throw new ForbiddenException('Clinic not found')

    const planFeatures = clinica.plan?.features as Record<string, boolean> | undefined
    if (!planFeatures?.[featureKey]) {
      throw new ForbiddenException(`Esta función no está disponible en tu plan actual`)
    }

    if (pluginDef) {
      if (pluginDef.status !== 'activo') {
        throw new ForbiddenException(`"${pluginDef.nombre}" no está disponible aún`)
      }
      const activos = clinica.configuracion?.pluginsActivos ?? []
      if (!activos.includes(featureKey)) {
        throw new ForbiddenException(`"${pluginDef.nombre}" no está activo en tu clínica`)
      }
    }

    return true
  }
}
