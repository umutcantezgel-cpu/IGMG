-- Die gemeinsame Tafel (Welle 30): Die Spalte „symbol“ nimmt zu den Geräten der Dienstwand acht Speisen auf. Nur geweitet, alter Code
-- schreibt weiter gültige Werte (ADR 0019).
ALTER TABLE "dienst" DROP CONSTRAINT "dienst_symbol";--> statement-breakpoint
ALTER TABLE "dienst" ADD CONSTRAINT "dienst_symbol" CHECK ("dienst"."symbol" in ('tee', 'kueche', 'putzen', 'aufbau', 'schluessel', 'empfang', 'handwerk', 'datteln', 'suppe', 'salat', 'warmes', 'brot', 'suesses', 'obst', 'getraenke'));