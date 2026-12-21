import { List, Sheet } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ansichtAktiv, ansichtInaktiv, ansichtLink } from '@/components/verwaltung/lernen/stil';
import { cn } from '@/lib/utils';

/** Umschalter Liste ↔ Tabelle der Lernenden (ADR 0054): zwei Links, der aktive mit `aria-current`. */
export async function DarstellungWahl({ aktiv }: { aktiv: 'liste' | 'tabelle' }) {
  const t = await getTranslations('verwaltung.schuelertabelle.einstieg');
  const ziele = [
    { art: 'liste', href: '/verwaltung/lernende', Icon: List },
    { art: 'tabelle', href: '/verwaltung/lernende/tabelle', Icon: Sheet },
  ] as const;
  return (
    <nav aria-label={t('ansicht')}>
      <ul className="flex gap-2">
        {ziele.map(({ art, href, Icon }) => (
          <li key={art}>
            <NextLink
              href={href}
              aria-current={aktiv === art ? 'page' : undefined}
              className={cn(ansichtLink, 'gap-2', aktiv === art ? ansichtAktiv : ansichtInaktiv)}
            >
              <Icon aria-hidden className="size-5" />
              {t(art)}
            </NextLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
