CREATE TYPE "lead_interest" AS ENUM('caliente', 'tibio', 'frio');--> statement-breakpoint
CREATE TYPE "lead_payment" AS ENUM('mensual', 'anual');--> statement-breakpoint
CREATE TYPE "lead_stage" AS ENUM('nuevo', 'contactado', 'diagnostico', 'propuesta', 'negociacion', 'ganado', 'perdido');--> statement-breakpoint
CREATE TABLE "appointments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"lead_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"modalidad" text NOT NULL,
	"fecha" date NOT NULL,
	"hora" text NOT NULL,
	"duracion" integer DEFAULT 60 NOT NULL,
	"notas" text DEFAULT '' NOT NULL,
	"hecha" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "appointments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "commission_scheme" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"mensual" real NOT NULL,
	"anual" real NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "commission_scheme_single_row" CHECK ("id" = 1)
);
--> statement-breakpoint
ALTER TABLE "commission_scheme" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"empresa" text NOT NULL,
	"contacto" text DEFAULT '' NOT NULL,
	"correo" text,
	"whatsapp" text,
	"origen" text NOT NULL,
	"interes" "lead_interest" DEFAULT 'tibio'::"lead_interest" NOT NULL,
	"etapa" "lead_stage" DEFAULT 'nuevo'::"lead_stage" NOT NULL,
	"items" text[] DEFAULT '{}'::text[] NOT NULL,
	"accion" text DEFAULT '' NOT NULL,
	"fecha_accion" date,
	"notas" text DEFAULT '' NOT NULL,
	"cobrado" integer,
	"pago" "lead_payment" DEFAULT 'mensual'::"lead_payment" NOT NULL,
	"owner_id" uuid,
	"brief_answers" jsonb,
	"brief_at" timestamp with time zone,
	"cliente_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "leads" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_created_by_profiles_id_fkey" FOREIGN KEY ("created_by") REFERENCES "profiles"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "commission_scheme" ADD CONSTRAINT "commission_scheme_updated_by_profiles_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "profiles"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_owner_id_profiles_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "profiles"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE SET NULL;