import type { JSONContent } from '@tiptap/core';
import { Leitsatz } from '@/components/website/Leitsatz';
import { RichText } from '@/components/website/RichText';
import { klartext } from '@/lib/inhalt/tiptap';

/** Länger als so viele Zeichen ist kein Leitsatz mehr, sondern ein Absatz. */
const LEITSATZ = 260;

/** Erster Absatz und Rest eines Rich-Texts; beginnt der Text anders (Überschrift, Bild, Liste), ist alles Rest. */
export function teileErstenAbsatz(doc: JSONContent): { erster: JSONContent | null; rest: JSONContent | null } {
  const [erster, ...rest] = doc.content ?? [];
  if (erster?.type !== 'paragraph' || !klartext(erster)) return { erster: null, rest: doc };
  return { erster, rest: rest.length ? { ...doc, content: rest } : null };
}

/**
 * Erster Absatz einer Detailseite groß (ADR 0055): ein kurzer Satz ohne Auszeichnung als Leitsatz in der Federschrift, sonst
 * derselbe Text in großer Schrift. Arabischer Text (möglicher Koranvers) wird nie Leitsatz.
 */
export function ErsterAbsatz({ absatz, lang }: { absatz: JSONContent; lang?: string }) {
  const text = klartext(absatz);
  const schlicht = (absatz.content ?? []).every((k) => k.type === 'text' && !k.marks?.length);
  if (schlicht && text.length <= LEITSATZ && !/\p{Script=Arabic}/u.test(text)) return <Leitsatz lang={lang}>{text}</Leitsatz>;
  return (
    <RichText
      doc={{ type: 'doc', content: [absatz] }}
      lang={lang}
      className="max-w-(--container-lesen) text-24 leading-snug text-pretty md:text-30 md:leading-snug"
    />
  );
}
