import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const planes = await prisma.plan.findMany();
  const free = planes.find((p) => p.nombre === 'Free');

  if (!free) {
    console.log('❌ Plan Free no encontrado');
    return;
  }

  const features = (free.features as Record<string, boolean>) ?? {};
  features.medicamentos = true;

  await prisma.plan.update({
    where: { id: free.id },
    data: { features },
  });

  console.log(`✅ Plan Free (${free.id}) — medicamentos: ${features.medicamentos}`);
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
