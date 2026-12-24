/** Gestaltung der Zeilen und Dialoginhalte: ausschließlich Tokens aus globals.css (K-04, ADR 0055). */

/** Eine Zeile im Register der Inhalte: kräftige Linie statt Karte, die ganze Zeile öffnet den Dialog. */
export const ZEILE =
  'group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 border-b-2 border-linie py-3.5 transition-colors duration-(--dauer-rueckmeldung) hover:border-gruen-700 md:py-6';

/** Pfeilkreis der Zeile wie auf der Startseite; der Text steht als Name am Knopf, Klickfläche ist die ganze Zeile. */
export const ZEILEN_KNOPF =
  'grid size-12 cursor-pointer place-items-center rounded-pill border-2 border-gruen-700 text-gruen-700 transition-colors duration-(--dauer-rueckmeldung) after:absolute after:inset-0 group-hover:bg-gruen-950 group-hover:text-weiss md:size-14';

/** Hauptknopf der Handschrift, 56 px */
export const VOLL =
  'inline-flex min-h-14 druck cursor-pointer items-center gap-2 self-start rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss';

/** Kopf des Dialogs: starke Platte in Zypresse, rechts bleibt Platz für „Schließen“. */
export const DIALOG_KOPF = 'flex flex-col gap-3 rounded-t-lg bg-zypresse py-8 ps-6 pe-20 text-weiss md:py-10 md:ps-10 md:pe-24';
export const DIALOG_FELD = 'flex flex-col gap-5 px-6 pt-7 pb-8 text-20 md:px-10 md:pt-9 md:pb-10';
