CREATE TYPE "campaign_status" AS ENUM('activa', 'diseno', 'planeada', 'terminada');--> statement-breakpoint
CREATE TYPE "content_stage" AS ENUM('idea', 'guion', 'grabado', 'edicion', 'aprobado', 'publicado');--> statement-breakpoint
CREATE TYPE "script_status" AS ENUM('borrador', 'por_aprobar', 'aprobado', 'grabado');--> statement-breakpoint
CREATE TYPE "shoot_type" AS ENUM('grabacion', 'foto', 'entrega');--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"canal" text NOT NULL,
	"estado" "campaign_status" DEFAULT 'planeada'::"campaign_status" NOT NULL,
	"inicio" date,
	"resultado" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "campaigns" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "content_pieces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"titulo" text NOT NULL,
	"formato" text NOT NULL,
	"canal" text NOT NULL,
	"etapa" "content_stage" DEFAULT 'idea'::"content_stage" NOT NULL,
	"fecha" date NOT NULL,
	"responsable" "team_role" DEFAULT 'produccion'::"team_role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "content_pieces" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "scripts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"piece_id" uuid,
	"titulo" text NOT NULL,
	"formato" text NOT NULL,
	"canal" text NOT NULL,
	"estado" "script_status" DEFAULT 'borrador'::"script_status" NOT NULL,
	"duracion" text DEFAULT '' NOT NULL,
	"gancho" text DEFAULT '' NOT NULL,
	"cta" text DEFAULT '' NOT NULL,
	"notas" text DEFAULT '' NOT NULL,
	"escenas" jsonb DEFAULT '[]' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "scripts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "shoot_scripts" (
	"shoot_id" uuid,
	"script_id" uuid,
	CONSTRAINT "shoot_scripts_pkey" PRIMARY KEY("shoot_id","script_id")
);
--> statement-breakpoint
ALTER TABLE "shoot_scripts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "shoots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"tipo" "shoot_type" NOT NULL,
	"titulo" text NOT NULL,
	"fecha" date NOT NULL,
	"hora" text NOT NULL,
	"duracion" integer NOT NULL,
	"lugar" text DEFAULT '' NOT NULL,
	"notas" text DEFAULT '' NOT NULL,
	"hecho" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shoots" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "script_id" uuid;--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "content_pieces" ADD CONSTRAINT "content_pieces_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_script_id_scripts_id_fkey" FOREIGN KEY ("script_id") REFERENCES "scripts"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "scripts" ADD CONSTRAINT "scripts_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "scripts" ADD CONSTRAINT "scripts_piece_id_content_pieces_id_fkey" FOREIGN KEY ("piece_id") REFERENCES "content_pieces"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "scripts" ADD CONSTRAINT "scripts_created_by_profiles_id_fkey" FOREIGN KEY ("created_by") REFERENCES "profiles"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "shoot_scripts" ADD CONSTRAINT "shoot_scripts_shoot_id_shoots_id_fkey" FOREIGN KEY ("shoot_id") REFERENCES "shoots"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "shoot_scripts" ADD CONSTRAINT "shoot_scripts_script_id_scripts_id_fkey" FOREIGN KEY ("script_id") REFERENCES "scripts"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "shoots" ADD CONSTRAINT "shoots_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "shoots" ADD CONSTRAINT "shoots_created_by_profiles_id_fkey" FOREIGN KEY ("created_by") REFERENCES "profiles"("id") ON DELETE SET NULL;