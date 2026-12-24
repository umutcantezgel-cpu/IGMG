import '@/app/gestaltung/handbuch.css';
import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import type { Eintrag } from '@/lib/handbuch/typen';

/** Gefundene Kapitel als Liste: was zu tun ist, darunter klein, wo es steht */
export function Kapiteltreffer({
  regal,
  treffer,
}: {
  regal: string;
  treffer: readonly Pick<Eintrag, 'band' | 'anker' | 'titel' | 'kapitel' | 'bandtitel'>[];
}) {
  return (
    <ul className="hb-treffer">
      {treffer.map((t) => (
        <li key={`${t.band}#${t.anker}`}>
          <NextLink href={`${regal}/${t.band}#${t.anker}`} prefetch={false}>
            <span>
              {t.titel}
              <span>{t.kapitel ? `${t.bandtitel} · ${t.kapitel}` : t.bandtitel}</span>
            </span>
            <ArrowRight aria-hidden className="size-6" />
          </NextLink>
        </li>
      ))}
    </ul>
  );
}
