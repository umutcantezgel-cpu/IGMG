import type { MetadataRoute } from 'next';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import tr from '../../../messages/tr.json';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

const TEXTE = { de, tr, en } as const;
/** Was jemand vom Startbildschirm aus täglich braucht: langer Druck auf das Symbol */
const SCHNELLWEGE = ['gebetszeiten', 'quran', 'tesbih', 'kalender'] as const;

/**
 * Web-App-Manifest (D-P1, PWA) je Sprache: Wer die türkische Seite ablegt, startet auch auf Türkisch. Eine `id` für alle – es
 * bleibt eine App. Symbole = neutrales Monogramm (scripts/pwa-symbole.mjs, nicht das IGMG-Logo), Farben aus den Tokens
 * (gruen-950, papier).
 */
export function websiteManifest(sprache: Locale): MetadataRoute.Manifest {
  const { meta, kopf } = TEXTE[sprache];
  return {
    id: '/',
    name: 'IGMG Wetzlar',
    short_name: 'IGMG Wetzlar',
    description: meta.beschreibung,
    lang: sprache,
    start_url: pfadFuer('/', sprache),
    scope: '/',
    display: 'standalone',
    background_color: '#f8fbf9',
    theme_color: '#0e3929',
    icons: [
      { src: '/symbole/symbol-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/symbole/symbol-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/symbole/symbol-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: SCHNELLWEGE.map((s) => ({
      name: kopf[s],
      url: pfadFuer(`/${s}`, sprache),
      icons: [{ src: '/symbole/symbol-192.png', sizes: '192x192', type: 'image/png' }],
    })),
  };
}
