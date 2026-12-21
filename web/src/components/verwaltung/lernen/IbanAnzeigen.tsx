'use client';

import { Eye, LoaderCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { zeigeIban } from '@/server/actions/schuelertabelle';

/**
 * Volle IBAN des SEPA-Mandats auf Wunsch (ADR 0054): sonst nur maskiert. Nur sichtbar mit `lernende.bankdaten.lesen`;
 * jeder Abruf steht im Audit-Log (`lernende.bankdaten_gelesen`, ohne die IBAN). Nach dem Abruf verschwindet der Knopf;
 * der Fokus geht auf den Hinweis darunter, damit er nicht ins Leere fällt.
 */
export function IbanAnzeigen({ id, maskiert }: { id: string; maskiert: string }) {
  const t = useTranslations('verwaltung.schuelertabelle.detail');
  const [iban, setIban] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState(false);
  const hinweis = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (iban) hinweis.current?.focus();
  }, [iban]);
  const zeigen = async () => {
    setLaeuft(true);
    setFehler(false);
    try {
      const r = await zeigeIban({ id });
      if (r.ok) setIban(r.iban);
      else setFehler(true);
    } catch {
      setFehler(true);
    }
    setLaeuft(false);
  };
  return (
    <div className="flex flex-col items-start gap-2">
      <p role="status" className="font-bold break-all tabular-nums">
        {iban ?? maskiert}
      </p>
      {iban ? (
        <p ref={hinweis} tabIndex={-1} className="text-16 text-tinte-2">
          {t('ibanHinweis')}
        </p>
      ) : (
        <Button type="button" variant="outline" onClick={zeigen} disabled={laeuft} aria-label={t('ibanAnzeigenLabel')}>
          {laeuft ? <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Eye aria-hidden />}
          {t('ibanAnzeigen')}
        </Button>
      )}
      {fehler ? (
        <p role="alert" className="text-16 font-bold text-fehler">
          {t('ibanFehler')}
        </p>
      ) : null}
    </div>
  );
}
