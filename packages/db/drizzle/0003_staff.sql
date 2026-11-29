ALTER TYPE "public"."user_role" ADD VALUE 'staff' BEFORE 'admin';--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "permissions" text[] DEFAULT '{}' NOT NULL;