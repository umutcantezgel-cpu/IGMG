import type { JSONContent } from '@tiptap/core';
import type { ReactNode } from 'react';
import { istErlaubterLink } from '@/lib/inhalt/links';
import { MAILFARBE as F, MAILMASS as M } from './farben';
import { SCHRIFT_TITEL } from './Rahmen';

/**
 * Inhalt und Fuß einer Newsletter-Ausgabe: Die E-Mail (`newsletter.tsx`) und die Vorschau in der Verwaltung zeigen denselben Satz.
 * Rich-Text: nur die Knoten aus `richtextSchema` (ADR 0006), Links nur nach `istErlaubterLink`, Bilder entfallen. Ohne
 * `mitLinks` sehen Links aus wie in der Mail, führen aber nirgends hin (Vorschau neben einem halb fertigen Text).
 */
const ABSATZ = { margin: `0 0 ${M.abstand4}` };
const LINK = { color: F.gruen, textDecoration: 'underline' };
const FUSSLINK = { color: F.tinte2, textDecoration: 'underline' };

function inline(knoten: JSONContent[] | undefined, mitLinks: boolean): ReactNode[] {
  return (knoten ?? []).map((k, i) => {
    if (k.type === 'hardBreak') return <br key={i} />;
    if (k.type !== 'text' || !k.text) return null;
    let el: ReactNode = k.text;
    for (const m of k.marks ?? []) {
      if (m.type === 'bold') el = <strong>{el}</strong>;
      else if (m.type === 'italic') el = <em>{el}</em>;
      else if (m.type === 'link' && istErlaubterLink(m.attrs?.href))
        el = mitLinks ? (
          <a href={String(m.attrs?.href)} style={LINK}>
            {el}
          </a>
        ) : (
          <span style={LINK}>{el}</span>
        );
    }
    return <span key={i}>{el}</span>;
  });
}

function bloecke(knoten: JSONContent[] | undefined, mitLinks: boolean): ReactNode[] {
  return (knoten ?? []).map((k, i) => {
    switch (k.type) {
      case 'paragraph':
        return (
          <p key={i} style={ABSATZ}>
            {inline(k.content, mitLinks)}
          </p>
        );
      case 'heading':
        return (
          <p
            key={i}
            style={{
              margin: `${M.abstand6} 0 ${M.abstand3}`,
              fontFamily: SCHRIFT_TITEL,
              fontSize: M.zwischentitel,
              fontWeight: 700,
              lineHeight: '1.3',
            }}
          >
            {inline(k.content, mitLinks)}
          </p>
        );
      case 'bulletList':
      case 'orderedList': {
        const Liste = k.type === 'bulletList' ? 'ul' : 'ol';
        return (
          <Liste key={i} style={{ margin: `0 0 ${M.abstand4}`, paddingLeft: M.abstand6 }}>
            {(k.content ?? []).map((li, j) => (
              <li key={j} style={{ margin: `0 0 ${M.abstand1}` }}>
                {bloecke(li.content, mitLinks)}
              </li>
            ))}
          </Liste>
        );
      }
      case 'blockquote':
        return (
          <div
            key={i}
            style={{ margin: `0 0 ${M.abstand4}`, paddingLeft: M.abstand4, borderLeft: `${M.akzent} solid ${F.gold}`, color: F.tinte2 }}
          >
            {bloecke(k.content, mitLinks)}
          </div>
        );
      default:
        return null;
    }
  });
}

export function NewsletterInhalt({ inhalt, mitLinks = true }: { inhalt: JSONContent; mitLinks?: boolean }) {
  return <>{bloecke(inhalt.content, mitLinks)}</>;
}

/** Fuß der Ausgabe: warum die Mail kommt und der Abmeldelink (`link` fehlt in der Vorschau). */
export function NewsletterFuss({ text, abmelden, link }: { text: string; abmelden: string; link?: string }) {
  return (
    <>
      {text}{' '}
      {link ? (
        <a href={link} style={FUSSLINK}>
          {abmelden}
        </a>
      ) : (
        <span style={FUSSLINK}>{abmelden}</span>
      )}
    </>
  );
}
