import '@/app/gestaltung/bord.css';
import { ChevronDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Verweisliste, type VerweisEintrag } from '@/components/website/dachverband/Verweisliste';
import { nachFaechern } from '@/lib/dachverband/ordnung';

/**
 * „Mehr bei der IGMG“ (ADR 0055, Welle 16): die Verweise des Seiteninhalts als Karteischrank einer Bibliothek. Je Frage, mit der
 * jemand kommt – der Verband, der Alltag, das Dabeisein, das Lesen –, eine Lade mit Schild und Griff; sie zieht sich beim Öffnen
 * heraus, darin steht jeder Verweis als Karteikarte (`igmg-schrank` in bord.css). Natives `details`, die erste Lade steht offen,
 * alle Verweise sind im HTML. Nur Links, keine Bilder, keine Anfrage beim Aufruf (K-14).
 */
export async function Mehr({ eintraege }: { eintraege: readonly VerweisEintrag[] }) {
  const t = await getTranslations('dachverband');
  const faecher = nachFaechern(eintraege);
  if (!faecher.length) return null;
  return (
    <section aria-labelledby="igmg-mehr" className="igmg-schrankraum">
      <div className="igmg-schrank">
        <h2 id="igmg-mehr" className="igmg-schrank-gesims">
          {t('mehrTitel')}
        </h2>
        {faecher.map(({ fach, eintraege: verweise }, i) => (
          <details key={fach} open={i === 0} className="igmg-lade">
            <summary className="igmg-lade-front">
              <h3 className="igmg-lade-schild">{t(`mehrFaecher.${fach}`)}</h3>
              <span aria-hidden className="igmg-griff" />
              <ChevronDown aria-hidden className="igmg-lade-pfeil" />
            </summary>
            <div className="igmg-lade-kasten">
              <Verweisliste eintraege={verweise} className="igmg-kartei" />
              <span aria-hidden className="igmg-lade-blende">
                <span className="igmg-griff" />
              </span>
            </div>
          </details>
        ))}
        <span aria-hidden className="igmg-schrank-sockel" />
      </div>
    </section>
  );
}
