CREATE TYPE "doc_form_status" AS ENUM('pendiente', 'borrador', 'revision', 'listo');--> statement-breakpoint
CREATE TABLE "client_doc_forms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"estado" "doc_form_status" DEFAULT 'pendiente'::"doc_form_status" NOT NULL,
	"answers" jsonb DEFAULT '{}' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"assigned_to" uuid,
	"author_id" uuid,
	"state_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_doc_forms_cliente_kind" UNIQUE("cliente_id","kind")
);
--> statement-breakpoint
ALTER TABLE "client_doc_forms" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "contratado" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "docs_extra" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "client_doc_forms" ADD CONSTRAINT "client_doc_forms_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "client_doc_forms" ADD CONSTRAINT "client_doc_forms_assigned_to_profiles_id_fkey" FOREIGN KEY ("assigned_to") REFERENCES "profiles"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "client_doc_forms" ADD CONSTRAINT "client_doc_forms_author_id_profiles_id_fkey" FOREIGN KEY ("author_id") REFERENCES "profiles"("id") ON DELETE SET NULL;