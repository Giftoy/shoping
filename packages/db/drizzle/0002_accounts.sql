CREATE TYPE "public"."shop_status" AS ENUM('pending', 'active', 'suspended');--> statement-breakpoint
ALTER TABLE "shops" ADD COLUMN "status" "shop_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "shops" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "shops" ADD COLUMN "legal_id" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "banned" boolean DEFAULT false NOT NULL;