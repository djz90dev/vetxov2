/**
 * clean-db.ts
 * Elimina TODOS los datos operacionales de la BD, preservando:
 * - usuarios, clinicas, configuracion, planes
 *
 * Orden de eliminación (respeta foreign keys):
 * 1. Notificaciones, Recordatorios, AuditLogs
 * 2. KardexItems (depende de Hospitalizacion)
 * 3. MovimientosStock (depende de StockSede)
 * 4. StockSede (depende de Sede + Medicamento)
 * 5. Inmunizaciones, CitasPeluqueria
 * 6. Dietas, Hospitalizaciones, ServiciosPeluqueria
 * 7. Tratamientos, Prescripciones
 * 8. Visitas (depende de Historial)
 * 9. Historiales, Citas
 * 10. Pacientes, Medicamentos
 * 11. Sedes, UsuarioSede
 * 12. RefreshTokens
 *
 * NO elimina: usuarios, clinicas, configuracionClinica, planes
 *
 * Uso: npx tsx prisma/clean-db.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🧹 Starting database cleanup...\n')

  // 1. Notificaciones, Recordatorios, AuditLogs
  const notif = await prisma.notificacion.deleteMany()
  console.log(`  ✓ notificaciones: ${notif.count} deleted`)

  const rec = await prisma.recordatorio.deleteMany()
  console.log(`  ✓ recordatorios: ${rec.count} deleted`)

  const audit = await prisma.auditLog.deleteMany()
  console.log(`  ✓ audit_logs: ${audit.count} deleted`)

  // 2. KardexItems (depende de Hospitalizacion)
  const kardex = await prisma.kardexItem.deleteMany()
  console.log(`  ✓ kardex_items: ${kardex.count} deleted`)

  // 3. MovimientosStock (depende de StockSede)
  const mov = await prisma.movimientoStock.deleteMany()
  console.log(`  ✓ movimientos_stock: ${mov.count} deleted`)

  // 4. StockSede (depende de Sede + Medicamento)
  const stock = await prisma.stockSede.deleteMany()
  console.log(`  ✓ stock_sedes: ${stock.count} deleted`)

  // 5. Inmunizaciones, CitasPeluqueria
  const inm = await prisma.inmunizacion.deleteMany()
  console.log(`  ✓ inmunizaciones: ${inm.count} deleted`)

  const citaPel = await prisma.citaPeluqueria.deleteMany()
  console.log(`  ✓ citas_peluqueria: ${citaPel.count} deleted`)

  // 6. Dietas, Hospitalizaciones, ServiciosPeluqueria
  const dietas = await prisma.dieta.deleteMany()
  console.log(`  ✓ dietas: ${dietas.count} deleted`)

  const hosp = await prisma.hospitalizacion.deleteMany()
  console.log(`  ✓ hospitalizaciones: ${hosp.count} deleted`)

  const servPel = await prisma.servicioPeluqueria.deleteMany()
  console.log(`  ✓ servicios_peluqueria: ${servPel.count} deleted`)

  // 7. Tratamientos, Prescripciones
  const trat = await prisma.tratamiento.deleteMany()
  console.log(`  ✓ tratamientos: ${trat.count} deleted`)

  const presc = await prisma.prescripcion.deleteMany()
  console.log(`  ✓ prescripciones: ${presc.count} deleted`)

  // 8. Visitas (depende de Historial)
  const vis = await prisma.visita.deleteMany()
  console.log(`  ✓ visitas: ${vis.count} deleted`)

  // 9. Historiales, Citas
  const hist = await prisma.historial.deleteMany()
  console.log(`  ✓ historiales: ${hist.count} deleted`)

  const citas = await prisma.cita.deleteMany()
  console.log(`  ✓ citas: ${citas.count} deleted`)

  // 10. Pacientes, Medicamentos
  const pac = await prisma.paciente.deleteMany()
  console.log(`  ✓ pacientes: ${pac.count} deleted`)

  const med = await prisma.medicamento.deleteMany()
  console.log(`  ✓ medicamentos: ${med.count} deleted`)

  // 11. Sedes, UsuarioSede
  const sedes = await prisma.sede.deleteMany()
  console.log(`  ✓ sedes: ${sedes.count} deleted`)

  const usuSede = await prisma.usuarioSede.deleteMany()
  console.log(`  ✓ usuario_sedes: ${usuSede.count} deleted`)

  // 12. RefreshTokens
  const ref = await prisma.refreshToken.deleteMany()
  console.log(`  ✓ refresh_tokens: ${ref.count} deleted`)

  // Summary
  const usuarios = await prisma.usuario.count()
  const clinicas = await prisma.clinica.count()
  const planes = await prisma.plan.count()

  console.log(`\n✨ Cleanup complete!`)
  console.log(`   Preserved: ${usuarios} usuarios, ${clinicas} clinicas, ${planes} planes`)
}

main()
  .catch((e) => {
    console.error('❌ Error during cleanup:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
