"""Download the freely licensed recordings and turn them into short, evenly loud MP3 files.

Usage: python3 tools/unduh_lagu.py   (needs ffmpeg and internet access)

Every source page on Wikimedia Commons states the license listed in assets/lagu/KREDIT.md.
"""

import json
import subprocess
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

KELUARAN = Path(__file__).resolve().parent.parent / "assets" / "lagu"
UA = {"User-Agent": "undangan-digital/1.0 (https://github.com/khaidir16/undangan-digital)"}
API = "https://commons.wikimedia.org/w/api.php?"
FADE_KELUAR = 4

# id: (file on Commons, start in seconds, length in seconds)
SUMBER = {
    "kanon": ("Canon (2004) - Strolling Strings - United States Air Force Band.mp3", 0, 122),
    "romance": ("Romance Anónimo (Jeux interdits).ogg", 0, 118),
    "air": ("Air - Air Force Strings - United States Air Force Band.mp3", 4.2, 112),
    "nocturne": ("Chopin - Nocturne No. 2 in E-flat major, Op. 9 No. 2 (Frank Levy).flac", 1, 120),
    "clair": ("Clair de lune (Claude Debussy) Suite bergamasque.ogg", 2.3, 122),
    "traumerei": ("Robert Schumann - scenes from childhood, op. 15 - vii. dreaming.ogg", 0, 120),
    "gymnopedie": ("Erik Satie - gymnopedies - la 1 ere. lent et douloureux.ogg", 2, 120),
    "mars": ("Richard Wagner - Treulich geführt.ogg", 0, 104),
    "sukacita": ("Bach, BWV 147, 10. Jesus bleibet meine Freude.ogg", 1.2, 120),
    "ave-maria": ("JOHN MICHEL CELLO-BACH AVE MARIA.ogg", 0, 120),
    "gamelan": ("Gamelan angka 1 Kraton Ngayogyakarta.ogg", 0, 120),
}


def ambil(url: str) -> bytes:
    for percobaan in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as respons:
                return respons.read()
        except OSError:
            if percobaan == 3:
                raise
            time.sleep(8 * (percobaan + 1))
    raise AssertionError("unreachable")


def alamat_unduh(nama_berkas: str) -> str:
    """Prefer the MP3 transcode, because some originals are lossless files above 60 MB."""
    params = {
        "action": "query", "format": "json", "titles": f"File:{nama_berkas}",
        "prop": "videoinfo", "viprop": "url|derivatives",
    }
    halaman = json.loads(ambil(API + urllib.parse.urlencode(params)))["query"]["pages"]
    info = next(iter(halaman.values()))["videoinfo"][0]
    mp3 = [d["src"] for d in info.get("derivatives", []) if d["src"].endswith(".mp3")]
    return mp3[0] if mp3 else info["url"]


def olah(asal: Path, tujuan: Path, mulai: float, durasi: float) -> None:
    saring = (
        f"afade=t=in:d=0.8,afade=t=out:st={durasi - FADE_KELUAR}:d={FADE_KELUAR},"
        "loudnorm=I=-18:TP=-2:LRA=9"
    )
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-ss", str(mulai), "-t", str(durasi), "-i", str(asal),
         "-af", saring, "-ar", "44100", "-ac", "2", "-b:a", "96k", "-map", "0:a", "-map_metadata", "-1", str(tujuan)],
        check=True,
    )


def main() -> None:
    KELUARAN.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as sementara:
        for id_lagu, (berkas, mulai, durasi) in SUMBER.items():
            mentah = Path(sementara) / id_lagu
            mentah.write_bytes(ambil(alamat_unduh(berkas)))
            olah(mentah, KELUARAN / f"{id_lagu}.mp3", mulai, durasi)
            print(id_lagu, (KELUARAN / f"{id_lagu}.mp3").stat().st_size // 1024, "KB")
            time.sleep(1)


if __name__ == "__main__":
    main()
