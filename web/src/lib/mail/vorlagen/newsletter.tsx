import { render } from '@react-email/render';
import type { JSONContent } from '@tiptap/core';
import { klartext } from '@/lib/inhalt/tiptap';
import { MAILMASS as M } from './farben';
import { KnopfMitLink } from './index';
import { NewsletterFuss, NewsletterInhalt } from './newsletter-inhalt';
import { MailRahmen } from './Rahmen';
import { vorschau } from './vorschautext';

/**
 * Newsletter-Mails (AUFTRAG 3.10, K-B) im Mailrahmen der Website: „Anmeldung bestätigen“ (Double-Opt-in, Knopf mit
 * Link, ohne weitere Daten) und die Ausgabe selbst (Rich-Text aus dem Editor, Abmeldelink in jeder Mail).
 * Der Rich-Text der Ausgabe steht in `newsletter-inhalt.tsx`, weil ihn auch die Vorschau der Verwaltung zeigt.
 */
export type NewsletterBestaetigungTexte = { betreff: string; anrede: string; text: string; knopf: string; hinweis: string; link: string };

export async function newsletterBestaetigungMail(sprache: string, t: NewsletterBestaetigungTexte) {
  const element = (
    <MailRahmen
      sprache={sprache}
      titel={t.betreff}
      vorschau={vorschau(t.text)}
      kinder={
        <>
          <p style={{ margin: `0 0 ${M.abstand4}` }}>{t.anrede}</p>
          <p style={{ margin: `0 0 ${M.abstand6}` }}>{t.text}</p>
          <KnopfMitLink link={t.link} text={t.knopf} />
        </>
      }
      fuss={t.hinweis}
    />
  );
  return { betreff: t.betreff, html: await render(element), text: await render(element, { plainText: true }) };
}

export type NewsletterAusgabeTexte = { betreff: string; inhalt: JSONContent; abmelden: string; fuss: string; abmeldeLink: string };

export async function newsletterAusgabeMail(sprache: string, a: NewsletterAusgabeTexte) {
  const element = (
    <MailRahmen
      sprache={sprache}
      titel={a.betreff}
      vorschau={vorschau(klartext(a.inhalt))}
      kinder={<NewsletterInhalt inhalt={a.inhalt} />}
      fuss={<NewsletterFuss text={a.fuss} abmelden={a.abmelden} link={a.abmeldeLink} />}
    />
  );
  return { betreff: a.betreff, html: await render(element), text: await render(element, { plainText: true }) };
}
