import { PrismaClient, Rol } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

const prisma = new PrismaClient();
const uuid = () => crypto.randomUUID();

async function main() {
  await prisma.kardexItem.deleteMany();
  await prisma.hospitalizacion.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.inmunizacion.deleteMany();
  await prisma.prescripcion.deleteMany();
  await prisma.tratamiento.deleteMany();
  await prisma.visita.deleteMany();
  await prisma.historial.deleteMany();
  await prisma.recordatorio.deleteMany();
  await prisma.notificacion.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.cita.deleteMany();
  await prisma.medicamento.deleteMany();
  await prisma.paciente.deleteMany();
  await prisma.configuracion.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.clinica.deleteMany();
  await prisma.plan.deleteMany();

  const planFreeId = uuid();
  const planProId = uuid();
  const planStellarId = uuid();
  const planEnterpriseId = uuid();

  await prisma.plan.createMany({
    data: [
      {
        id: planFreeId,
        nombre: 'Free',
        descripcion: 'Ideal para consultorios individuales que empiezan a digitalizar su gestión.',
        maxPacientes: 10,
        maxUsuarios: 2,
        features: {
          pacientes: true,
          citas: true,
          historiales: true,
          medicamentos: true,
          tratamientos: false,
          prescripciones: false,
          herramientas: true,
          recordatorios_whatsapp: true,
          exportPdf: false,
          recordatorios: false,
          dietas: false,
          peluqueria: false,
          hospitalizacion: false,
          citas_online: false,
        },
        precioMensual: 0,
        precioAnual: 0,
      },
      {
        id: planProId,
        nombre: 'Pro',
        descripcion: 'Para clínicas con varios veterinarios que necesitan control total del inventario y especialidades.',
        maxPacientes: 100,
        maxUsuarios: 5,
        features: {
          pacientes: true,
          citas: true,
          historiales: true,
          medicamentos: true,
          tratamientos: true,
          prescripciones: true,
          herramientas: true,
          dietas: true,
          peluqueria: true,
          hospitalizacion: true,
          citas_online: true,
          recordatorios_whatsapp: true,
          exportPdf: false,
          recordatorios: true,
        },
        precioMensual: 29,
        precioAnual: 290,
      },
      {
        id: planStellarId,
        nombre: 'Stellar',
        descripcion: 'Para clínicas que quieren reportes y exportación para auditorías y control financiero.',
        maxPacientes: 500,
        maxUsuarios: 15,
        features: {
          pacientes: true,
          citas: true,
          historiales: true,
          medicamentos: true,
          tratamientos: true,
          prescripciones: true,
          herramientas: true,
          dietas: true,
          peluqueria: true,
          hospitalizacion: true,
          recordatorios_whatsapp: true,
          exportPdf: true,
          recordatorios: true,
          citas_online: true,
        },
        precioMensual: 59,
        precioAnual: 590,
      },
      {
        id: planEnterpriseId,
        nombre: 'Enterprise',
        descripcion: 'Para hospitales veterinarios y redes de clínicas con múltiples sedes.',
        maxPacientes: null,
        maxUsuarios: null,
        features: {
          pacientes: true,
          citas: true,
          historiales: true,
          medicamentos: true,
          tratamientos: true,
          prescripciones: true,
          herramientas: true,
          dietas: true,
          peluqueria: true,
          hospitalizacion: true,
          recordatorios_whatsapp: true,
          exportPdf: true,
          recordatorios: true,
          citas_online: true,
          apiAccess: true,
          branding: true,
          multiSede: true,
        },
        precioMensual: 99,
        precioAnual: 990,
      },
    ],
  });

  const clinicaAdminId = uuid();
  const clinicaCentroId = uuid();
  const clinicaPetcareId = uuid();

  await prisma.clinica.createMany({
    data: [
      { id: clinicaAdminId, nombre: 'Vetxo Platform', planId: planEnterpriseId, planStatus: 'active' },
      { id: clinicaCentroId, nombre: 'Vetxo Centro', planId: planProId, planStatus: 'active' },
      { id: clinicaPetcareId, nombre: 'PetCare Caracas', planId: planFreeId, planStatus: 'active' },
    ],
  });

  const password = await bcrypt.hash('password123', 10);

  const superAdminId = uuid();
  const adminCentroId = uuid();
  const vetCentro1Id = uuid();
  const vetCentro2Id = uuid();
  const adminPetcareId = uuid();
  const vetPetcareId = uuid();

  await prisma.usuario.createMany({
    data: [
      { id: superAdminId, clinicaId: clinicaAdminId, nombre: 'Super Admin', email: 'super@vetxo.com', password, rol: Rol.OWNER, activo: true },
      { id: adminCentroId, clinicaId: clinicaCentroId, nombre: 'Dr. Carlos Mendoza', apellido: 'Mendoza', email: 'carlos@vetxo.com', password, rol: Rol.ADMIN, telefono: '+58 412 999 8001', activo: true, ultimoAcceso: new Date() },
      { id: vetCentro1Id, clinicaId: clinicaCentroId, nombre: 'Dr. Ana Torres', apellido: 'Torres', email: 'ana@vetxo.com', password, rol: Rol.VETERINARIO, telefono: '+58 412 999 8002', activo: true, ultimoAcceso: new Date('2026-06-23') },
      { id: vetCentro2Id, clinicaId: clinicaCentroId, nombre: 'Dr. Luis Ramírez', apellido: 'Ramírez', email: 'luis@vetxo.com', password, rol: Rol.VETERINARIO, telefono: '+58 412 999 8003', activo: true, ultimoAcceso: new Date('2026-06-22') },
      { id: adminPetcareId, clinicaId: clinicaPetcareId, nombre: 'María López', apellido: 'López', email: 'maria@petcare.com', password, rol: Rol.ADMIN, telefono: '+58 412 999 8004', activo: true, ultimoAcceso: new Date('2026-06-20') },
      { id: vetPetcareId, clinicaId: clinicaPetcareId, nombre: 'Dr. Pedro Sánchez', apellido: 'Sánchez', email: 'pedro@petcare.com', password, rol: Rol.VETERINARIO, telefono: '+58 412 999 8005', activo: true },
    ],
  });

  const pacienteCentroIds = Array.from({ length: 8 }, () => uuid());
  const pacientesCentro = [
    { id: pacienteCentroIds[0], nombre: 'Max', especie: 'perro', raza: 'Labrador', sexo: 'macho', fechaNacimiento: '15 Mar 2021', peso: 28.5, color: 'Dorado', dueno: 'Laura García', telefono: '+58 412 999 8777', email: 'laura@ejemplo.com', direccion: 'Av. Principal 123, Caracas' },
    { id: pacienteCentroIds[1], nombre: 'Luna', especie: 'gato', raza: 'Persa', sexo: 'hembra', fechaNacimiento: '10 Jun 2022', peso: 4.2, color: 'Blanco', dueno: 'Carlos Ruiz', telefono: '+58 412 999 8776', email: 'carlos@ejemplo.com', direccion: 'Jr. Las Flores 456, Caracas' },
    { id: pacienteCentroIds[2], nombre: 'Toby', especie: 'perro', raza: 'Golden Retriever', sexo: 'macho', fechaNacimiento: '5 Ene 2020', peso: 32.0, color: 'Crema', dueno: 'María López', telefono: '+58 412 999 8775', email: 'maria@ejemplo.com', direccion: 'Av. Central 789, Caracas' },
    { id: pacienteCentroIds[3], nombre: 'Coco', especie: 'perro', raza: 'Beagle', sexo: 'macho', fechaNacimiento: '20 Sep 2023', peso: 12.0, color: 'Tricolor', dueno: 'Pedro Sánchez', telefono: '+58 412 999 8774', email: 'pedro@ejemplo.com', direccion: 'Calle Los Pinos 321, Caracas' },
    { id: pacienteCentroIds[4], nombre: 'Bella', especie: 'gato', raza: 'Siamés', sexo: 'hembra', fechaNacimiento: '8 Mar 2022', peso: 3.8, color: 'Gris', dueno: 'Ana Martínez', telefono: '+58 412 999 8773', email: 'ana@ejemplo.com', direccion: 'Av. Primavera 654, Caracas' },
    { id: pacienteCentroIds[5], nombre: 'Rocky', especie: 'perro', raza: 'Pastor Alemán', sexo: 'macho', fechaNacimiento: '12 Nov 2019', peso: 35.0, color: 'Negro', dueno: 'Miguel Ángel', telefono: '+58 412 999 8772', email: 'miguel@ejemplo.com', direccion: 'Jr. Los Olivos 987, Caracas' },
    { id: pacienteCentroIds[6], nombre: 'Misi', especie: 'gato', raza: 'Angora', sexo: 'hembra', fechaNacimiento: '3 Jul 2023', peso: 3.2, color: 'Atigrado', dueno: 'Rosa María', telefono: '+58 412 999 8771', email: 'rosa@ejemplo.com', direccion: 'Av. Los Jardines 147, Caracas' },
    { id: pacienteCentroIds[7], nombre: 'Thor', especie: 'perro', raza: 'Husky', sexo: 'macho', fechaNacimiento: '25 Feb 2022', peso: 25.0, color: 'Gris y Blanco', dueno: 'Diego Torres', telefono: '+58 412 999 8770', email: 'diego@ejemplo.com', direccion: 'Calle Las Palmeras 258, Caracas' },
  ].map(p => ({ ...p, clinicaId: clinicaCentroId }));

  await prisma.paciente.createMany({ data: pacientesCentro });

  const pacientePetcareIds = Array.from({ length: 5 }, () => uuid());
  const pacientesPetcare = [
    { id: pacientePetcareIds[0], nombre: 'Simba', especie: 'gato', raza: 'Mestizo', sexo: 'macho', fechaNacimiento: '10 Ene 2023', peso: 5.0, color: 'Naranja', dueno: 'Lucía Fernández', telefono: '+58 412 999 8100', email: 'lucia@ejemplo.com', direccion: 'Jr. Las Dalias 50, Caracas' },
    { id: pacientePetcareIds[1], nombre: 'Canela', especie: 'perro', raza: 'Poodle', sexo: 'hembra', fechaNacimiento: '20 May 2024', peso: 6.5, color: 'Café', dueno: 'Roberto Gómez', telefono: '+58 412 999 8101', email: 'roberto@ejemplo.com', direccion: 'Av. Los Olivos 200, Caracas' },
    { id: pacientePetcareIds[2], nombre: 'Pelusa', especie: 'gato', raza: 'Persa', sexo: 'hembra', fechaNacimiento: '15 Ago 2023', peso: 4.0, color: 'Blanco', dueno: 'Carmen Vega', telefono: '+58 412 999 8102', email: 'carmen@ejemplo.com', direccion: 'Calle Los Nardos 80, Caracas' },
    { id: pacientePetcareIds[3], nombre: 'Copito', especie: 'perro', raza: 'Mestizo', sexo: 'macho', fechaNacimiento: '5 Dic 2024', peso: 8.0, color: 'Blanco', dueno: 'Jorge Torres', telefono: '+58 412 999 8103', email: 'jorge@ejemplo.com', direccion: 'Jr. Los Claveles 120, Caracas' },
    { id: pacientePetcareIds[4], nombre: 'Kitty', especie: 'gato', raza: 'Mestizo', sexo: 'hembra', fechaNacimiento: '2 Feb 2025', peso: 2.5, color: 'Negro', dueno: 'Sofía Rivas', telefono: '+58 412 999 8104', email: 'sofia@ejemplo.com', direccion: 'Av. Los Girasoles 300, Caracas' },
  ].map(p => ({ ...p, clinicaId: clinicaPetcareId }));

  await prisma.paciente.createMany({ data: pacientesPetcare });

  const today = new Date('2026-06-24');
  const tomorrow = new Date('2026-06-25');
  const dayAfter = new Date('2026-06-26');

  const citasCentro = [
    { pacienteId: pacienteCentroIds[0], pacienteNombre: 'Max', dueno: 'Laura García', fecha: today, hora: '09:00', motivo: 'vacunacion', estado: 'confirmada', veterinarioId: adminCentroId },
    { pacienteId: pacienteCentroIds[1], pacienteNombre: 'Luna', dueno: 'Carlos Ruiz', fecha: today, hora: '10:30', motivo: 'revision', estado: 'confirmada', veterinarioId: vetCentro1Id },
    { pacienteId: pacienteCentroIds[2], pacienteNombre: 'Toby', dueno: 'María López', fecha: today, hora: '11:00', motivo: 'cirugia', estado: 'pendiente', veterinarioId: vetCentro2Id },
    { pacienteId: pacienteCentroIds[3], pacienteNombre: 'Coco', dueno: 'Pedro Sánchez', fecha: today, hora: '14:30', motivo: 'control', estado: 'confirmada' },
    { pacienteId: pacienteCentroIds[4], pacienteNombre: 'Bella', dueno: 'Ana Martínez', fecha: tomorrow, hora: '08:30', motivo: 'vacunacion', estado: 'pendiente', veterinarioId: vetCentro1Id },
    { pacienteId: pacienteCentroIds[5], pacienteNombre: 'Rocky', dueno: 'Miguel Ángel', fecha: tomorrow, hora: '15:00', motivo: 'revision', estado: 'confirmada', veterinarioId: vetCentro2Id },
    { pacienteId: pacienteCentroIds[6], pacienteNombre: 'Misi', dueno: 'Rosa María', fecha: tomorrow, hora: '16:00', motivo: 'desparasitacion', estado: 'pendiente' },
    { pacienteId: pacienteCentroIds[7], pacienteNombre: 'Thor', dueno: 'Diego Torres', fecha: dayAfter, hora: '12:00', motivo: 'revision', estado: 'pendiente', veterinarioId: vetCentro1Id },
  ].map(c => ({ id: uuid(), ...c, clinicaId: clinicaCentroId, notas: '' }));

  const citasPetcare = [
    { pacienteId: pacientePetcareIds[0], pacienteNombre: 'Simba', dueno: 'Lucía Fernández', fecha: today, hora: '10:00', motivo: 'desparasitacion', estado: 'confirmada', veterinarioId: vetPetcareId },
    { pacienteId: pacientePetcareIds[1], pacienteNombre: 'Canela', dueno: 'Roberto Gómez', fecha: today, hora: '11:30', motivo: 'vacunacion', estado: 'pendiente', veterinarioId: vetPetcareId },
    { pacienteId: pacientePetcareIds[2], pacienteNombre: 'Pelusa', dueno: 'Carmen Vega', fecha: tomorrow, hora: '09:00', motivo: 'revision', estado: 'confirmada' },
  ].map(c => ({ id: uuid(), ...c, clinicaId: clinicaPetcareId, notas: '' }));

  await prisma.cita.createMany({ data: [...citasCentro, ...citasPetcare] });

  const historialCentroIds = Array.from({ length: 5 }, () => uuid());
  const historiales = [
    { id: historialCentroIds[0], pacienteId: pacienteCentroIds[0], pacienteNombre: 'Max', especie: 'perro', raza: 'Labrador' },
    { id: historialCentroIds[1], pacienteId: pacienteCentroIds[1], pacienteNombre: 'Luna', especie: 'gato', raza: 'Persa' },
    { id: historialCentroIds[2], pacienteId: pacienteCentroIds[2], pacienteNombre: 'Toby', especie: 'perro', raza: 'Golden Retriever' },
    { id: historialCentroIds[3], pacienteId: pacienteCentroIds[3], pacienteNombre: 'Coco', especie: 'perro', raza: 'Beagle' },
    { id: historialCentroIds[4], pacienteId: pacienteCentroIds[4], pacienteNombre: 'Bella', especie: 'gato', raza: 'Siamés' },
  ].map(h => ({ ...h, clinicaId: clinicaCentroId }));

  await prisma.historial.createMany({ data: historiales });

  await prisma.visita.createMany({
    data: [
      { id: uuid(), historialId: historialCentroIds[0], fecha: new Date('2026-06-12'), motivo: 'vacunacion', diagnostico: 'Paciente saludable', notas: 'Vacunación anual completa. Sin complicaciones.', veterinarioNombre: 'Dr. Carlos Mendoza', veterinarioId: adminCentroId },
      { id: uuid(), historialId: historialCentroIds[0], fecha: new Date('2026-05-01'), motivo: 'revision', diagnostico: 'Infección de oído', notas: 'Se recetó antibiótico tópico. Control en 7 días.', veterinarioNombre: 'Dr. Ana Torres', veterinarioId: vetCentro1Id },
      { id: uuid(), historialId: historialCentroIds[0], fecha: new Date('2026-03-15'), motivo: 'cirugia', diagnostico: 'Luxación de rótula', notas: 'Cirugía exitosa. Reposo por 4 semanas.', veterinarioNombre: 'Dr. Carlos Mendoza', veterinarioId: adminCentroId },
      { id: uuid(), historialId: historialCentroIds[1], fecha: new Date('2026-06-10'), motivo: 'control', diagnostico: 'Control de peso', notas: 'Peso estable. Continuar dieta.', veterinarioNombre: 'Dr. Ana Torres', veterinarioId: vetCentro1Id },
    ],
  });

  const historialPetcareIds = Array.from({ length: 2 }, () => uuid());
  const historialesPetcare = [
    { id: historialPetcareIds[0], pacienteId: pacientePetcareIds[0], pacienteNombre: 'Simba', especie: 'gato', raza: 'Mestizo' },
    { id: historialPetcareIds[1], pacienteId: pacientePetcareIds[2], pacienteNombre: 'Pelusa', especie: 'gato', raza: 'Persa' },
  ].map(h => ({ ...h, clinicaId: clinicaPetcareId }));

  await prisma.historial.createMany({ data: historialesPetcare });

  await prisma.visita.createMany({
    data: [
      { id: uuid(), historialId: historialPetcareIds[0], fecha: new Date('2026-06-20'), motivo: 'desparasitacion', diagnostico: 'Paciente saludable', notas: 'Desparasitación oral. Sin novedades.', veterinarioNombre: 'Dr. Pedro Sánchez', veterinarioId: vetPetcareId },
      { id: uuid(), historialId: historialPetcareIds[1], fecha: new Date('2026-06-18'), motivo: 'revision', diagnostico: 'Conjuntivitis leve', notas: 'Se recetó colirio antibiótico. Control en 5 días.', veterinarioNombre: 'María López', veterinarioId: adminPetcareId },
    ],
  });

  const medicamentoIds = Array.from({ length: 10 }, () => uuid());
  await prisma.medicamento.createMany({
    data: [
      { id: medicamentoIds[0], nombre: 'Amoxicilina', laboratorio: 'Genfar', stock: 120, stockMinimo: 20, precio: 25.00, expiracion: 'Dic 2027', descripcion: 'Antibiótico de amplio espectro', presentacion: 'Tabletas 500mg', clinicaId: clinicaCentroId },
      { id: medicamentoIds[1], nombre: 'Meloxicam', laboratorio: 'Bayer', stock: 8, stockMinimo: 15, precio: 45.00, expiracion: 'Mar 2027', descripcion: 'Antiinflamatorio no esteroideo', presentacion: 'Solución 0.5mg/kg', clinicaId: clinicaCentroId },
      { id: medicamentoIds[2], nombre: 'Prednisona', laboratorio: 'Pfizer', stock: 45, stockMinimo: 10, precio: 32.50, expiracion: 'Ago 2027', descripcion: 'Corticosteroide', presentacion: 'Tabletas 20mg', clinicaId: clinicaCentroId },
      { id: medicamentoIds[3], nombre: 'Carprofeno', laboratorio: 'Zoetis', stock: 5, stockMinimo: 15, precio: 55.00, expiracion: 'Jul 2027', descripcion: 'Analgésico y antiinflamatorio', presentacion: 'Tabletas 100mg', clinicaId: clinicaCentroId },
      { id: medicamentoIds[4], nombre: 'Drontal', laboratorio: 'Bayer', stock: 60, stockMinimo: 25, precio: 35.00, expiracion: 'Nov 2027', descripcion: 'Desparasitante oral', presentacion: 'Tabletas', clinicaId: clinicaCentroId },
      { id: medicamentoIds[5], nombre: 'Revolution', laboratorio: 'Zoetis', stock: 30, stockMinimo: 10, precio: 85.00, expiracion: 'Sep 2027', descripcion: 'Antiparasitario tópico', presentacion: 'Solución spot-on', clinicaId: clinicaCentroId },
      { id: medicamentoIds[6], nombre: 'Fortiflora', laboratorio: 'Purina', stock: 3, stockMinimo: 10, precio: 65.00, expiracion: 'Oct 2027', descripcion: 'Probiótico para mascotas', presentacion: 'Sobres 1g', clinicaId: clinicaCentroId },
      { id: medicamentoIds[7], nombre: 'Rimadyl', laboratorio: 'Zoetis', stock: 25, stockMinimo: 10, precio: 48.00, expiracion: 'Jun 2027', descripcion: 'Analgésico para artrosis', presentacion: 'Tabletas 75mg', clinicaId: clinicaCentroId },
      { id: medicamentoIds[8], nombre: 'Ivermectina', laboratorio: 'Genfar', stock: 15, stockMinimo: 5, precio: 18.00, expiracion: 'Dic 2027', descripcion: 'Antiparasitario oral', presentacion: 'Tabletas 6mg', clinicaId: clinicaPetcareId },
      { id: medicamentoIds[9], nombre: 'Colirio Antibiótico', laboratorio: 'Laboratorio Oftálmico', stock: 10, stockMinimo: 3, precio: 35.00, expiracion: 'Sep 2027', descripcion: 'Antibiótico oftálmico', presentacion: 'Frasco 10ml', clinicaId: clinicaPetcareId },
    ],
  });

  await prisma.configuracion.createMany({
    data: [
      {
        id: uuid(),
        clinicaId: clinicaCentroId,
        nombreClinica: 'Vetxo Centro',
        direccion: 'Av. Principal 123, Caracas',
        telefono: '+58 412 999 8777',
        email: 'contacto@vetxocentro.com',
        horario: {
          lunes: { inicio: '09:00', fin: '18:00', activo: true },
          martes: { inicio: '09:00', fin: '18:00', activo: true },
          miercoles: { inicio: '09:00', fin: '18:00', activo: true },
          jueves: { inicio: '09:00', fin: '18:00', activo: true },
          viernes: { inicio: '09:00', fin: '18:00', activo: true },
          sabado: { inicio: '09:00', fin: '13:00', activo: true },
          domingo: { inicio: '', fin: '', activo: false },
        },
        pluginsActivos: [],
        notificaciones: { recordatorioCitas: true, nuevoPaciente: true, stockBajo: true },
        tema: 'light',
      },
      {
        id: uuid(),
        clinicaId: clinicaPetcareId,
        nombreClinica: 'PetCare Caracas',
        direccion: 'Av. Principal 123, Caracas',
        telefono: '+58 412 999 8777',
        email: 'contacto@petcare.com',
        horario: {
          lunes: { inicio: '09:00', fin: '18:00', activo: true },
          martes: { inicio: '09:00', fin: '18:00', activo: true },
          miercoles: { inicio: '09:00', fin: '18:00', activo: true },
          jueves: { inicio: '09:00', fin: '18:00', activo: true },
          viernes: { inicio: '09:00', fin: '18:00', activo: true },
          sabado: { inicio: '09:00', fin: '13:00', activo: true },
          domingo: { inicio: '', fin: '', activo: false },
        },
        notificaciones: { recordatorioCitas: true, nuevoPaciente: true, stockBajo: true },
        tema: 'light',
      },
    ],
  });

  console.log('--- Seed completed ---');
  console.log('Todos los IDs son UUID v4');
  console.log('');
  console.log('Planes:');
  console.log(`  Free       → ${planFreeId}`);
  console.log(`  Pro        → ${planProId}`);
  console.log(`  Stellar    → ${planStellarId}`);
  console.log(`  Enterprise → ${planEnterpriseId}`);
  console.log('');
  console.log('Clínicas:');
  console.log(`  Vetxo Platform (OWNER) → ${clinicaAdminId}`);
  console.log(`  Vetxo Centro  (Pro)         → ${clinicaCentroId}`);
  console.log(`  PetCare Caracas  (Free)     → ${clinicaPetcareId}`);
  console.log('');
  console.log('Usuarios (pass: password123):');
  console.log(`  super@vetxo.com      OWNER  → ${superAdminId}`);
  console.log(`  carlos@vetxo.com     ADMIN        → ${adminCentroId}`);
  console.log(`  maria@petcare.com    ADMIN        → ${adminPetcareId}`);
  console.log(`  ana@vetxo.com        VETERINARIO  → ${vetCentro1Id}`);
  console.log(`  luis@vetxo.com       VETERINARIO  → ${vetCentro2Id}`);
  console.log(`  pedro@petcare.com    VETERINARIO  → ${vetPetcareId}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
