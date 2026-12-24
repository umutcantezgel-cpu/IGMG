-- Vertrauliche Unterlagen (ADR 0007, Nachtrag 24.12.2026): Unterschriebene Vereinbarungen tragen Anschrift und Unterschrift und sind
-- nicht für die Website bestimmt. Nur additiv (ADR 0019): eine Spalte, danach das Merkmal für den Bestand – verknüpfte Dateien
-- (Rezitation, Lern-App, Elif-Ba) und solche, die als Vereinbarung hochgeladen und später wieder gelöst wurden (Zweck im Protokoll).
ALTER TABLE "medium" ADD COLUMN "vertraulich" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "medium" SET "vertraulich" = true
WHERE "id" IN (
	SELECT "vereinbarung_medium_id" FROM "quran_rezitation"
	UNION SELECT "vereinbarung_medium_id" FROM "lernapp_sprecher"
	UNION SELECT "vereinbarung_medium_id" FROM "elifbe_audio"
)
OR "id"::text IN (
	SELECT "ziel_id" FROM "audit_eintrag"
	WHERE "aktion" = 'medium.hochgeladen' AND "details" ->> 'zweck' IN ('vereinbarung_rezitation', 'vereinbarung_lernapp_sprecher')
);