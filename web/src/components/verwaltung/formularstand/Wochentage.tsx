'use client';

import { useTranslations } from 'next-intl';
import { WOCHENTAGE } from '@/lib/termine/regel';

/**
 * Wochentage eines Termins (`whTage`) als sieben Bögen von Montag bis Sonntag: Ein gewählter Tag ist ein offener Bogen mit Licht.
 * Es sind Kästchen mit dem vollen Namen des Tags; im Bogen steht seine Abkürzung.
 */
export function Wochentage({ tage, setze }: { tage: string[]; setze: (tage: string[]) => void }) {
  const t = useTranslations('verwaltung.veranstaltungen');
  return (
    <div className="tagebogen">
      {WOCHENTAGE.map((tag) => (
        <label key={tag}>
          <input
            type="checkbox"
            name="whTage"
            value={tag}
            checked={tage.includes(tag)}
            onChange={(e) => setze(e.target.checked ? [...tage, tag] : tage.filter((x) => x !== tag))}
          />
          <span aria-hidden className="tagebogen-tor bogenform">
            <span className="tagebogen-licht" />
            <span>{t(`wochentag.${tag}`).slice(0, 2)}</span>
          </span>
          <span className="sr-only">{t(`wochentag.${tag}`)}</span>
        </label>
      ))}
    </div>
  );
}
