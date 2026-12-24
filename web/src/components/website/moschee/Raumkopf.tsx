/**
 * Flacher Seitenkopf der Seite „Die Moschee entdecken“ (Welle 21): Der Raum ist hier selbst das Bild, darum kein Bogen und kein
 * hoher Auftakt – Überschrift und Satz stehen in einer Zeile, direkt darunter beginnt die Bühne.
 */
export function Raumkopf({ titel, satz }: { titel: string; satz: string }) {
  return (
    <header className="relative isolate overflow-clip bg-licht-1 text-licht-text">
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-licht-1 to-licht-2" />
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-x-12 gap-y-1.5 px-4 pt-3 pb-5 md:px-8 md:pt-4 md:pb-6 lg:flex-row lg:items-end lg:justify-between">
        <h1 className="text-36 leading-tight font-bold text-balance md:text-48 lg:shrink-0">{titel}</h1>
        <p className="max-w-text text-18 leading-snug text-pretty text-licht-text-2 md:text-20 lg:max-w-108 lg:pb-1.5">{satz}</p>
      </div>
    </header>
  );
}
