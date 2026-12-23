/** Buchnummer im goldenen Achtstern am Ende der Buchseite (`BuchBlaettern`). Dekorativ: Die Nummer steht im Linktext. */
export function BuchStern({ nr }: { nr: number }) {
  return (
    <span
      aria-hidden
      className="grid size-28 shrink-0 place-items-center bg-gold zeit text-48 leading-none text-tinte sternform md:size-56 md:text-anzeige-96"
    >
      {nr}
    </span>
  );
}
