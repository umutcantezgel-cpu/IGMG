import { ExternalLink } from 'lucide-react';

/**
 * Link „Auf YouTube ansehen“ für ein Wissensvideo mit YouTube-ID (Marktstart P7): reiner Link, keine Einbettung und kein
 * Vorschaubild (K-14). Server-Komponente: Die Seiten geben ihn den Inseln (`WissenInsel`, `WissenInhalte`) fertig gerendert
 * mit (`VideoAnzeige.link`), damit Markup und Zeichen nicht im Client-Bundle landen (K-12, Welle 3 – JS-Grenze der
 * Wissensseiten). Das Zeichen ist nur Schmuck; der zugängliche Name nennt Ziel und Video.
 */
export function VideoLink({ href, text, titel }: { href: string; text: string; titel: string }) {
  return (
    <a
      href={href}
      rel="noopener noreferrer"
      aria-label={`${text}: ${titel}`}
      className="inline-flex min-h-14 druck items-center gap-3 self-start rounded-pill bg-zypresse px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss"
    >
      {text}
      <ExternalLink aria-hidden className="size-5" />
    </a>
  );
}
