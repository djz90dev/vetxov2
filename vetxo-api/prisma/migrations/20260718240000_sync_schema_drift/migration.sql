-- CreateEnum
CREATE TYPE "TipoInmunizacion" AS ENUM ('VACUNA', 'DESPARASITACION');
-- CreateEnum
CREATE TYPE "EstadoHospitalizacion" AS ENUM ('activa', 'dada_de_alta', 'trasladada');
-- CreateEnum
CREATE TYPE "KardexTipo" AS ENUM ('medicamento', 'procedimiento', 'observacion', 'constante_vital');
-- AlterEnum
BEGIN;
CREATE TYPE "Rol_new" AS ENUM ('OWNER', 'ADMIN', 'VETERINARIO');
ALTER TABLE "public"."usuarios" ALTER COLUMN "rol" DROP DEFAULT;
ALTER TABLE "usuarios" ALTER COLUMN "rol" TYPE "Rol_new" USING ("rol"::text::"Rol_new");
ALTER TYPE "Rol" RENAME TO "Rol_old";
ALTER TYPE "Rol_new" RENAME TO "Rol";
DROP TYPE "public"."Rol_old";
ALTER TABLE "usuarios" ALTER COLUMN "rol" SET DEFAULT 'VETERINARIO';
COMMIT;
-- DropForeignKey
ALTER TABLE "usuarios" DROP CONSTRAINT "usuarios_clinica_id_fkey";
-- AlterTable
ALTER TABLE "citas" ADD COLUMN     "activo" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "sede_id" TEXT;
-- AlterTable
ALTER TABLE "configuracion" ADD COLUMN     "logo" TEXT,
ADD COLUMN     "plugins_activos" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "promedio_tiempo_por_paciente" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "recordatorios_whatsapp" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "rif" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "website" TEXT NOT NULL DEFAULT '',
ALTER COLUMN "direccion" SET DEFAULT '',
ALTER COLUMN "telefono" SET DEFAULT '',
ALTER COLUMN "email" SET DEFAULT '';
-- AlterTable
ALTER TABLE "historiales" ADD COLUMN     "activo" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "sede_id" TEXT;
-- AlterTable
ALTER TABLE "medicamentos" ADD COLUMN     "activo" BOOLEAN NOT NULL DEFAULT true;
-- AlterTable
ALTER TABLE "notificaciones" ADD COLUMN     "sede_id" TEXT;
-- AlterTable
ALTER TABLE "pacientes" ADD COLUMN     "esterilizado" BOOLEAN NOT NULL DEFAULT false;
-- AlterTable
ALTER TABLE "recordatorios" ADD COLUMN     "sede_id" TEXT;
-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "colegiatura" TEXT,
ADD COLUMN     "google_id" TEXT,
ADD COLUMN     "provider" TEXT NOT NULL DEFAULT 'local',
ALTER COLUMN "clinica_id" DROP NOT NULL,
ALTER COLUMN "password" DROP NOT NULL;
-- AlterTable
ALTER TABLE "visitas" ADD COLUMN     "hallazgos" TEXT,
ADD COLUMN     "peso" DOUBLE PRECISION,
ADD COLUMN     "precio" DOUBLE PRECISION;
-- CreateTable
CREATE TABLE "sedes" (
    "id" TEXT NOT NULL,
    "clinica_id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "direccion" TEXT,
    "telefono" TEXT,
    "horario" JSONB,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sedes_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "usuario_sedes" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "sede_id" TEXT NOT NULL,
    "rol" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "usuario_sedes_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),
    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "hospitalizaciones" (
    "id" TEXT NOT NULL,
    "clinica_id" TEXT NOT NULL,
    "sede_id" TEXT,
    "paciente_id" TEXT NOT NULL,
    "historial_id" TEXT,
    "veterinario_id" TEXT,
    "ingreso" TIMESTAMP(3) NOT NULL,
    "egreso" TIMESTAMP(3),
    "motivo" TEXT NOT NULL,
    "diagnostico" TEXT,
    "estado" "EstadoHospitalizacion" NOT NULL DEFAULT 'activa',
    "jaula" TEXT,
    "notas" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "hospitalizaciones_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "kardex_items" (
    "id" TEXT NOT NULL,
    "hospitalizacion_id" TEXT NOT NULL,
    "tipo" "KardexTipo" NOT NULL,
    "descripcion" TEXT NOT NULL,
    "dosis" TEXT,
    "via" TEXT,
    "frecuencia" TEXT,
    "administradoPor" TEXT,
    "constanteVital" JSONB,
    "aplicadoEn" TIMESTAMP(3) NOT NULL,
    "observaciones" TEXT,
    "programadoPara" TIMESTAMP(3),
    "completado" BOOLEAN NOT NULL DEFAULT false,
    "skipped" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "kardex_items_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "stock_sedes" (
    "id" TEXT NOT NULL,
    "medicamento_id" TEXT NOT NULL,
    "sede_id" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL DEFAULT 0,
    "stock_minimo" INTEGER NOT NULL DEFAULT 5,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "stock_sedes_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "movimientos_stock" (
    "id" TEXT NOT NULL,
    "medicamento_id" TEXT NOT NULL,
    "sede_origen_id" TEXT NOT NULL,
    "sede_destino_id" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "motivo" TEXT,
    "usuario_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "movimientos_stock_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "inmunizaciones" (
    "id" TEXT NOT NULL,
    "clinica_id" TEXT NOT NULL,
    "sede_id" TEXT,
    "paciente_id" TEXT NOT NULL,
    "visita_id" TEXT,
    "historial_id" TEXT,
    "tipo" "TipoInmunizacion" NOT NULL,
    "producto" TEXT NOT NULL,
    "fecha_aplicacion" TIMESTAMP(3) NOT NULL,
    "dosis" TEXT,
    "lote" TEXT,
    "fabricante" TEXT,
    "veterinario_nombre" TEXT NOT NULL,
    "proxima_dosis" TIMESTAMP(3),
    "notas" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "inmunizaciones_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "dietas" (
    "id" TEXT NOT NULL,
    "clinica_id" TEXT NOT NULL,
    "sede_id" TEXT,
    "paciente_id" TEXT,
    "nombre" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "peso_actual" DOUBLE PRECISION,
    "peso_ideal" DOUBLE PRECISION,
    "calorias_diarias" DOUBLE PRECISION,
    "proteinas_g" DOUBLE PRECISION,
    "grasas_g" DOUBLE PRECISION,
    "carbohidratos_g" DOUBLE PRECISION,
    "frecuencia" TEXT,
    "alimento_recomendado" TEXT,
    "notas" TEXT,
    "fecha_inicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_fin" TIMESTAMP(3),
    "fecha_proxima_evaluacion" TIMESTAMP(3),
    "es_plantilla" BOOLEAN NOT NULL DEFAULT false,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "dietas_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "servicios_peluqueria" (
    "id" TEXT NOT NULL,
    "clinica_id" TEXT NOT NULL,
    "sede_id" TEXT,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "duracion_minutos" INTEGER,
    "precio_base" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "precios" JSONB,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "servicios_peluqueria_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "citas_peluqueria" (
    "id" TEXT NOT NULL,
    "clinica_id" TEXT NOT NULL,
    "sede_id" TEXT,
    "paciente_id" TEXT NOT NULL,
    "servicio_id" TEXT NOT NULL,
    "fecha" TEXT NOT NULL,
    "hora" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'pendiente',
    "notas" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "citas_peluqueria_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "clinica_id" TEXT NOT NULL,
    "sede_id" TEXT,
    "usuario_id" TEXT NOT NULL,
    "usuario_nombre" TEXT NOT NULL,
    "accion" TEXT NOT NULL,
    "entidad" TEXT NOT NULL,
    "entidad_id" TEXT NOT NULL,
    "entidad_nombre" TEXT,
    "detalles" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);
-- CreateIndex
CREATE UNIQUE INDEX "sedes_clinica_id_nombre_key" ON "sedes"("clinica_id", "nombre");
-- CreateIndex
CREATE UNIQUE INDEX "usuario_sedes_usuario_id_sede_id_key" ON "usuario_sedes"("usuario_id", "sede_id");
-- CreateIndex
CREATE INDEX "refresh_tokens_usuario_id_idx" ON "refresh_tokens"("usuario_id");
-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");
-- CreateIndex
CREATE INDEX "hospitalizaciones_clinica_id_estado_idx" ON "hospitalizaciones"("clinica_id", "estado");
-- CreateIndex
CREATE INDEX "hospitalizaciones_paciente_id_idx" ON "hospitalizaciones"("paciente_id");
-- CreateIndex
CREATE INDEX "kardex_items_hospitalizacion_id_aplicadoEn_idx" ON "kardex_items"("hospitalizacion_id", "aplicadoEn");
-- CreateIndex
CREATE INDEX "kardex_items_hospitalizacion_id_programadoPara_idx" ON "kardex_items"("hospitalizacion_id", "programadoPara");
-- CreateIndex
CREATE UNIQUE INDEX "stock_sedes_medicamento_id_sede_id_key" ON "stock_sedes"("medicamento_id", "sede_id");
-- CreateIndex
CREATE INDEX "movimientos_stock_medicamento_id_idx" ON "movimientos_stock"("medicamento_id");
-- CreateIndex
CREATE INDEX "movimientos_stock_sede_origen_id_idx" ON "movimientos_stock"("sede_origen_id");
-- CreateIndex
CREATE INDEX "movimientos_stock_sede_destino_id_idx" ON "movimientos_stock"("sede_destino_id");
-- CreateIndex
CREATE INDEX "inmunizaciones_paciente_id_fecha_aplicacion_idx" ON "inmunizaciones"("paciente_id", "fecha_aplicacion");
-- CreateIndex
CREATE INDEX "inmunizaciones_clinica_id_proxima_dosis_idx" ON "inmunizaciones"("clinica_id", "proxima_dosis");
-- CreateIndex
CREATE INDEX "dietas_clinica_id_paciente_id_idx" ON "dietas"("clinica_id", "paciente_id");
-- CreateIndex
CREATE INDEX "citas_peluqueria_clinica_id_paciente_id_idx" ON "citas_peluqueria"("clinica_id", "paciente_id");
-- CreateIndex
CREATE INDEX "citas_peluqueria_clinica_id_fecha_idx" ON "citas_peluqueria"("clinica_id", "fecha");
-- CreateIndex
CREATE INDEX "audit_logs_clinica_id_created_at_idx" ON "audit_logs"("clinica_id", "created_at");
-- CreateIndex
CREATE UNIQUE INDEX "citas_sede_id_fecha_hora_key" ON "citas"("sede_id", "fecha", "hora");
-- CreateIndex
CREATE UNIQUE INDEX "usuarios_google_id_key" ON "usuarios"("google_id");
-- AddForeignKey
ALTER TABLE "sedes" ADD CONSTRAINT "sedes_clinica_id_fkey" FOREIGN KEY ("clinica_id") REFERENCES "clinicas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_clinica_id_fkey" FOREIGN KEY ("clinica_id") REFERENCES "clinicas"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "usuario_sedes" ADD CONSTRAINT "usuario_sedes_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "usuario_sedes" ADD CONSTRAINT "usuario_sedes_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "citas" ADD CONSTRAINT "citas_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "historiales" ADD CONSTRAINT "historiales_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "recordatorios" ADD CONSTRAINT "recordatorios_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "hospitalizaciones" ADD CONSTRAINT "hospitalizaciones_clinica_id_fkey" FOREIGN KEY ("clinica_id") REFERENCES "clinicas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "hospitalizaciones" ADD CONSTRAINT "hospitalizaciones_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "hospitalizaciones" ADD CONSTRAINT "hospitalizaciones_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "pacientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "hospitalizaciones" ADD CONSTRAINT "hospitalizaciones_historial_id_fkey" FOREIGN KEY ("historial_id") REFERENCES "historiales"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "hospitalizaciones" ADD CONSTRAINT "hospitalizaciones_veterinario_id_fkey" FOREIGN KEY ("veterinario_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "kardex_items" ADD CONSTRAINT "kardex_items_hospitalizacion_id_fkey" FOREIGN KEY ("hospitalizacion_id") REFERENCES "hospitalizaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "stock_sedes" ADD CONSTRAINT "stock_sedes_medicamento_id_fkey" FOREIGN KEY ("medicamento_id") REFERENCES "medicamentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "stock_sedes" ADD CONSTRAINT "stock_sedes_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "movimientos_stock" ADD CONSTRAINT "movimientos_stock_medicamento_id_fkey" FOREIGN KEY ("medicamento_id") REFERENCES "medicamentos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "movimientos_stock" ADD CONSTRAINT "movimientos_stock_sede_origen_id_fkey" FOREIGN KEY ("sede_origen_id") REFERENCES "sedes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "movimientos_stock" ADD CONSTRAINT "movimientos_stock_sede_destino_id_fkey" FOREIGN KEY ("sede_destino_id") REFERENCES "sedes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "movimientos_stock" ADD CONSTRAINT "movimientos_stock_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "inmunizaciones" ADD CONSTRAINT "inmunizaciones_clinica_id_fkey" FOREIGN KEY ("clinica_id") REFERENCES "clinicas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "inmunizaciones" ADD CONSTRAINT "inmunizaciones_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "inmunizaciones" ADD CONSTRAINT "inmunizaciones_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "pacientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "inmunizaciones" ADD CONSTRAINT "inmunizaciones_visita_id_fkey" FOREIGN KEY ("visita_id") REFERENCES "visitas"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "inmunizaciones" ADD CONSTRAINT "inmunizaciones_historial_id_fkey" FOREIGN KEY ("historial_id") REFERENCES "historiales"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "dietas" ADD CONSTRAINT "dietas_clinica_id_fkey" FOREIGN KEY ("clinica_id") REFERENCES "clinicas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "dietas" ADD CONSTRAINT "dietas_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "dietas" ADD CONSTRAINT "dietas_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "pacientes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "servicios_peluqueria" ADD CONSTRAINT "servicios_peluqueria_clinica_id_fkey" FOREIGN KEY ("clinica_id") REFERENCES "clinicas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "servicios_peluqueria" ADD CONSTRAINT "servicios_peluqueria_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "citas_peluqueria" ADD CONSTRAINT "citas_peluqueria_clinica_id_fkey" FOREIGN KEY ("clinica_id") REFERENCES "clinicas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "citas_peluqueria" ADD CONSTRAINT "citas_peluqueria_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "citas_peluqueria" ADD CONSTRAINT "citas_peluqueria_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "pacientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "citas_peluqueria" ADD CONSTRAINT "citas_peluqueria_servicio_id_fkey" FOREIGN KEY ("servicio_id") REFERENCES "servicios_peluqueria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_clinica_id_fkey" FOREIGN KEY ("clinica_id") REFERENCES "clinicas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
