"""Tonspur der Selbstpräsentation (ADR 0053) erzeugen, prüfen und ausgeben – lokal, nie im Bau und nie auf Vercel.

Die Stimme ist die Katalogstimme „Jonas“ aus Stimmwerk (Repository Sprache-und-Wort, `voices/jonas`), eine künstlich
entworfene Stimme ohne echte Person. Deutsch spricht der HD-Adapter von Stimmwerk (Qwen3-TTS-12Hz-0.6B-Base,
Apache-2.0) mit dem eingefrorenen deutschen Anker. Türkisch kann Stimmwerk noch nicht; dafür klont VoxCPM2 (OpenBMB,
Apache-2.0) denselben Anker sprachübergreifend (nur Klangfarbe, keine Fortsetzung des deutschen Ankers).

Drei Schritte, je mit eigener Python-Umgebung (Gewichte und Umgebungen liegen im Stimmwerk-Cache, nie im Repository):

  erzeugen  --sprache de   mit der Worker-Umgebung von Stimmwerk:  Sprache-und-Wort/engines/tts_qwen3/worker-python
  erzeugen  --sprache tr   mit einer Umgebung mit `voxcpm` (2.0.3, torch 2.9.1 CPU)
  pruefen   --sprache xx   Rückerkennung mit Whisper large-v3-turbo (transformers) je Fassung
  ausgeben  --sprache xx   mit der Worker-Umgebung von Stimmwerk (wie erzeugen de): beste Fassung wählen, Ränder
                           kürzen, Lautheit angleichen, Wasserzeichen und MP3 mit KI-Kennzeichnung, Eintrag in
                           inhalte/praesentation/ton.json

Kennzeichnung wie in Stimmwerk (KERN K-010): unhörbares Wasserzeichen AudioSeal (Adapter engines/wm_audioseal, eigener
ONNX-Export: _werkstatt/werkzeuge/audioseal_export.py) und ID3v2-TXXX-Felder AI_GENERATED, GENERATOR, AI_NOTICE. Jede
MP3 wird danach wieder gelesen und muss das Wasserzeichen mit der erwarteten Nutzlast tragen.

Arbeitsdateien (WAV je Fassung, Prüfprotokoll) liegen unter $PRAESENTATION_ARBEIT, Standard
$STIMMWERK_CACHE/praesentation. Jeder Schritt setzt dort fort, wo er aufgehört hat.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import wave
from pathlib import Path

WEB = Path(__file__).resolve().parents[2]
DREHBUCH = WEB / "inhalte" / "praesentation" / "drehbuch.json"
TON = WEB / "inhalte" / "praesentation" / "ton.json"
AUSGABE = WEB / "public" / "praesentation"
STIMME = "jonas"
SAMEN = (1000, 2000, 3000, 4000)
# Kennzeichnung (Stimmwerk K-010): Nutzlast = Instanz-Hash · Engine-Klasse · Layout-Version. Engine-Klassen aus
# Sprache-und-Wort/server/stimmwerk/audio/kennzeichen.py (qwen3 = 1); VoxCPM2 hat dort keine Klasse (0 = unbekannt).
INSTANZ = "igmg-wetzlar-praesentation"
ENGINE_KLASSE = {"de": 1, "tr": 0}
GENERATOR = {
    "de": "stimmwerk/0.1.0 (tts_qwen3, Stimme jonas)",
    "tr": "VoxCPM2 (OpenBMB) mit der Stimmwerk-Stimme jonas",
}
AI_NOTICE = "Synthetische Sprache, KI-generiert (Art. 50 KI-VO). Synthetic speech, AI-generated."
MODELLE = {
    "de": "Qwen3-TTS-12Hz-0.6B-Base@5d83992436eae1d760afd27aff78a71d676296fc (Stimmwerk tts_hd, bf16)",
    "tr": "VoxCPM2@7936080b41163874f38610f46f438e2c0757f9fd (cfg 2,0, 10 Schritte)",
}


def cache() -> Path:
    return Path(os.environ.get("STIMMWERK_CACHE", Path.home() / ".cache" / "stimmwerk"))


def arbeit(sprache: str) -> Path:
    basis = Path(os.environ.get("PRAESENTATION_ARBEIT", cache() / "praesentation"))
    ordner = basis / sprache
    ordner.mkdir(parents=True, exist_ok=True)
    return ordner


def stimmwerk() -> Path:
    return Path(os.environ.get("STIMMWERK_ROOT", WEB.parents[1] / "Sprache-und-Wort"))


def schritte(sprache: str) -> list[dict]:
    daten = json.loads(DREHBUCH.read_text(encoding="utf-8"))
    aus = []
    for szene in daten["szenen"]:
        for schritt in szene["schritte"]:
            gesprochen = (schritt.get("sprechtext") or {}).get(sprache) or schritt["text"][sprache]
            aus.append({"id": schritt["id"], "text": schritt["text"][sprache], "sprechtext": gesprochen})
    return aus


def text_sha(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


def schreibe_wav(pfad: Path, audio, sr: int) -> None:
    import numpy as np

    daten = (np.clip(np.asarray(audio, dtype=np.float32).reshape(-1), -1, 1) * 32767).astype(np.int16)
    with wave.open(str(pfad), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(daten.tobytes())


def lies_wav(pfad: Path):
    import numpy as np

    with wave.open(str(pfad), "rb") as w:
        sr = w.getframerate()
        daten = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32767
    return daten, sr


# --- erzeugen ---------------------------------------------------------------------------------------------------
class Deutsch:
    """Stimmwerk-HD-Adapter (tts_qwen3) unmittelbar, wie der Worker ihn lädt: Anker von `voices/jonas`, bf16, 4 Threads."""

    def __init__(self) -> None:
        from stimmwerk_core.types import VoiceSpec
        from stimmwerk_engine_tts_qwen3.engine import SR, Qwen3TTS, split_text

        self.sr = SR
        self.split = split_text
        self.engine = Qwen3TTS(threads=int(os.environ.get("THREADS", "4")), voices_dir=str(stimmwerk() / "voices"))
        self.engine._load_sync()
        self.voice = self.engine._prepare_sync(VoiceSpec(voice_id=STIMME, version="1.0.0", engine_id="tts_qwen3"), "de")

    def sprich(self, text: str, samen: int):
        import numpy as np

        teile = [self.engine._generate(self.voice, stueck, "de", samen) for stueck in self.split(text, 200)]
        pause = np.zeros(int(0.15 * self.sr), dtype=np.float32)
        audio = teile[0]
        for teil in teile[1:]:
            audio = np.concatenate([audio, pause, teil])
        return audio


class Tuerkisch:
    """VoxCPM2 mit dem deutschen Anker von Jonas als Klangvorlage (reference_wav_path, ohne prompt_text)."""

    def __init__(self) -> None:
        import torch
        from voxcpm import VoxCPM

        torch.set_num_threads(int(os.environ.get("THREADS", "4")))
        modell = Path(os.environ.get("STIMMWERK_MODELLE", cache() / "modelle")) / "voxcpm2"
        self.modell = VoxCPM.from_pretrained(str(modell), load_denoiser=False, optimize=False, local_files_only=True)
        self.sr = self.modell.tts_model.sample_rate
        anker = stimmwerk() / "voices" / STIMME / "anker" / "de.flac"
        # Anker als WAV (VoxCPM liest über torchaudio/soundfile; WAV ist der sichere Weg)
        self.anker = arbeit("tr") / f"anker-{STIMME}-de.wav"
        if not self.anker.exists():
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(anker), str(self.anker)], check=True)

    def sprich(self, text: str, samen: int):
        import torch

        torch.manual_seed(samen)
        return self.modell.generate(text=text, reference_wav_path=str(self.anker), cfg_value=2.0, inference_timesteps=10)


def erzeugen(sprache: str, anzahl: int, nur: set[str] | None) -> None:
    sprecher = Deutsch() if sprache == "de" else Tuerkisch()
    ordner = arbeit(sprache)
    for schritt in schritte(sprache):
        if nur and schritt["id"] not in nur:
            continue
        for samen in SAMEN[:anzahl]:
            ziel = ordner / f"{schritt['id']}.{text_sha(schritt['sprechtext'])}.{samen}.wav"
            if ziel.exists():
                continue
            t0 = time.perf_counter()
            audio = sprecher.sprich(schritt["sprechtext"], samen)
            dauer = len(audio) / sprecher.sr
            schreibe_wav(ziel, audio, sprecher.sr)
            print(json.dumps({"schritt": schritt["id"], "samen": samen, "dauer_s": round(dauer, 2),
                              "rtf": round((time.perf_counter() - t0) / max(dauer, 0.1), 2)}), flush=True)


# --- prüfen -----------------------------------------------------------------------------------------------------
def klein(text: str, sprache: str) -> str:
    if sprache == "tr":
        text = text.replace("I", "ı").replace("İ", "i")
    return text.lower()


# Zahlen, die im Drehbuch vorkommen: Die Rückerkennung schreibt sie mal als Ziffern, mal als Wort.
ZAHLEN = {
    "de": {"12": "zwölf", "114": "hundertvierzehn", "7580": "siebentausendfünfhundertachtzig"},
    "tr": {"12": "on iki", "114": "yüz on dört", "7580": "yedi bin beş yüz seksen"},
}


def woerter(text: str, sprache: str) -> list[str]:
    text = unicodedata.normalize("NFC", klein(text, sprache))
    text = re.sub(r"\d+(?:\.\d{3})*", lambda m: ZAHLEN[sprache].get(m.group().replace(".", ""), m.group()), text)
    text = text.replace("’", "'").replace("‘", "'").replace("-", " ").replace("–", " ")
    text = re.sub(r"[^\w' ]+", " ", text)
    text = text.replace("'", "")
    # Zirkumflex ist im Türkischen eine Lesehilfe: â/î/û zählen wie a/i/u
    text = text.translate(str.maketrans("âîû", "aiu"))
    return [w for w in text.split() if w]


def wer(ref, hyp) -> float:
    """Editierabstand / Länge der Vorlage; mit Wortlisten die WER, mit Zeichenketten die CER."""
    d = list(range(len(hyp) + 1))
    for i, r in enumerate(ref, 1):
        vorher, d[0] = d[0], i
        for j, h in enumerate(hyp, 1):
            vorher, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, vorher + (r != h))
    return d[len(hyp)] / max(len(ref), 1)


def bewerten(schritt: dict, erkannt: str, sprache: str) -> tuple[float, float]:
    """(WER, CER) der Rückerkennung gegen Anzeige- oder Sprechtext, je der bessere Wert.

    Die CER vergleicht nur die Buchstaben ohne Leerzeichen: „Koranleser“ und „Koran-Leser“ sind gleich, eine falsch
    gesprochene Silbe zählt trotzdem. Sie entscheidet die Auswahl; die WER steht zur Information daneben.
    """
    hyp = woerter(erkannt, sprache)
    vorlagen = [woerter(t, sprache) for t in {schritt["text"], schritt["sprechtext"]}]
    return (min(wer(v, hyp) for v in vorlagen), min(wer("".join(v), "".join(hyp)) for v in vorlagen))


def pruefen(sprache: str) -> None:
    import numpy as np
    import torch
    from transformers import pipeline

    torch.set_num_threads(int(os.environ.get("THREADS", "4")))
    modell = Path(os.environ.get("STIMMWERK_MODELLE", cache() / "modelle")) / "whisper-large-v3-turbo-hf"
    asr = pipeline("automatic-speech-recognition", model=str(modell), dtype=torch.float32, device="cpu")
    ordner = arbeit(sprache)
    protokoll_pfad = ordner / "pruefung.json"
    protokoll = json.loads(protokoll_pfad.read_text()) if protokoll_pfad.exists() else {}
    for schritt in schritte(sprache):
        for datei in sorted(ordner.glob(f"{schritt['id']}.{text_sha(schritt['sprechtext'])}.*.wav")):
            if datei.name in protokoll:
                continue
            audio, sr = lies_wav(datei)
            if sr != 16000:
                import torchaudio.functional as F

                audio = F.resample(torch.from_numpy(audio), sr, 16000).numpy()
            erkannt = asr({"raw": audio.astype(np.float32), "sampling_rate": 16000},
                          generate_kwargs={"language": "german" if sprache == "de" else "turkish", "task": "transcribe"})["text"].strip()
            w, c = bewerten(schritt, erkannt, sprache)
            protokoll[datei.name] = {"erkannt": erkannt, "wer": round(w, 4), "cer": round(c, 4),
                                     "dauer_s": round(len(audio) / 16000, 2)}
            protokoll_pfad.write_text(json.dumps(protokoll, ensure_ascii=False, indent=1))
            print(json.dumps({"datei": datei.name, **protokoll[datei.name]}, ensure_ascii=False), flush=True)


# --- ausgeben ---------------------------------------------------------------------------------------------------
def raender_kuerzen(audio, sr: int):
    import numpy as np

    rahmen = max(1, int(0.01 * sr))
    n = len(audio) // rahmen
    if n == 0:
        return audio
    pegel = np.sqrt(np.mean(audio[: n * rahmen].reshape(n, rahmen) ** 2, axis=1) + 1e-12)
    schwelle = pegel.max() * 10 ** (-40 / 20)
    laut = np.nonzero(pegel > schwelle)[0]
    if laut.size == 0:
        return audio
    anfang = max(0, laut[0] * rahmen - int(0.06 * sr))
    ende = min(len(audio), (laut[-1] + 1) * rahmen + int(0.18 * sr))
    stueck = audio[anfang:ende].copy()
    blende = min(len(stueck) // 4, int(0.01 * sr))
    if blende > 0:
        stueck[:blende] *= np.linspace(0, 1, blende)
        stueck[-blende:] *= np.linspace(1, 0, blende)
    return stueck


def lautheit(eingang: Path) -> dict:
    lauf = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(eingang), "-af",
         "loudnorm=I=-18:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    return json.loads(lauf.stderr[lauf.stderr.rindex("{"):])


class Wasserzeichen:
    """Stimmwerks AudioSeal-Adapter (16 Bit, onnxruntime), unverändert aus dem Repository Sprache-und-Wort geladen."""

    def __init__(self) -> None:
        for teil in ("engines/wm_audioseal", "core"):
            pfad = str(stimmwerk() / teil)
            if pfad not in sys.path:
                sys.path.insert(0, pfad)
        from stimmwerk_core.types import Audio
        from stimmwerk_engine_wm_audioseal.engine import AudioSealWatermarker, make_payload

        self.Audio = Audio
        self.wm = AudioSealWatermarker(threads=int(os.environ.get("THREADS", "4")))
        self.wm._load_sync()
        self.nutzlast = {
            sprache: make_payload(hashlib.sha256(INSTANZ.encode("utf-8")).digest()[0], klasse, 1)
            for sprache, klasse in ENGINE_KLASSE.items()
        }

    def einbetten(self, audio, sr: int, sprache: str):
        import numpy as np

        return np.asarray(self.wm.embed_sync(self.Audio(audio, sr), self.nutzlast[sprache]).samples, dtype=np.float32)

    def pruefen(self, mp3: Path, sprache: str) -> dict:
        """MP3 wieder dekodieren (16 kHz, mono) und das Wasserzeichen suchen."""
        import numpy as np

        roh = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(mp3), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                             capture_output=True, check=True).stdout
        score, nutzlast = self.wm.detect_sync(self.Audio(np.frombuffer(roh, dtype=np.float32).copy(), 16000))
        return {"score": round(float(score), 3), "nutzlast": nutzlast, "erwartet": self.nutzlast[sprache]}


def ausgeben(sprache: str, schwelle: float) -> None:
    ordner = arbeit(sprache)
    protokoll = json.loads((ordner / "pruefung.json").read_text())
    ziel = AUSGABE / sprache
    ziel.mkdir(parents=True, exist_ok=True)
    ton = json.loads(TON.read_text(encoding="utf-8")) if TON.exists() else {}
    ton["$kommentar"] = (
        "Tonspur der Selbstpräsentation, erzeugt mit scripts/praesentation/vertonen.py (ADR 0053). Nicht von Hand "
        "ändern. text_sha ist der Hash der gesprochenen Fassung: Stimmt er nicht mehr mit dem Drehbuch überein, muss "
        "der Schritt neu vertont werden (Unit-Test)."
    )
    ton["stimme"] = {"id": STIMME, "katalog": "Stimmwerk", "ki_erzeugt": True}
    eintraege: dict[str, dict] = {}
    luecken = []
    wz = Wasserzeichen()
    for schritt in schritte(sprache):
        sha = text_sha(schritt["sprechtext"])
        # Werte aus der gespeicherten Rückerkennung neu berechnen: So gilt eine verbesserte Normalisierung auch für
        # schon geprüfte Fassungen, ohne Whisper erneut laufen zu lassen.
        kandidaten = []
        for name, werte in protokoll.items():
            if name.startswith(f"{schritt['id']}.{sha}.") and (ordner / name).exists():
                w, c = bewerten(schritt, werte["erkannt"], sprache)
                kandidaten.append((name, {**werte, "wer": round(w, 4), "cer": round(c, 4)}))
        if not kandidaten:
            luecken.append(schritt["id"])
            continue
        name, werte = min(kandidaten, key=lambda k: (k[1]["cer"], k[1]["wer"], int(k[0].split(".")[-2])))
        if werte["cer"] > schwelle:
            luecken.append(f"{schritt['id']} (CER {werte['cer']:.1%}: {werte['erkannt']})")
        audio, sr = lies_wav(ordner / name)
        zwischen = ordner / f"{schritt['id']}.gekuerzt.wav"
        # Erst Lautheit messen und angleichen, dann das Wasserzeichen auf das fertige Signal legen (wie Stimmwerk:
        # Wasserzeichen direkt vor dem Encoder), damit kein Filter es danach schwächt.
        schreibe_wav(zwischen, raender_kuerzen(audio, sr), sr)
        mess = lautheit(zwischen)
        filter_ = (
            "loudnorm=I=-18:TP=-1.5:LRA=11:linear=true:"
            f"measured_I={mess['input_i']}:measured_TP={mess['input_tp']}:measured_LRA={mess['input_lra']}:"
            f"measured_thresh={mess['input_thresh']}:offset={mess['target_offset']}"
        )
        import numpy as np

        # angeglichenes Signal als 32-Bit-Float (44,1 kHz, mono) über die Pipe, ohne Zwischendatei
        roh = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(zwischen), "-af", filter_, "-ar", "44100",
                              "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
        markiert = wz.einbetten(np.frombuffer(roh, dtype=np.float32).copy(), 44100, sprache)
        mp3 = ziel / f"{schritt['id']}.mp3"
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", "44100", "-ac", "1", "-i", "-",
             "-c:a", "libmp3lame", "-b:a", "64k", "-id3v2_version", "3", "-write_xing", "1",
             "-metadata", f"title={schritt['id']}",
             "-metadata", "artist=KI-Stimme Jonas (Stimmwerk)",
             "-metadata", "album=IGMG Wetzlar – Selbstpräsentation",
             "-metadata", "AI_GENERATED=1",
             "-metadata", f"GENERATOR={GENERATOR[sprache]}",
             "-metadata", f"AI_NOTICE={AI_NOTICE}",
             "-metadata", f"comment=AI_GENERATED=1; künstlich erzeugte Sprachausgabe; Modell {MODELLE[sprache]}",
             str(mp3)],
            input=markiert.astype(np.float32).tobytes(), check=True,
        )
        kennung = wz.pruefen(mp3, sprache)
        if kennung["score"] <= 0.5 or kennung["nutzlast"] != kennung["erwartet"]:
            sys.exit(f"{schritt['id']}: Wasserzeichen in der MP3 nicht lesbar: {kennung}")
        dauer = float(subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)],
            capture_output=True, text=True, check=True).stdout.strip())
        inhalt = mp3.read_bytes()
        eintraege[schritt["id"]] = {
            "datei": f"/praesentation/{sprache}/{schritt['id']}.mp3",
            "dauer_s": round(dauer, 2),
            "bytes": len(inhalt),
            "sha256": hashlib.sha256(inhalt).hexdigest(),
            "text_sha": sha,
            "samen": int(name.split(".")[-2]),
            "rueck_wer": werte["wer"],
            "rueck_cer": werte["cer"],
            "erkannt": werte["erkannt"],
            "wasserzeichen": {"score": kennung["score"], "nutzlast": kennung["nutzlast"]},
        }
        zwischen.unlink()
    ton.setdefault("sprachen", {})[sprache] = {"modell": MODELLE[sprache], "schritte": eintraege}
    TON.write_text(json.dumps(ton, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    gesamt = sum(e["dauer_s"] for e in eintraege.values())
    print(json.dumps({"sprache": sprache, "schritte": len(eintraege), "dauer_s": round(gesamt, 1), "offen": luecken},
                     ensure_ascii=False))


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("befehl", choices=["erzeugen", "pruefen", "ausgeben"])
    p.add_argument("--sprache", choices=["de", "tr"], required=True)
    p.add_argument("--fassungen", type=int, default=1, help="Fassungen (Startwerte) je Schritt, höchstens 4")
    p.add_argument("--nur", default="", help="nur diese Schritte (Kommaliste)")
    p.add_argument("--schwelle", type=float, default=0.0, help="höchste Rück-CER ohne Meldung beim Ausgeben")
    a = p.parse_args()
    if a.befehl == "erzeugen":
        erzeugen(a.sprache, max(1, min(a.fassungen, len(SAMEN))), set(filter(None, a.nur.split(","))) or None)
    elif a.befehl == "pruefen":
        pruefen(a.sprache)
    else:
        ausgeben(a.sprache, a.schwelle)


if __name__ == "__main__":
    sys.exit(main())
