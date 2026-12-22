"""Erzeugt die Titelschrift aus Kufam (ADR 0055): eine Datei für Deutsch, Türkisch, Englisch und Umschrift, eine für
Arabisch, beide mit der variablen Strichstärke 400–900.

Eine Änderung an der Zeichnung: Das große V der Kufam hat (wie das W) einen senkrechten linken Stamm und liest sich in
„Vorstand“ oder „Veranstaltungen“ wie ein U. Hier entsteht es aus dem kleinen v, auf Versalhöhe vergrößert und in der
Strichstärke über die Gewichtsachse nachgeführt. Das W bleibt, wie es ist.

Quelle: Kufam[wght].ttf aus google/fonts (ofl/kufam, Stand originaltype/kufam a2c0c955). SIL OFL 1.1, Copyright 2019 The
Kufam Project Authors, ohne reservierten Schriftnamen; die geänderte Fassung heißt intern trotzdem „IGMG Wetzlar Kufi“,
damit sie niemand mit dem Original verwechselt.

Aufruf (einmalig, Ergebnis wird versioniert): python3 scripts/schrift-kufam.py <Pfad zu Kufam[wght].ttf>
(benötigt fonttools + brotli)
"""
import copy
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.ttLib.tables.ttProgram import Program
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.varLib import instancer
from fontTools.varLib.iup import iup_delta

QUELLE = Path(sys.argv[1])
ZIEL = Path(__file__).resolve().parent.parent / 'src/fonts'


def v_berichtigen(schrift: TTFont) -> None:
    zeichen = schrift.getBestCmap()
    gross, klein, i_gross, i_klein = (zeichen[ord(c)] for c in 'VvIı')
    formen, abweichungen = schrift['glyf'], schrift['gvar'].variations
    masse = schrift['hmtx'].metrics
    faktor = schrift['OS/2'].sCapHeight / schrift['OS/2'].sxHeight
    duenn, fett = (instancer.instantiateVariableFont(TTFont(QUELLE), {'wght': w}) for w in (400, 900))

    def breite(f: TTFont, name: str) -> int:
        g = f['glyf'][name]
        return g.xMax - g.xMin

    # Stammbreite des vergrößerten v an die des I angleichen: Versatz und Steigung auf der Gewichtsachse
    stamm = breite(fett, i_klein) - breite(duenn, i_klein)
    versatz = (breite(duenn, i_gross) / faktor - breite(duenn, i_klein)) / stamm
    steigung = (breite(fett, i_gross) / faktor - breite(duenn, i_klein)) / stamm - versatz
    if len(abweichungen[klein]) != 1:
        raise SystemExit('Kleines v hat mehr als eine Gewichtsregion – Rechnung prüfen')
    punkte, steuerung = formen._getCoordinatesAndControls(klein, masse)
    delta = iup_delta(abweichungen[klein][0].coordinates, list(punkte), list(steuerung.endPts))
    neu = [(faktor * (x + versatz * dx), faktor * (y + versatz * dy)) for (x, y), (dx, dy) in zip(punkte, delta)]
    form = copy.deepcopy(formen[klein])
    form.coordinates = GlyphCoordinates([(round(x), round(y)) for x, y in neu[:-4]])
    if hasattr(form, 'program'):
        form.program = Program()
        form.program.fromBytecode(b'')
    formen[gross] = form
    form.recalcBounds(formen)
    masse[gross] = (round(neu[-3][0] - neu[-4][0]), form.xMin)
    abweichungen[gross] = [
        TupleVariation(dict(abweichungen[klein][0].axes), [(round(faktor * steigung * dx), round(faktor * steigung * dy)) for dx, dy in delta])
    ]
    if 'HVAR' in schrift:  # Breitenänderung steht dann nur in gvar; Browser rechnen das selbst
        del schrift['HVAR']


LATEIN = (
    set(range(0x20, 0x7F))
    | set(range(0xA0, 0x180))
    | {ord(c) for c in 'ʿʾʼ–—‘’‚“”„†•…‹›«»€→←↑↓−×ẞ\u202f\u2009\u2011'}
    | {ord(c) for c in 'ḌḍḤḥḪḫḲḳṢṣṬṭẒẓǦǧ'}
)
ARABISCH = set(range(0x621, 0x63B)) | set(range(0x640, 0x653)) | {0x20, 0x60C, 0x61B, 0x61F, 0x670, 0x671, 0x200C, 0x200D} | set(range(0x660, 0x66A))

for datei, zeichen, arabisch in (('igmg-wetzlar-kufi-latin-wght.woff2', LATEIN, False), ('igmg-wetzlar-kufi-arabic-wght.woff2', ARABISCH, True)):
    schrift = TTFont(QUELLE)
    if not arabisch:
        v_berichtigen(schrift)
    for eintrag in schrift['name'].names:
        if eintrag.nameID in (0, 7, 13, 14):  # Copyright, Marke, Lizenz bleiben unverändert
            continue
        text = str(eintrag)
        neu = text.replace('Kufam', 'IGMG Wetzlar Kufi' if ' ' in text or eintrag.nameID != 6 else 'IGMGWetzlarKufi')
        if neu != text:
            eintrag.string = neu
    wahl = subset.Options()
    wahl.flavor = 'woff2'
    wahl.layout_features = ['kern', 'liga', 'locl', 'ccmp', 'mark', 'mkmk'] + (['init', 'medi', 'fina', 'isol', 'rlig', 'calt'] if arabisch else [])
    wahl.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14, 16, 17]
    wahl.drop_tables += ['DSIG']
    wahl.notdef_outline = True
    s = subset.Subsetter(wahl)
    s.populate(unicodes=zeichen)
    s.subset(schrift)
    schrift.flavor = 'woff2'
    schrift.save(ZIEL / datei)
    print(datei, (ZIEL / datei).stat().st_size, 'Bytes')

# Fester Schnitt für die Vorschaubilder (next/og liest nur WOFF ohne Achsen und bricht an manchen GSUB-Regeln ab)
bild = instancer.instantiateVariableFont(TTFont(ZIEL / 'igmg-wetzlar-kufi-latin-wght.woff2'), {'wght': 800})
for tabelle in ('GSUB', 'STAT'):
    if tabelle in bild:
        del bild[tabelle]
bild.flavor = 'woff'
bild.save(ZIEL / 'igmg-wetzlar-kufi-latin-800.woff')
