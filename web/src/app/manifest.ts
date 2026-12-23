import type { MetadataRoute } from 'next';
import { websiteManifest } from '@/lib/pwa/manifest';

/** Manifest der deutschen Seite; Türkisch und Englisch: `[locale]/manifest.webmanifest`. */
export default function manifest(): MetadataRoute.Manifest {
  return websiteManifest('de');
}
