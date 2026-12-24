import type { getTranslations } from 'next-intl/server';
import type { WissenTexte } from './typen';

/** Oberflächentexte der Wissensseiten, für Übersicht und Themenseite dieselben */
export function wissenTexte(t: Awaited<ReturnType<typeof getTranslations<'wissen'>>>): WissenTexte {
  return {
    suchLabel: t('suche.label'),
    suchPlatzhalter: t('suche.platzhalter'),
    suchThemen: t('suche.themen'),
    themenTitel: t('themen.titel'),
    vorbereitung: t('themen.vorbereitung'),
    reiterGruppe: t('reiter.gruppe'),
    reiterArtikel: t('reiter.artikel'),
    reiterVideos: t('reiter.videos'),
    reiterExperten: t('reiter.experten'),
    artikelTitel: t('artikel.titel'),
    artikelLeer: t('artikel.leer'),
    weiterlesen: t('artikel.weiter'),
    videosLeer: t('videos.leer'),
    videoAnsehen: t('videos.ansehen'),
    videoHinweis: t('videos.hinweis'),
    expertenTitel: t('experten.titel'),
    expertenBadge: t('experten.badge'),
    mehrErfahren: t('experten.mehr'),
    zahlArtikel: t('zahl.artikel'),
    dialogAehnlich: t('dialog.aehnlich'),
    dialogBeschreibung: t('dialog.beschreibung'),
    dialogUeber: t('dialog.ueber'),
    dialogArtikelAnzeigen: t('dialog.artikelAnzeigen'),
    schliessen: t('dialog.schliessen'),
  };
}
