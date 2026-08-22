/**
 * Migración: Crea una sede "Principal" para cada clínica existente
 * que no tenga sedes, y asigna todos los usuarios a esa sede.
 *
 * Ejecutar: npx tsx prisma/migrate-sedes.ts
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Migración de sedes iniciada...\n');

  const clinicas = await prisma.clinica.findMany({
    include: {
      sedes: true,
      usuarios: true,
      configuracion: true,
    },
  });

  console.log(`📋 Clínicas encontradas: ${clinicas.length}`);

  let created = 0;
  let skipped = 0;

  for (const clinica of clinicas) {
    if (clinica.sedes.length > 0) {
      console.log(`  ⏭️  ${clinica.nombre} — ya tiene ${clinica.sedes.length} sede(s), saltando`);
      skipped++;
      continue;
    }

    // Crear sede "Principal"
    const sede = await prisma.sede.create({
      data: {
        clinicaId: clinica.id,
        nombre: 'Principal',
        direccion: clinica.configuracion?.direccion ?? null,
        telefono: clinica.configuracion?.telefono ?? null,
        activo: true,
      },
    });

    console.log(`  ✅ ${clinica.nombre} — sede "Principal" creada (${sede.id})`);

    // Asignar todos los usuarios a la sede Principal
    for (const usuario of clinica.usuarios) {
      await prisma.usuarioSede.create({
        data: {
          usuarioId: usuario.id,
          sedeId: sede.id,
          rol: usuario.rol,
        },
      });
    }

    console.log(`     👥 ${clinica.usuarios.length} usuario(s) asignado(s)`);

    // Crear entradas de StockSede para todos los medicamentos activos
    const medicamentos = await prisma.medicamento.findMany({
      where: { clinicaId: clinica.id, activo: true },
    });

    if (medicamentos.length > 0) {
      await prisma.stockSede.createMany({
        data: medicamentos.map((m) => ({
          medicamentoId: m.id,
          sedeId: sede.id,
          cantidad: m.stock,
          stockMinimo: m.stockMinimo,
        })),
      });
      console.log(`     💊 ${medicamentos.length} medicamento(s) registrado(s) en stock`);
    }

    created++;
  }

  console.log(`\n✨ Migración completada: ${created} sede(s) creada(s), ${skipped} clínica(s) sin cambios`);
}

main()
  .catch((e) => {
    console.error('❌ Error en migración:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
