CREATE TYPE "public"."fulfillment" AS ENUM('courier', 'pickup');--> statement-breakpoint
ALTER TYPE "public"."payment_method" ADD VALUE 'transfer';--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "fulfillment" "fulfillment" DEFAULT 'courier' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "brand" text;