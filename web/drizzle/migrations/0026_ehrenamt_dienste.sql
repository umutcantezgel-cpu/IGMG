-- Ehrenamt, Dienstwand (ADR 0055, Welle 25). Nur additiv (ADR 0019): vier Spalten an dienst, Prüfregeln und Indizes. Kein neuer
-- Enum-Wert (Text mit CHECK), keine neue Tabelle.
ALTER TABLE "dienst" ADD COLUMN "symbol" text DEFAULT 'handwerk' NOT NULL;--> statement-breakpoint
ALTER TABLE "dienst" ADD COLUMN "serie" uuid;--> statement-breakpoint
ALTER TABLE "dienst" ADD COLUMN "abgesagt_am" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "dienst" ADD COLUMN "ohne_konto" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "dienst_status_beginn_idx" ON "dienst" USING btree ("status","beginn");--> statement-breakpoint
CREATE INDEX "dienst_veranstaltung_idx" ON "dienst" USING btree ("veranstaltung_id");--> statement-breakpoint
CREATE INDEX "dienst_serie_idx" ON "dienst" USING btree ("serie");--> statement-breakpoint
CREATE INDEX "dienst_eintrag_benutzer_idx" ON "dienst_eintrag" USING btree ("benutzer_id");--> statement-breakpoint
ALTER TABLE "dienst" ADD CONSTRAINT "dienst_symbol" CHECK ("dienst"."symbol" in ('tee', 'kueche', 'putzen', 'aufbau', 'schluessel', 'empfang', 'handwerk'));--> statement-breakpoint
ALTER TABLE "dienst" ADD CONSTRAINT "dienst_ende_nach_beginn" CHECK ("dienst"."ende" > "dienst"."beginn");--> statement-breakpoint
ALTER TABLE "dienst" ADD CONSTRAINT "dienst_plaetze" CHECK ("dienst"."plaetze" between 1 and 30);--> statement-breakpoint
ALTER TABLE "dienst" ADD CONSTRAINT "dienst_ohne_konto" CHECK ("dienst"."ohne_konto" between 0 and "dienst"."plaetze");