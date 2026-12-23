import { notFound } from 'next/navigation';
import { verlangeSitzung } from '@/lib/rechte/pruefe';

/**
 * Unbekannte Adressen der Verwaltung. Ohne diese Route griffe die statische Fangroute der Website; deren Skripte tragen keine
 * Nonce, die CSP der Verwaltung sperrt sie, und das Fenster bliebe leer. So steht die Meldung in der Hülle mit Navigation.
 */
export default async function UnbekannteAdresse() {
  await verlangeSitzung();
  notFound();
}
