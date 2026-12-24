import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** SMTP-Verbindung (ADR 0011): STARTTLS ist Pflicht, außer bei lokalen Mailservern. In der Vorführung nie eine Mail (ADR 0052). */
const { createTransport, sendMail } = vi.hoisted(() => {
  const sendMail = vi.fn(async () => ({}));
  return { sendMail, createTransport: vi.fn((_: Record<string, unknown>) => ({ sendMail })) };
});
vi.mock('nodemailer', () => ({ default: { createTransport } }));

const MAIL = { an: 'testperson@example.test', betreff: 'Probe', html: '<p>Probe</p>', text: 'Probe' };

beforeEach(() => {
  vi.resetModules();
  createTransport.mockClear();
  sendMail.mockClear();
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('VORFUEHRUNG', '');
  vi.stubEnv('DATABASE_URL', '');
  vi.stubEnv('SMTP_HOST', 'smtp.example.test');
  vi.stubEnv('SMTP_SECURE', 'false');
});
afterEach(() => vi.unstubAllEnvs());

describe('Mail-Transport', () => {
  it('verlangt STARTTLS bei jedem fremden Mailserver', async () => {
    const { versende } = await import('@/lib/mail/transport');
    await versende(MAIL);
    expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({ host: 'smtp.example.test', secure: false, requireTLS: true }));
    expect(sendMail).toHaveBeenCalledOnce();
  });

  it.each(['localhost', '127.0.0.1', 'mailpit'])('nicht beim lokalen Mailserver %s', async (host) => {
    vi.stubEnv('SMTP_HOST', host);
    const { versende } = await import('@/lib/mail/transport');
    await versende(MAIL);
    expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({ host, requireTLS: false }));
  });

  it('Vorführung: kein Versand, auch mit gesetztem SMTP_HOST; mit DATABASE_URL wieder', async () => {
    vi.stubEnv('VORFUEHRUNG', '1');
    const { versende } = await import('@/lib/mail/transport');
    await expect(versende(MAIL)).rejects.toThrow('Vorführung: kein Mailversand');
    expect(createTransport).not.toHaveBeenCalled();
    vi.stubEnv('DATABASE_URL', 'postgres://beispiel');
    await versende(MAIL);
    expect(sendMail).toHaveBeenCalledOnce();
  });
});
