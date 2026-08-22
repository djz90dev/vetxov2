-- AlterTable
ALTER TABLE "clinicas" ADD COLUMN     "binance_invoice_id" TEXT,
ADD COLUMN     "next_billing_at" TIMESTAMP(3),
ADD COLUMN     "payment_method" TEXT,
ADD COLUMN     "paypal_order_id" TEXT;
