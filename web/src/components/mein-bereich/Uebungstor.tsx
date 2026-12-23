import { Hausfluegel } from '@/components/konto/Tuerszene';

/**
 * Die laufende Station als Tor (Welle 20, B2): Zwei Flügel stehen offen, im Licht dazwischen die Nummer und das Wort, was dahinter ist
 * („Üben“). Beim Tippen gehen sie ganz auf (`data-fluegel`, SeitenUebergang), und die Seite dahinter wächst aus dem Bogen (`data-tor`).
 * Das Ziel steht schon im HTML; reine Gestalt, die Flügel sind nur CSS (`uebungstor` in `bereich.css`).
 */
export function Uebungstor({
  nr,
  wort,
  href,
  station,
  titel,
  titelLang,
  stand,
}: {
  nr: number;
  /** „Üben“, „Lesen“: höchstens sechs Zeichen, sonst stößt es an die Flügel */
  wort: string;
  href: string;
  station: string;
  titel: string;
  titelLang?: string;
  stand: string;
}) {
  return (
    <a href={href} data-tor="" data-fluegel="" className="uebungstor">
      <span className="sr-only">
        {wort}: {station}, <span lang={titelLang}>{titel}</span>, {stand}
      </span>
      <span aria-hidden data-tuer="" className="uebungstor-bogen bogenform">
        <span className="uebungstor-oeffnung bogenform">
          <span className="uebungstor-nummer zeit" data-lang={nr > 9 || undefined}>
            {nr}
          </span>
          <span className="uebungstor-wort">{wort}</span>
          <Hausfluegel seite="links" id="uebungstor" />
          <Hausfluegel seite="rechts" id="uebungstor" />
        </span>
      </span>
    </a>
  );
}
