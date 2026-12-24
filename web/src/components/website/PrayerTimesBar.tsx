import { leisteDaten } from './leiste/leiste-daten';
import { LeisteLive, type LeistenTeil } from './leiste/LeisteLive';

/**
 * PrayerTimesBar (02.2) – Standard-Leiste des `Seitenrahmen`, auf allen Seiten außer Gebetszeiten (Laufbuch D-16) und
 * den Leseseiten (`PrayerTimesBarKompakt`). Daten gecacht, Rechnung im Browser. Auf der Startbühne steht die Fassung fürs
 * Telefon (`teil="telefon"`) unter dem Namen, die breite (`teil="breit"`) am unteren Rand und am Telefon hinter dem Tor
 * die sechs Zeiten allein (`teil="zeiten"`).
 */
export async function PrayerTimesBar({ teil }: { teil?: LeistenTeil } = {}) {
  return <LeisteLive {...await leisteDaten()} teil={teil} />;
}
