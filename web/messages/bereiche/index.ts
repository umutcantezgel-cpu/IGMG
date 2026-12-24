/**
 * Sprachdateien je Seitenbereich (E-027): Jedes Welle-Paket besitzt genau eine Datei `<bereich>.json` mit
 * `{ de, tr, en }` und eigenen Namensräumen. `src/i18n/request.ts` führt sie über die Hauptdateien zusammen;
 * `pnpm sprachen:pruefen` prüft Vollständigkeit und meldet Überschneidungen. Neue Bereiche nur hier eintragen.
 */
import alleSeiten from './alle-seiten.json';
import anzeige from './anzeige.json';
import fehlergrenze from './fehlergrenze.json';
import fehlerseiten from './fehlerseiten.json';
import formulare from './formulare.json';
import gebetszeiten from './gebetszeiten.json';
import igmg from './igmg.json';
import kontakt from './kontakt.json';
import kontaktformular from './kontaktformular.json';
import korankurse from './korankurse.json';
import mails from './mails.json';
import meldung from './meldung.json';
import mitglied from './mitglied.json';
import moscheeAnfrage from './moschee-anfrage.json';
import astrolabium from './astrolabium.json';
import muster from './muster.json';
import tesbih from './tesbih.json';
import todesfall from './todesfall.json';
import bord from './bord.json';
import gestaltung from './gestaltung.json';
import koffer from './koffer.json';
import raum from './raum.json';
import zelt from './zelt.json';
import ramadankalender from './ramadankalender.json';
import unserJahr from './unser-jahr.json';
import nachrichten from './nachrichten.json';
import organisationen from './organisationen.json';
import projekte from './projekte.json';
import quran from './quran.json';
import rechtliches from './rechtliches.json';
import suche from './suche.json';
import ueberUns from './ueber-uns.json';
import voranmeldung from './voranmeldung.json';
import vorstand from './vorstand.json';
import wissen from './wissen.json';

import hadith from './hadith.json';
import elifbe from './elifbe.json';
import lernen from './lernen.json';
import konto from './konto.json';
import meinBereich from './mein-bereich.json';
import quellen from './quellen.json';
import barrierefreiheit from './barrierefreiheit.json';
import benachrichtigungen from './benachrichtigungen.json';
import meinOrt from './mein-ort.json';
import kalender from './kalender.json';
import ramadan from './ramadan.json';
import hatim from './hatim.json';
import spenden from './spenden.json';
import newsletter from './newsletter.json';
import chat from './chat.json';
import chatFenster from './chat-fenster.json';
import unterricht from './unterricht.json';
import kinder from './kinder.json';
import seiten from './seiten.json';
// Marktstart (P8): Metatitel und -beschreibungen je Seite, Texte für /llms.txt (ADR 0049)
import seo from './seo.json';
// Marktstart mit IGMG-Daten (E-044): Netzwerk-Verweise und Einbettungen nach Klick
import dachverband from './dachverband.json';
import einbettung from './einbettung.json';
// Marktstart P4: Seite „Hadsch & Umra“
import hadschUmra from './hadsch-umra.json';
// Selbstpräsentation (ADR 0053): Start, Steuerung und Ende von /praesentation
import praesentation from './praesentation.json';
import grusskarte from './grusskarte.json';
import urkunde from './urkunde.json';
import werkstatt from './werkstatt.json';
import terminliste from './terminliste.json';
// Dienstwand (Welle 25)
import ehrenamt from './ehrenamt.json';
// Die gemeinsame Tafel (Welle 30)
import tafel from './tafel.json';
import hilfe from './hilfe.json';
// Band der Vorführung über den Bereichen hinter der Anmeldung (ADR 0052)
import testband from './testband.json';
type Teil = Record<string, unknown>;
export type BereichsDatei = { de: Teil; tr: Teil; en: Teil };

export const BEREICHE: Record<string, BereichsDatei> = {
  alleSeiten,
  anzeige,
  fehlergrenze,
  fehlerseiten,
  formulare,
  gebetszeiten,
  igmg,
  kontakt,
  kontaktformular,
  korankurse,
  mails,
  meldung,
  mitglied,
  moscheeAnfrage,
  astrolabium,
  muster,
  tesbih,
  todesfall,
  bord,
  gestaltung,
  koffer,
  raum,
  ramadankalender,
  unserJahr,
  nachrichten,
  organisationen,
  projekte,
  quran,
  rechtliches,
  suche,
  'ueber-uns': ueberUns,
  voranmeldung,
  vorstand,
  wissen,
  hadith,
  elifbe,
  lernen,
  konto,
  'mein-bereich': meinBereich,
  quellen,
  barrierefreiheit,
  benachrichtigungen,
  'mein-ort': meinOrt,
  kalender,
  ramadan,
  hatim,
  spenden,
  newsletter,
  chat,
  'chat-fenster': chatFenster,
  unterricht,
  kinder,
  seiten,
  seo,
  dachverband,
  einbettung,
  'hadsch-umra': hadschUmra,
  praesentation,
  grusskarte,
  urkunde,
  werkstatt,
  terminliste,
  zelt,
  ehrenamt,
  tafel,
  hilfe,
  testband,
};
