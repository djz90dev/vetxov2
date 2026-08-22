/**
 * Crea sedes de prueba para la clínica Enterprise (Vetxo Platform)
 * Ejecutar: npx tsx prisma/seed-sedes-test.ts
 */
import { PrismaClient, Rol } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Encontrar la clínica Enterprise
  const clinica = await prisma.clinica.findFirst({
    where: { plan: { nombre: 'Enterprise' } },
    include: { usuarios: true, sedes: true, configuracion: true, medicamentos: true },
  });

  if (!clinica) {
    console.error('❌ No se encontró clínica Enterprise');
    return;
  }

  if (clinica.sedes.length > 0) {
    console.log(`⏭️  ${clinica.nombre} ya tiene ${clinica.sedes.length} sede(s):`);
    for (const s of clinica.sedes) {
      console.log(`   - ${s.nombre} (${s.id})`);
    }
    return;
  }

  console.log(`🏥 Creando sedes para: ${clinica.nombre}`);

  // Crear sede Principal
  const sedePrincipal = await prisma.sede.create({
    data: {
      clinicaId: clinica.id,
      nombre: 'Sede Principal',
      direccion: clinica.configuracion?.direccion ?? 'Av. Principal 123',
      telefono: clinica.configuracion?.telefono ?? '+58 412 000 0001',
      activo: true,
    },
  });
  console.log(`  ✅ ${sedePrincipal.nombre} (${sedePrincipal.id})`);

  // Crear sede Norte
  const sedeNorte = await prisma.sede.create({
    data: {
      clinicaId: clinica.id,
      nombre: 'Sede Norte',
      direccion: 'Av. Norte 456, Urbanización El Paraíso',
      telefono: '+58 412 000 0002',
      activo: true,
    },
  });
  console.log(`  ✅ ${sedeNorte.nombre} (${sedeNorte.id})`);

  // Crear sede Sur (inactiva para probar toggle)
  const sedeSur = await prisma.sede.create({
    data: {
      clinicaId: clinica.id,
      nombre: 'Sede Sur (Próximamente)',
      direccion: 'Av. Sur 789, Centro Comercial Plaza Mayor',
      telefono: '+58 412 000 0003',
      activo: false,
    },
  });
  console.log(`  ✅ ${sedeSur.nombre} (${sedeSur.id}) [inactiva]`);

  // Asignar todos los usuarios a todas las sedes activas
  for (const usuario of clinica.usuarios) {
    await prisma.usuarioSede.createMany({
      data: [
        { usuarioId: usuario.id, sedeId: sedePrincipal.id, rol: usuario.rol },
        { usuarioId: usuario.id, sedeId: sedeNorte.id, rol: usuario.rol },
      ],
      skipDuplicates: true,
    });
  }
  console.log(`  👥 ${clinica.usuarios.length} usuario(s) asignado(s) a sedes activas`);

  // Crear stock por sede para los medicamentos existentes
  if (clinica.medicamentos.length > 0) {
    const stockData = [];
    for (const med of clinica.medicamentos) {
      // Sede Principal: stock completo
      stockData.push({
        medicamentoId: med.id,
        sedeId: sedePrincipal.id,
        cantidad: med.stock,
        stockMinimo: med.stockMinimo,
      });
      // Sede Norte: stock mitad
      stockData.push({
        medicamentoId: med.id,
        sedeId: sedeNorte.id,
        cantidad: Math.floor(med.stock / 2),
        stockMinimo: med.stockMinimo,
      });
    }
    await prisma.stockSede.createMany({ data: stockData });
    console.log(`  💊 ${clinica.medicamentos.length} medicamento(s) × 2 sedes = ${stockData.length} entradas de stock`);
  }

  console.log('\n✨ Sedes de prueba creadas exitosamente');
  console.log(`\n📋 IDs para testing:`);
  console.log(`   Sede Principal: ${sedePrincipal.id}`);
  console.log(`   Sede Norte:     ${sedeNorte.id}`);
  console.log(`   Sede Sur:       ${sedeSur.id}`);
}

main()
  .catch((e) => { console.error('❌', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
