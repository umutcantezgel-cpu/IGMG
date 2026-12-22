import { getTranslations } from 'next-intl/server';
import Image from 'next/image';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { AnmeldeBuehne, TAFEL } from '@/components/konto/AnmeldeBuehne';

/**
 * Rahmen der Anmeldeseiten der Verwaltung (K-003, K-009): Bühne im Licht der Tageszeit über den ganzen Bildschirm, Name der
 * Gemeinde mit dem Bereich, die weiße Tafel mit dem Formular und der Weg zur Website.
 */
export async function AnmeldeRahmen({ titel, untertitel, children }: { titel: string; untertitel?: string; children: ReactNode }) {
  const t = await getTranslations('verwaltung');
  return (
    <AnmeldeBuehne voll>
      <main id="inhalt" className="mx-auto flex w-full max-w-136 flex-1 flex-col justify-center gap-8 px-4 py-12">
        <div className="flex items-center gap-4">
          <Image src="/bilder/logos/logo-igmg-wetzlar.png" alt="" width={40} height={40} className="size-10 rounded-sm" />
          <p className="font-display text-24 leading-tight font-bold">
            IGMG Wetzlar <span className="block text-20 font-medium">{t('titel')}</span>
          </p>
        </div>
        <div className={TAFEL}>
          <h1 className="text-display-2 font-bold">{titel}</h1>
          {untertitel ? <p className="mt-3 text-pretty text-tinte-2">{untertitel}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
        <NextLink
          href="/"
          prefetch={false}
          className="inline-flex min-h-12 items-center self-start text-20 font-bold text-licht-text underline decoration-licht-linie decoration-2 underline-offset-4 outline-licht-text hover:text-licht-text"
        >
          {t('shell.zurWebsite')}
        </NextLink>
      </main>
    </AnmeldeBuehne>
  );
}
