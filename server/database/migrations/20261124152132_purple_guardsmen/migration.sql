CREATE TYPE "approval_status" AS ENUM('pending', 'approved', 'changes_requested');--> statement-breakpoint
CREATE TYPE "brief_status" AS ENUM('pending', 'submitted');--> statement-breakpoint
CREATE TYPE "change_request_status" AS ENUM('submitted', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "change_request_type" AS ENUM('change', 'cancellation');--> statement-breakpoint
CREATE TYPE "document_direction" AS ENUM('client_upload', 'team_upload');--> statement-breakpoint
CREATE TYPE "document_status" AS ENUM('requested', 'uploaded', 'approved', 'changes_requested');--> statement-breakpoint
CREATE TYPE "invoice_status" AS ENUM('draft', 'open', 'paid', 'uncollectible', 'void');--> statement-breakpoint
CREATE TYPE "person_type" AS ENUM('individual', 'business');--> statement-breakpoint
CREATE TYPE "plan_type" AS ENUM('membership', 'project');--> statement-breakpoint
CREATE TYPE "task_owner" AS ENUM('cliente', 'equipo');--> statement-breakpoint
CREATE TYPE "task_priority" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "task_status" AS ENUM('todo', 'in_progress', 'in_review', 'blocked', 'waiting_on_client', 'done');--> statement-breakpoint
CREATE TABLE "activity_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"payload" jsonb DEFAULT '{}' NOT NULL,
	"actor_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approvals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"title" text NOT NULL,
	"detail" text,
	"task_id" uuid,
	"status" "approval_status" DEFAULT 'pending'::"approval_status" NOT NULL,
	"comment" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "change_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"type" "change_request_type" NOT NULL,
	"title" text NOT NULL,
	"detail" text,
	"status" "change_request_status" DEFAULT 'submitted'::"change_request_status" NOT NULL,
	"response" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "client_billing_status" (
	"cliente_id" uuid PRIMARY KEY,
	"first_notice_at" timestamp with time zone,
	"second_notice_at" timestamp with time zone,
	"suspended_at" timestamp with time zone,
	"canceled_at" timestamp with time zone,
	"cancel_reason" text,
	"cancel_detail" text,
	"access_until" timestamp with time zone,
	"offboarding_checklist" jsonb DEFAULT '{}' NOT NULL,
	"offboarded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "client_briefs" (
	"cliente_id" uuid PRIMARY KEY,
	"status" "brief_status" DEFAULT 'pending'::"brief_status" NOT NULL,
	"source" text,
	"answers" jsonb DEFAULT '{}' NOT NULL,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "client_fiscal_profiles" (
	"cliente_id" uuid PRIMARY KEY,
	"legal_name" text NOT NULL,
	"tax_id" text NOT NULL,
	"tax_regime" text NOT NULL,
	"cfdi_use" text NOT NULL,
	"billing_email" text NOT NULL,
	"person_type" "person_type" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "client_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"type" "plan_type" NOT NULL,
	"name" text NOT NULL,
	"detail" text,
	"stripe_subscription_id" text UNIQUE,
	"started_at" timestamp with time zone NOT NULL,
	"renews_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"direction" "document_direction" NOT NULL,
	"category" text NOT NULL,
	"status" "document_status" DEFAULT 'uploaded'::"document_status" NOT NULL,
	"bucket_path" text,
	"file_name" text,
	"mime_type" text,
	"size_bytes" integer,
	"version" text,
	"visible_to_client" boolean DEFAULT true NOT NULL,
	"uploaded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"stripe_invoice_id" text NOT NULL UNIQUE,
	"folio" text,
	"concept" text NOT NULL,
	"subtotal" integer NOT NULL,
	"currency" text DEFAULT 'mxn' NOT NULL,
	"status" "invoice_status" NOT NULL,
	"due_date" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stripe_events" (
	"id" text PRIMARY KEY,
	"type" text NOT NULL,
	"processed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"cliente_id" uuid NOT NULL,
	"owner" "task_owner" NOT NULL,
	"title" text NOT NULL,
	"detail" text,
	"points" integer DEFAULT 0 NOT NULL,
	"due_date" timestamp with time zone,
	"linea" integer,
	"assigned_to" uuid,
	"status" "task_status" DEFAULT 'todo'::"task_status" NOT NULL,
	"priority" "task_priority" DEFAULT 'medium'::"task_priority" NOT NULL,
	"internal_only" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "stripe_customer_id" text;--> statement-breakpoint
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_stripe_customer_id_key" UNIQUE("stripe_customer_id");--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_actor_id_users_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "auth"."users"("id");--> statement-breakpoint
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_task_id_tasks_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "change_requests" ADD CONSTRAINT "change_requests_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "client_billing_status" ADD CONSTRAINT "client_billing_status_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "client_briefs" ADD CONSTRAINT "client_briefs_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "client_fiscal_profiles" ADD CONSTRAINT "client_fiscal_profiles_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "client_plans" ADD CONSTRAINT "client_plans_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_uploaded_by_users_id_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "auth"."users"("id");--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_cliente_id_clientes_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assigned_to_users_id_fkey" FOREIGN KEY ("assigned_to") REFERENCES "auth"."users"("id");