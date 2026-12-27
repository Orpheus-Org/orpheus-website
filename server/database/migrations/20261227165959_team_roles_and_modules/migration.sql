CREATE TYPE "team_role" AS ENUM('direccion', 'desarrollo', 'produccion', 'ventas');--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "modulos" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "team_role" "team_role";--> statement-breakpoint
-- Hand-written: until now every team account could do everything, so existing
-- ones keep that reach as `direccion`. Narrow a person's role afterwards if needed.
UPDATE "profiles" SET "team_role" = 'direccion' WHERE "role" = 'equipo';--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_team_role_matches_role" CHECK (("role" = 'equipo') = ("team_role" is not null));