import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PatientsService } from './patients.service';
import { PrismaService } from '@/prisma/prisma.service';
import { SubscriptionService } from '@/subscription/subscription.service';

describe('PatientsService', () => {
  let service: PatientsService;
  let prisma: any;
  let subscription: any;

  const mockPatient = {
    id: 'patient-1',
    clinicaId: 'clinica-1',
    nombre: 'Max',
    especie: 'perro',
    raza: 'Labrador',
    sexo: 'macho',
    dueno: 'Laura García',
    activo: true,
    createdAt: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      $transaction: jest.fn((arg: any) =>
        typeof arg === 'function' ? arg(prisma) : Promise.all(arg),
      ),
      paciente: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      historial: {
        create: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    subscription = {
      checkCanCreate: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatientsService,
        { provide: PrismaService, useValue: prisma },
        { provide: SubscriptionService, useValue: subscription },
      ],
    }).compile();

    service = module.get<PatientsService>(PatientsService);
  });

  describe('findAll', () => {
    it('should return paginated patients for a clinic', async () => {
      prisma.paciente.findMany.mockResolvedValue([mockPatient]);
      prisma.paciente.count.mockResolvedValue(1);

      const result = await service.findAll('clinica-1', { page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(prisma.paciente.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ clinicaId: 'clinica-1' }) }),
      );
    });

    it('should search by name or owner', async () => {
      prisma.paciente.findMany.mockResolvedValue([]);
      prisma.paciente.count.mockResolvedValue(0);

      await service.findAll('clinica-1', { search: 'Max' });

      expect(prisma.paciente.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({ nombre: expect.anything() }),
              expect.objectContaining({ dueno: expect.anything() }),
            ]),
          }),
        }),
      );
    });

    it('should filter by especie', async () => {
      prisma.paciente.findMany.mockResolvedValue([]);
      prisma.paciente.count.mockResolvedValue(0);

      await service.findAll('clinica-1', { especie: 'gato' });

      expect(prisma.paciente.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ especie: 'gato' }),
        }),
      );
    });

    it('should bypass clinicaId for OWNER', async () => {
      prisma.paciente.findMany.mockResolvedValue([]);
      prisma.paciente.count.mockResolvedValue(0);

      await service.findAll('clinica-1', { clinicaId: 'clinica-2' }, 'OWNER' as any);

      expect(prisma.paciente.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ clinicaId: 'clinica-2' }),
        }),
      );
    });
  });

  describe('findOwners', () => {
    it('should return unique owners from active patients with latest data', async () => {
      prisma.paciente.findMany.mockResolvedValue([
        { dueno: 'Laura García', identificacion: 'V-1', telefono: '555', email: 'a@b.com', direccion: 'Calle 1' },
        { dueno: 'laura garcía', identificacion: 'V-2', telefono: '777', email: 'c@d.com', direccion: 'Calle 2' },
        { dueno: 'Carlos Ruiz', identificacion: null, telefono: null, email: null, direccion: null },
      ]);

      const result = await service.findOwners('clinica-1');

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(expect.objectContaining({ dueno: 'Carlos Ruiz' }));
      expect(result[1]).toEqual(expect.objectContaining({ dueno: 'Laura García', telefono: '555' }));
      expect(prisma.paciente.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { clinicaId: 'clinica-1', activo: true } }),
      );
    });
  });

  describe('findOne', () => {
    it('should return patient if found', async () => {
      prisma.paciente.findUnique.mockResolvedValue(mockPatient);
      const result = await service.findOne('patient-1');
      expect(result).toEqual(mockPatient);
    });

    it('should throw if not found', async () => {
      prisma.paciente.findUnique.mockResolvedValue(null);
      await expect(service.findOne('bad-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create patient and historial', async () => {
      prisma.paciente.create.mockResolvedValue(mockPatient);
      prisma.paciente.findUnique.mockResolvedValue(mockPatient);

      const result = await service.create('clinica-1', {
        nombre: 'Max', especie: 'perro', raza: 'Labrador', sexo: 'macho', dueno: 'Laura García',
      });

      expect(result).toEqual(mockPatient);
      expect(prisma.historial.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ pacienteId: 'patient-1' }),
        }),
      );
    });

    it('should check plan limit on create', async () => {
      prisma.paciente.create.mockResolvedValue(mockPatient);
      prisma.paciente.findUnique.mockResolvedValue(mockPatient);

      await service.create('clinica-1', {
        nombre: 'Max', especie: 'perro', raza: 'Labrador', sexo: 'macho', dueno: 'Laura García',
      });

      expect(subscription.checkCanCreate).toHaveBeenCalledWith('clinica-1', 'paciente');
    });
  });

  describe('update', () => {
    it('should throw if patient not found', async () => {
      prisma.paciente.findUnique.mockResolvedValue(null);
      await expect(service.update('bad-id', { nombre: 'New' })).rejects.toThrow(NotFoundException);
    });

    it('should update patient data and sync historial', async () => {
      prisma.paciente.findUnique.mockResolvedValue(mockPatient);
      prisma.paciente.update.mockResolvedValue({ ...mockPatient, nombre: 'Max Updated' });
      prisma.historial.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.update('patient-1', { nombre: 'Max Updated' });
      expect(result.nombre).toBe('Max Updated');
      expect(prisma.historial.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { pacienteId: 'patient-1' }, data: { pacienteNombre: 'Max Updated' } }),
      );
    });

    it('should not touch historial when sync fields are unchanged', async () => {
      prisma.paciente.findUnique.mockResolvedValue(mockPatient);
      prisma.paciente.update.mockResolvedValue({ ...mockPatient, telefono: '999' });

      await service.update('patient-1', { telefono: '999' });
      expect(prisma.historial.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('remove (soft-delete)', () => {
    it('should throw if patient not found', async () => {
      prisma.paciente.findUnique.mockResolvedValue(null);
      await expect(service.remove('bad-id')).rejects.toThrow(NotFoundException);
    });

    it('should set activo to false on patient and historial', async () => {
      prisma.paciente.findUnique.mockResolvedValue(mockPatient);
      prisma.paciente.update.mockResolvedValue({ ...mockPatient, activo: false });
      prisma.historial.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.remove('patient-1');
      expect(result[0].activo).toBe(false);
      expect(prisma.paciente.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { activo: false } }),
      );
      expect(prisma.historial.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { pacienteId: 'patient-1' }, data: { activo: false } }),
      );
    });

    it('should block cross-clinic access for non-OWNER', async () => {
      const otherClinicPatient = { ...mockPatient, clinicaId: 'clinica-2' };
      prisma.paciente.findUnique.mockResolvedValue(otherClinicPatient);
      await expect(service.remove('patient-1', 'clinica-1', 'ADMIN' as any)).rejects.toThrow(NotFoundException);
    });
  });
});
