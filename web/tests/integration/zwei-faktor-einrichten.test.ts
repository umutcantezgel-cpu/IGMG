import { eq } from 'drizzle-orm';
import * as OTPAuth from 'otpauth';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { schema } from '@/lib/db';
import { testDatenbank } from './hilfen/db';

/**
 * Zweiten Faktor einrichten mit ECHTEM Better Auth und echter Sitzung (Cookie im Kopf der Anfrage), Verwaltung und „Mein
 * Bereich“: Danach gilt genau die neue Sitzung; alle vorher ohne Faktor entstandenen sind beendet (N-1 der Prüfung S1).
 * Anlass (21.12.2026, gefunden vom E2E-Lauf `lernkette.spec.ts`): Better Auth 1.7.29 vererbt der neuen Sitzung den Beginn
 * der ersetzten; das Aufräumen über `createdAt` beendete damit auch sie.
 */
const kopf = { cookie: '' };
vi.mock('next/cache', () => ({
  updateTag: () => undefined,
  revalidateTag: () => undefined,
  refresh: () => undefined,
  cacheTag: () => undefined,
  cacheLife: () => undefined,
}));
vi.mock('next/server', () => ({ after: () => undefined, connection: async () => undefined }));
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'next-action': 'test', cookie: kopf.cookie }),
  cookies: async () => ({ get: () => undefined, set: () => undefined, delete: () => undefined }),
}));
vi.mock('next/navigation', () => ({
  redirect: (ziel: string) => {
    throw Object.assign(new Error(`NEXT_REDIRECT:${ziel}`), { ziel });
  },
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

const { client, db } = await testDatenbank();
(globalThis as unknown as { __igmgDb?: unknown }).__igmgDb = db;
const verwaltung = await import('@/server/actions/anmeldung');
const mein = await import('@/server/actions/mein-bereich');
const { auth } = await import('@/lib/auth/server');
afterAll(() => client.close());

const PASSWORT = 'Ein-langes-Testpasswort-2026';
beforeEach(async () => {
  await db.delete(schema.ratenbegrenzung);
});

const formular = (werte: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(werte)) fd.append(k, v);
  return fd;
};
const sitzungenVon = (id: string) => db.select().from(schema.session).where(eq(schema.session.userId, id));

/** Echte Anmeldung nur mit Passwort: neue Sitzung in der Datenbank, Rückgabe als Cookie-Kopf. */
async function meldeAn(email: string): Promise<string> {
  const { headers } = await auth.api.signInEmail({ body: { email, password: PASSWORT }, returnHeaders: true });
  return headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
}

async function legeAn(email: string): Promise<string> {
  const r = await auth.api.signUpEmail({ body: { email, password: PASSWORT, name: 'Testperson Eins' } });
  await db.update(schema.user).set({ emailVerified: true }).where(eq(schema.user.id, r.user.id));
  return r.user.id;
}

const code = (geheimnis: string) => new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(geheimnis), digits: 6, period: 30 }).generate();

describe('Zweiten Faktor einrichten: die neue Sitzung bleibt, alle älteren enden', () => {
  it('Verwaltung: angemeldet auf die Übersicht, zweites Gerät ohne Faktor abgemeldet', async () => {
    const id = await legeAn('testperson.verwaltung@example.test');
    await db.insert(schema.rolleZuweisung).values({ benutzerId: id, rolle: 'bildung' });
    const anderesGeraet = await meldeAn('testperson.verwaltung@example.test');
    kopf.cookie = await meldeAn('testperson.verwaltung@example.test');
    const vorher = (await sitzungenVon(id)).map((s) => s.id);
    expect(vorher).toHaveLength(2);

    const start = await verwaltung.zweiFaktorStarten({}, formular({ passwort: PASSWORT }));
    expect(start.totp?.geheimnis).toBeTruthy();
    await expect(verwaltung.zweiFaktorBestaetigen(start, formular({ code: code(start.totp!.geheimnis) }))).rejects.toMatchObject({
      ziel: '/verwaltung',
    });

    const nachher = await sitzungenVon(id);
    expect(nachher).toHaveLength(1);
    expect(vorher).not.toContain(nachher[0].id);
    expect(await auth.api.getSession({ headers: new Headers({ cookie: anderesGeraet }) })).toBeNull();
  });

  it('„Mein Bereich“: ebenso, zurück auf die Konto-Seite', async () => {
    const id = await legeAn('testperson.gemeinde@example.test');
    await db.insert(schema.gemeindeRolle).values({ benutzerId: id, rolle: 'lehrkraft' });
    await meldeAn('testperson.gemeinde@example.test');
    kopf.cookie = await meldeAn('testperson.gemeinde@example.test');
    const vorher = (await sitzungenVon(id)).map((s) => s.id);
    expect(vorher).toHaveLength(2);

    const start = await mein.kontoZweiFaktorStarten({}, formular({ passwort: PASSWORT }));
    expect(start.totp?.geheimnis).toBeTruthy();
    await expect(
      mein.kontoZweiFaktorBestaetigen(start, formular({ sprache: 'de', code: code(start.totp!.geheimnis) })),
    ).rejects.toMatchObject({ ziel: expect.stringContaining('/mein-bereich/konto') });

    const nachher = await sitzungenVon(id);
    expect(nachher).toHaveLength(1);
    expect(vorher).not.toContain(nachher[0].id);
  });

  it('Anmeldung nur mit Passwort genau während des Einrichtens: auch diese Sitzung endet', async () => {
    const id = await legeAn('testperson.zeitgleich@example.test');
    await db.insert(schema.rolleZuweisung).values({ benutzerId: id, rolle: 'bildung' });
    kopf.cookie = await meldeAn('testperson.zeitgleich@example.test');
    const start = await verwaltung.zweiFaktorStarten({}, formular({ passwort: PASSWORT }));
    // Das andere Gerät bekommt seine Sitzung, nachdem die Action begonnen hat und bevor der Faktor gilt
    const api = auth.api as unknown as Record<string, (o: unknown) => Promise<unknown>>;
    const echt = api.verifyTOTP;
    let anderesGeraet = '';
    api.verifyTOTP = async (o) => {
      anderesGeraet = await meldeAn('testperson.zeitgleich@example.test');
      return echt(o);
    };
    try {
      await expect(verwaltung.zweiFaktorBestaetigen(start, formular({ code: code(start.totp!.geheimnis) }))).rejects.toMatchObject({
        ziel: '/verwaltung',
      });
    } finally {
      api.verifyTOTP = echt;
    }
    expect(await sitzungenVon(id)).toHaveLength(1);
    expect(await auth.api.getSession({ headers: new Headers({ cookie: anderesGeraet }) })).toBeNull();
  });

  it('Anmeldung endet nach dem Einrichten, obwohl sie davor begann: keine Sitzung ohne Code (Verwaltung und Gemeinde)', async () => {
    const id = await legeAn('testperson.spaet@example.test');
    await db.insert(schema.rolleZuweisung).values({ benutzerId: id, rolle: 'bildung' });
    await db.insert(schema.gemeindeRolle).values({ benutzerId: id, rolle: 'gemeinde' });
    const { anmelden } = verwaltung;
    const { kontoAnmelden } = await import('@/server/actions/konto');
    const api = auth.api as unknown as Record<string, (o: unknown) => Promise<unknown>>;
    const echt = api.signInEmail;
    // Better Auth entscheidet mit dem Stand vor der Passwortprüfung; der Faktor geht an, während sie läuft
    api.signInEmail = async (o) => {
      await db.update(schema.user).set({ twoFactorEnabled: false }).where(eq(schema.user.id, id));
      const r = await echt(o);
      await db.update(schema.user).set({ twoFactorEnabled: true }).where(eq(schema.user.id, id));
      return r;
    };
    const eingabe = () => formular({ sprache: 'de', email: 'testperson.spaet@example.test', passwort: PASSWORT });
    try {
      expect(await anmelden({}, eingabe())).toMatchObject({ fehler: 'anmelden.fehler' });
      expect(await sitzungenVon(id)).toHaveLength(0);
      expect(await kontoAnmelden({}, eingabe())).toMatchObject({ fehler: 'anmelden.fehler' });
      expect(await sitzungenVon(id)).toHaveLength(0);
    } finally {
      api.signInEmail = echt;
    }
  });

  it('falscher Code: nichts endet, der Faktor bleibt aus', async () => {
    const id = await legeAn('testperson.falsch@example.test');
    await db.insert(schema.rolleZuweisung).values({ benutzerId: id, rolle: 'bildung' });
    kopf.cookie = await meldeAn('testperson.falsch@example.test');
    const start = await verwaltung.zweiFaktorStarten({}, formular({ passwort: PASSWORT }));
    const richtig = code(start.totp!.geheimnis);
    const falsch = richtig === '000000' ? '111111' : '000000';
    expect(await verwaltung.zweiFaktorBestaetigen(start, formular({ code: falsch }))).toMatchObject({
      feldFehler: { code: 'zweiFaktorEinrichten.fehlerCode' },
    });
    expect(await sitzungenVon(id)).toHaveLength(1);
    const [u] = await db.select({ an: schema.user.twoFactorEnabled }).from(schema.user).where(eq(schema.user.id, id));
    expect(u.an).toBeFalsy();
  });
});

describe('Neue Sitzung nach Passwortwechsel und Abschalten: Weiterleitung mit dem neuen Cookie statt zur Anmeldung', () => {
  it('Passwort ändern leitet auf die Konto-Seite mit Meldung, genau eine neue Sitzung', async () => {
    const id = await legeAn('testperson.passwort@example.test');
    await db.insert(schema.gemeindeRolle).values({ benutzerId: id, rolle: 'gemeinde' });
    kopf.cookie = await meldeAn('testperson.passwort@example.test');
    const vorher = (await sitzungenVon(id)).map((s) => s.id);
    const neu = 'Ein-ganz-anderes-Testpasswort-2026';
    await expect(
      mein.kontoPasswortAendern({}, formular({ sprache: 'tr', aktuell: PASSWORT, neu, wiederholung: neu })),
    ).rejects.toMatchObject({ ziel: expect.stringMatching(/^\/tr\/.*\?passwort=geaendert$/) });
    const nachher = await sitzungenVon(id);
    expect(nachher).toHaveLength(1);
    expect(vorher).not.toContain(nachher[0].id);
  });

  it('Zwei-Faktor abschalten leitet auf die Konto-Seite mit Meldung; der Faktor ist aus', async () => {
    const id = await legeAn('testperson.abschalten@example.test');
    await db.insert(schema.gemeindeRolle).values({ benutzerId: id, rolle: 'gemeinde' });
    kopf.cookie = await meldeAn('testperson.abschalten@example.test');
    // Der Faktor ist schon eingerichtet; die Sitzung gilt weiter
    await db.update(schema.user).set({ twoFactorEnabled: true }).where(eq(schema.user.id, id));
    await expect(mein.kontoZweiFaktorAbschalten({}, formular({ sprache: 'de', passwort: PASSWORT }))).rejects.toMatchObject({
      ziel: '/mein-bereich/konto?faktor=abgeschaltet',
    });
    const [u] = await db.select({ an: schema.user.twoFactorEnabled }).from(schema.user).where(eq(schema.user.id, id));
    expect(u.an).toBe(false);
    expect(await sitzungenVon(id)).toHaveLength(1);
  });
});
