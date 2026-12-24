import { ArrowRight } from 'lucide-react';
import { Dingnische, type DingName } from '@/components/website/ornament/Dinge';

/**
 * Kurs als Nische in der Wand (ADR 0055, Welle 14): im Bogen sein Ding – das Buch für das Wissen, das Regal für die Wörter des
 * Korans –, daneben der Titel groß als Link über die ganze Karte, eine kurze Beschreibung und die Stufen. `hinweis` (z. B.
 * „Inhalt auf Deutsch“ oder „Übungen folgen nach der Prüfung“) steht als Plakette.
 */
export function KursKarte({
  adresse,
  ding,
  titel,
  text,
  stufen,
  hinweis,
}: {
  adresse: string;
  /** Ding in der Nische, nur Schmuck */
  ding: DingName;
  titel: string;
  text: string;
  stufen: string;
  hinweis?: { text: string; lang?: string };
}) {
  return (
    <li className="kursnische group">
      <Dingnische name={ding} className="kursnische-bogen" />
      <div className="flex min-w-0 flex-col items-start gap-2 md:gap-3">
        <h3 className="text-24 leading-tight font-bold text-balance hyphens-auto md:text-36">
          <a href={adresse} className="text-tinte no-underline outline-none after:absolute after:inset-0 hover:text-tinte">
            {titel}
          </a>
        </h3>
        <p className="text-16 text-pretty text-tinte-2 md:text-20">{text}</p>
        <p className="text-16 font-bold md:text-18">{stufen}</p>
        {hinweis ? (
          <span lang={hinweis.lang} className="rounded-pill border-2 border-tinte px-3 py-0.5 text-16 font-bold">
            {hinweis.text}
          </span>
        ) : null}
        <span className="hidden motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-2 md:mt-2 md:block motion-safe:rtl:group-hover:-translate-x-2">
          <ArrowRight aria-hidden className="size-10 rtl:rotate-180" />
        </span>
      </div>
    </li>
  );
}
