CREATE TYPE "public"."store_payment" AS ENUM('cash', 'tbc', 'bog');--> statement-breakpoint
ALTER TYPE "public"."fulfillment" ADD VALUE 'store';--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "store_payment" "store_payment";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "sold_by_id" text;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_sold_by_id_user_id_fk" FOREIGN KEY ("sold_by_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;