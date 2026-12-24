import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { schema } from '@/lib/db';
import { entschluessele } from '@/lib/krypto';
import { anfrageInStuecken } from '../hilfen/strom';
import { formular, kontoUmgebung, nachDerAntwort, umleitung } from './hilfen/konto';

/**
 * Better Auth über HTTP: Offen sind nur die Endpunkte der Erlaubnisliste (`OFFENE_ENDPUNKTE`), jeder andere registrierte
 * antwortet 403 – auch einer, den ein Update neu mitbringt. Der Link aus der Passwort-Mail geht weiter; der Anfragekörper
 * ist begrenzt und kommt sonst unverändert an. Echtes Better Auth auf PGlite, Testdaten fiktiv (G-04).
 */
const { client, db } = await kontoUmgebung();
const { auth } = await import('@/lib/auth/server');
const { OFFENE_ENDPUNKTE } = await import('@/lib/auth/optionen');
const route = await import('@/app/api/auth/[...all]/route');
const anmeldung = await import('@/server/actions/anmeldung');
afterAll(() => client.close());
afterEach(() => vi.restoreAllMocks());

const PASSWORT = 'Ein-langes-Testpasswort-2026';
const basis = `${auth.options.baseURL}${auth.options.basePath}`;
const herkunft = new URL(basis).origin;

type Endpunkt = { path?: string; options?: { method?: string | string[]; metadata?: { SERVER_ONLY?: boolean } } };
/** Alles, was der Router von Better Auth über HTTP einträgt (Kern und Plugins). */
const ueberHttp = (Object.values(auth.api) as Endpunkt[])
  .filter((e) => e.path && e.options && !e.options.metadata?.SERVER_ONLY)
  .flatMap((e) => [e.options!.method ?? []].flat().map((methode) => ({ pfad: e.path!, methode })));

function rufe(methode: string, pfad: string) {
  const adresse = `${basis}${pfad.replace(/:\w+/g, 'platzhalter')}`;
  if (methode === 'GET') return route.GET(new Request(adresse, { headers: { origin: herkunft } }));
  return route.POST(
    new Request(adresse, { method: 'POST', headers: { origin: herkunft, 'content-type': 'application/json' }, body: '{}' }),
  );
}

describe('Better Auth über HTTP: Erlaubnisliste', () => {
  it('kennt die Endpunkte des Pakets, darunter die Passwortprüfung', () => {
    const pfade = ueberHttp.map((e) => e.pfad);
    expect(pfade).toEqual(expect.arrayContaining(['/verify-password', '/sign-in/email', '/two-factor/verify-totp', ...OFFENE_ENDPUNKTE]));
    expect(ueberHttp.every((e) => e.methode === 'GET' || e.methode === 'POST')).toBe(true);
  });

  it('jeder andere Endpunkt antwortet 403 aus der Erlaubnisliste', async () => {
    const gesperrt = ueberHttp.filter((e) => !OFFENE_ENDPUNKTE.includes(e.pfad));
    expect(gesperrt.length).toBeGreaterThan(30);
    for (const { methode, pfad } of gesperrt) {
      const antwort = await rufe(methode, pfad);
      expect(antwort.status, `${methode} ${pfad}`).toBe(403);
      expect(await antwort.json(), `${methode} ${pfad}`).toMatchObject({ message: 'Nur über die Anwendung.' });
    }
  });

  it('der Link aus der Passwort-Mail führt zur Seite und setzt dort das neue Passwort', async () => {
    const email = `${randomUUID().slice(0, 8)}@example.test`;
    const konto = await auth.api.signUpEmail({ body: { email, password: PASSWORT, name: 'Testperson Redaktion' } });
    await db.insert(schema.rolleZuweisung).values({ benutzerId: konto.user.id, rolle: 'redaktion' });
    expect(await anmeldung.passwortVergessen({}, formular({ email }))).toEqual({ ok: true });
    await nachDerAntwort();
    const [mail] = await db.select().from(schema.mailAusgang).where(eq(schema.mailAusgang.vorlage, 'passwort'));
    const { link } = entschluessele<{ daten: { link: string } }>(mail.datenVerschluesselt, mail.schluesselId).daten;

    const antwort = await route.GET(new Request(link));
    expect(antwort.status).toBe(302);
    const ziel = new URL(antwort.headers.get('location')!);
    expect(ziel.pathname).toBe('/verwaltung/passwort-neu');
    const neu = 'Ein-neues-Passwort-2026';
    const token = ziel.searchParams.get('token')!;
    expect(await umleitung(anmeldung.passwortNeuSetzen({}, formular({ token, passwort: neu, wiederholung: neu })))).toBe(
      '/verwaltung/anmelden?passwort=neu',
    );
    expect((await auth.api.signInEmail({ body: { email, password: neu } })).user.id).toBe(konto.user.id);
  });
});

describe('Better Auth über HTTP: Anfragekörper', () => {
  it('liest höchstens 16 KB und gibt größere nicht weiter', async () => {
    const handler = vi.spyOn(auth, 'handler');
    const { anfrage, gezogen } = anfrageInStuecken(`${basis}/verify-password`, 'POST', { origin: herkunft });
    const antwort = await route.POST(anfrage);
    expect(antwort.status).toBe(413);
    expect(antwort.headers.get('cache-control')).toBe('no-store');
    expect(gezogen()).toBe(17);
    expect(handler).not.toHaveBeenCalled();
  });

  it('kleinere kommen mit Adresse, Köpfen und Inhalt unverändert an', async () => {
    const handler = vi.spyOn(auth, 'handler').mockImplementation(async () => new Response(null, { status: 204 }));
    const adresse = `${basis}/verify-password?x=1`;
    const koerper = JSON.stringify({ password: 'Prüfung-ş' });
    const kopf = { origin: herkunft, cookie: 'igmg.probe=1', 'content-type': 'application/json' };
    expect((await route.POST(new Request(adresse, { method: 'POST', headers: kopf, body: koerper }))).status).toBe(204);
    const an = handler.mock.calls[0][0];
    expect([an.url, an.method, Object.fromEntries(an.headers)]).toEqual([adresse, 'POST', kopf]);
    expect(await an.text()).toBe(koerper);
    // Ohne Körper: weiter ohne Körper und ohne ergänzten Content-Type
    await route.POST(new Request(adresse, { method: 'POST', headers: { origin: herkunft } }));
    expect(handler.mock.calls[1][0].body).toBeNull();
    expect(handler.mock.calls[1][0].headers.get('content-type')).toBeNull();
  });
});
