CREATE TYPE "module_kind" AS ENUM('flujos', 'pruebas', 'documentacion');--> statement-breakpoint
CREATE TYPE "support_author" AS ENUM('cliente', 'equipo');--> statement-breakpoint
CREATE TYPE "support_kind" AS ENUM('duda', 'cambio', 'acuerdo');--> statement-breakpoint
CREATE TABLE "client_kpis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"valor" text NOT NULL,
	"delta" text,
	"serie" jsonb DEFAULT '[]' NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "client_kpis" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "client_recommendations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "client_recommendations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "client_weekly_series" (
	"cliente_id" uuid PRIMARY KEY,
	"titulo" text NOT NULL,
	"unidad" text DEFAULT '' NOT NULL,
	"datos" jsonb DEFAULT '[]' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "client_weekly_series" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "module_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"modulo" "module_kind" NOT NULL,
	"title" text NOT NULL,
	"estado" text,
	"payload" jsonb DEFAULT '{}' NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "module_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "support_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"author" "support_author" NOT NULL,
	"author_id" uuid,
	"kind" "support_kind",
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "support_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_kpis" ADD CONSTRAINT "client_kpis_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "client_recommendations" ADD CONSTRAINT "client_recommendations_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "client_weekly_series" ADD CONSTRAINT "client_weekly_series_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "module_items" ADD CONSTRAINT "module_items_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "support_messages" ADD CONSTRAINT "support_messages_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "support_messages" ADD CONSTRAINT "support_messages_author_id_profiles_id_fkey" FOREIGN KEY ("author_id") REFERENCES "profiles"("id") ON DELETE SET NULL;