-- Add slug to clinicas
ALTER TABLE "clinicas" ADD COLUMN "slug" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "clinicas_slug_key" ON "clinicas"("slug");

-- Add booking to configuracion
ALTER TABLE "configuracion" ADD COLUMN "booking" JSONB NOT NULL DEFAULT '{}';
