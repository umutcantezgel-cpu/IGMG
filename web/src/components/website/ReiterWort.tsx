import '@/app/gestaltung/register.css';

/** Wort eines Reiters. Gewählt wird es fett; der Platz dafür ist von Anfang an da (`.reiter-wort`), so rückt kein Nachbar. */
export function ReiterWort({ children }: { children: string }) {
  return (
    <span className="reiter-wort" data-wort={children}>
      {children}
    </span>
  );
}
