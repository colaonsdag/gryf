"""Ikony i ekran startowy aplikacji na Androida z ikony strony (ikony/ikona-512.png).
Uruchom z katalogu repozytorium: python3 narzedzia/ikony-android.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

KORZEN = Path(__file__).resolve().parent.parent
RES = KORZEN / "android/app/src/main/res"
TLO = (23, 33, 59, 255)  # kolor brzegu ikony
zrodlo = Image.open(KORZEN / "ikony/ikona-512.png").convert("RGBA")
N = zrodlo.size[0]

# Ikona z miękko wygaszonym brzegiem: wygaszony brzeg ma już kolor tła, więc nie widać szwu.
maska = Image.new("L", (N, N), 0)
ImageDraw.Draw(maska).ellipse((N * 0.08, N * 0.08, N * 0.92, N * 0.92), fill=255)
maska = maska.filter(ImageFilter.GaussianBlur(N * 0.03))
wygaszona = zrodlo.copy()
wygaszona.putalpha(maska)

def plotno(w, h, kolor):
    return Image.new("RGBA", (w, h), kolor)

def wklej_srodek(tlo, obraz, rozmiar):
    o = obraz.resize((rozmiar, rozmiar), Image.LANCZOS)
    tlo.alpha_composite(o, ((tlo.width - rozmiar) // 2, (tlo.height - rozmiar) // 2))
    return tlo

GESTOSCI = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
for nazwa, k in GESTOSCI.items():
    folder = RES / f"mipmap-{nazwa}"
    m = round(48 * k)
    zrodlo.resize((m, m), Image.LANCZOS).save(folder / "ic_launcher.png")
    okragla = zrodlo.resize((m, m), Image.LANCZOS)
    kolo = Image.new("L", (m, m), 0)
    ImageDraw.Draw(kolo).ellipse((0, 0, m - 1, m - 1), fill=255)
    okragla.putalpha(kolo)
    okragla.save(folder / "ic_launcher_round.png")
    # Ikona adaptacyjna: 108 dp, gryfek w bezpiecznym kole 66 dp.
    p = round(108 * k)
    wklej_srodek(plotno(p, p, (0, 0, 0, 0)), wygaszona, round(72 * k)).save(folder / "ic_launcher_foreground.png")

(RES / "values/ic_launcher_background.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#17213B</color>\n</resources>\n'
)

# Ekran startowy (Android 11 i starsze): te same wymiary co w szablonie.
for plik in RES.glob("drawable*/splash.png"):
    w, h = Image.open(plik).size
    wklej_srodek(plotno(w, h, TLO), wygaszona, round(min(w, h) * 0.42)).convert("RGB").save(plik)
print("ikony i ekran startowy gotowe")
