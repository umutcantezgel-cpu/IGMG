import { deriveKey } from 'altcha-lib/algorithms/pbkdf2';
import { verifySolution } from 'altcha-lib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sha256 } from '@/lib/krypto';
import { altchaBereit, neueChallenge } from '@/lib/validierung/altcha';
import { VORFUEHRUNG_SCHLUESSEL } from '@/lib/vorfuehrung/modus';

/**
 * ALTCHA in der Vorführung mit Testzugang (ADR 0052, ADR 0054): Ohne `ALTCHA_GEHEIMNIS` gilt dort der feste Schlüssel der
 * Vorführung – sonst antwortet /api/altcha mit 503 und kein öffentliches Formular lässt sich absenden. Mit `DATABASE_URL`
 * (echter Betrieb) greift der Rückfall nie; ein gesetztes Geheimnis hat immer Vorrang.
 */
afterEach(() => vi.unstubAllEnvs());

function umgebung(o: { geheimnis?: string; vorfuehrung?: boolean; datenbank?: boolean }) {
  vi.stubEnv('ALTCHA_GEHEIMNIS', o.geheimnis ?? '');
  vi.stubEnv('VORFUEHRUNG', o.vorfuehrung ? '1' : '');
  vi.stubEnv('DATABASE_URL', o.datenbank ? 'postgres://beispiel' : '');
}

describe('ALTCHA-Geheimnis', () => {
  it('ohne Geheimnis und ohne Vorführung: nicht eingerichtet, keine Aufgabe', async () => {
    umgebung({});
    expect(altchaBereit()).toBe(false);
    await expect(neueChallenge()).rejects.toThrow(/ALTCHA_GEHEIMNIS/);
  });

  it('Vorführung ohne Geheimnis: eingerichtet mit dem festen Schlüssel der Vorführung', async () => {
    umgebung({ vorfuehrung: true });
    expect(altchaBereit()).toBe(true);
    const challenge = await neueChallenge();
    // Signiert mit dem Schlüssel der Vorführung: Die Prüfung mit genau diesem Schlüssel erkennt die Signatur an
    const g = VORFUEHRUNG_SCHLUESSEL;
    const geprueft = await verifySolution({
      challenge,
      solution: { counter: -1, derivedKey: '' },
      deriveKey,
      hmacSignatureSecret: sha256(`signatur|${g}`),
      hmacKeySignatureSecret: sha256(`schluessel|${g}`),
    });
    expect(geprueft.invalidSignature).toBe(false);
  });

  it('mit DATABASE_URL nie der Rückfall – auch wenn VORFUEHRUNG gesetzt ist', async () => {
    umgebung({ vorfuehrung: true, datenbank: true });
    expect(altchaBereit()).toBe(false);
    await expect(neueChallenge()).rejects.toThrow(/ALTCHA_GEHEIMNIS/);
  });

  it('ein gesetztes Geheimnis hat Vorrang (auch in der Vorführung); zu kurz bleibt nicht eingerichtet', async () => {
    const eigenes = 'x'.repeat(40);
    umgebung({ geheimnis: eigenes, vorfuehrung: true });
    expect(altchaBereit()).toBe(true);
    const challenge = await neueChallenge();
    const mitVorfuehrung = await verifySolution({
      challenge,
      solution: { counter: -1, derivedKey: '' },
      deriveKey,
      hmacSignatureSecret: sha256(`signatur|${VORFUEHRUNG_SCHLUESSEL}`),
      hmacKeySignatureSecret: sha256(`schluessel|${VORFUEHRUNG_SCHLUESSEL}`),
    });
    expect(mitVorfuehrung.invalidSignature).toBe(true);
    umgebung({ geheimnis: 'zu-kurz' });
    expect(altchaBereit()).toBe(false);
  });
});
