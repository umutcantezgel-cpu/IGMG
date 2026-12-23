/**
 * Türkische Namen der 114 Suren, wie sie in der Türkei üblich sind („Fatiha“, „Yasin“). Die Quelle der Suren (Tanzil,
 * ADR 0009) kennt nur eine Umschrift nach englischer Lautung („Al-Faatiha“, „Yaseen“). Schreibweise nach der Liste in
 * https://tr.wikipedia.org/wiki/Sure (Abruf 23.12.2026); Durchsicht durch den Imam: `_lauf/MENSCHEN.md`.
 * Reine Funktionen ohne Datenbank.
 */
const TUERKISCH = `
  Fatiha | Bakara | Âl-i İmrân | Nisa | Maide | En’âm | A’raf | Enfal | Tevbe | Yunus |
  Hud | Yusuf | Ra’d | İbrahim | Hicr | Nahl | İsra | Kehf | Meryem | Tâhâ |
  Enbiyâ | Hac | Mü’minun | Nur | Furkan | Şu’ara | Neml | Kasas | Ankebût | Rum |
  Lokman | Secde | Ahzâb | Sebe’ | Fatır | Yasin | Saffat | Sad | Zümer | Mü’min |
  Fussilet | Şûrâ | Zuhruf | Duhan | Casiye | Ahkaf | Muhammed | Fetih | Hucurât | Kaf |
  Zariyat | Tur | Necm | Kamer | Rahman | Vakı’a | Hadid | Mücadele | Haşr | Mümtehine |
  Saff | Cum’a | Münafikun | Teğabun | Talâk | Tahrim | Mülk | Kalem | Hakka | Me’aric |
  Nuh | Cin | Müzzemmil | Müddessir | Kıyâmet | İnsan | Mürselat | Nebe’ | Nazi’at | Abese |
  Tekvir | İnfitar | Mutaffifin | İnşikak | Büruc | Tarık | A’lâ | Gaşiye | Fecr | Beled |
  Şems | Leyl | Duha | İnşirah | Tin | Alak | Kadir | Beyyine | Zilzal | Adiyat |
  Kari’a | Tekasür | Asr | Hümeze | Fil | Kureyş | Ma’un | Kevser | Kâfirûn | Nasr |
  Tebbet | İhlas | Felak | Nas
`
  .split('|')
  .map((n) => n.trim());

/** Name einer Sure in der Sprache der Seite: türkisch der übliche Name, sonst die Umschrift der Quelle. */
export function surenName(nr: number, umschrift: string, sprache: string): string {
  return (sprache === 'tr' && TUERKISCH[nr - 1]) || umschrift;
}

/** Suren mit dem Namen der Seitensprache; `quellname` behält die Umschrift der Quelle (für die Suche). */
export function surenFuer<S extends { nr: number; umschrift: string }>(
  suren: readonly S[],
  sprache: string,
): (S & { quellname: string })[] {
  return suren.map((s) => ({ ...s, umschrift: surenName(s.nr, s.umschrift, sprache), quellname: s.umschrift }));
}
