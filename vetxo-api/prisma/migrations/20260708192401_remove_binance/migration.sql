/*
  Warnings:

  - You are about to drop the column `binance_invoice_id` on the `clinicas` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "clinicas" DROP COLUMN "binance_invoice_id";

-- AlterTable
ALTER TABLE "configuracion" ALTER COLUMN "direccion" SET DEFAULT 'Av. Principal 123, Caracas',
ALTER COLUMN "telefono" SET DEFAULT '+58 412 999 888 777';
