ALTER TABLE "tarjetas" ADD COLUMN "archivada_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tarjetas" ADD COLUMN "archivada_por" uuid;--> statement-breakpoint
ALTER TABLE "tarjetas" ADD CONSTRAINT "tarjetas_archivada_por_usuarios_id_fk" FOREIGN KEY ("archivada_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tarjetas_archivadas_idx" ON "tarjetas" USING btree ("archivada_en") WHERE "tarjetas"."archivada_en" is not null;--> statement-breakpoint
ALTER TABLE "tarjetas" ADD CONSTRAINT "tarjetas_archivada_check" CHECK (("tarjetas"."archivada_en" is null) = ("tarjetas"."archivada_por" is null));