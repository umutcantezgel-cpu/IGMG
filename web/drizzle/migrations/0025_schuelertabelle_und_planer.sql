-- Schülertabelle und Lehrplan-Planer (ADR 0054). Nur additiv (ADR 0019): drei Klartextspalten ohne Personenbezug an
-- lernende (Mitgliedsnummer, Formular zurück, Abmeldung), verschlüsselte Notizen je Lernende und die Planung
-- Stufe ↔ Unterrichtstermin. Keine neuen Enum-Werte.
CREATE TABLE "lernende_notiz" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lernende_id" uuid NOT NULL,
	"text_verschluesselt" "bytea" NOT NULL,
	"schluessel_id" smallint NOT NULL,
	"autor_id" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "unterrichtsplan" (
	"termin_id" uuid NOT NULL,
	"stufe_id" uuid NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	CONSTRAINT "unterrichtsplan_termin_id_stufe_id_pk" PRIMARY KEY("termin_id","stufe_id")
);
--> statement-breakpoint
ALTER TABLE "lernende" ADD COLUMN "mitgliedsnummer" text;--> statement-breakpoint
ALTER TABLE "lernende" ADD COLUMN "formular_zurueck_am" date;--> statement-breakpoint
ALTER TABLE "lernende" ADD COLUMN "abgemeldet_am" date;--> statement-breakpoint
ALTER TABLE "lernende_notiz" ADD CONSTRAINT "lernende_notiz_lernende_id_lernende_id_fk" FOREIGN KEY ("lernende_id") REFERENCES "public"."lernende"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unterrichtsplan" ADD CONSTRAINT "unterrichtsplan_termin_id_unterrichtstermin_id_fk" FOREIGN KEY ("termin_id") REFERENCES "public"."unterrichtstermin"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unterrichtsplan" ADD CONSTRAINT "unterrichtsplan_stufe_id_lehrplan_stufe_id_fk" FOREIGN KEY ("stufe_id") REFERENCES "public"."lehrplan_stufe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lernende_notiz_lernende_idx" ON "lernende_notiz" USING btree ("lernende_id","erstellt_am");--> statement-breakpoint
CREATE INDEX "unterrichtsplan_stufe_idx" ON "unterrichtsplan" USING btree ("stufe_id");--> statement-breakpoint
ALTER TABLE "lernende" ADD CONSTRAINT "lernende_mitgliedsnummer_unique" UNIQUE("mitgliedsnummer");