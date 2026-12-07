// Ekran nie gaśnie, gdy gra metronom albo działa mikrofon (Screen Wake Lock). Brak funkcji niczego nie psuje.

const powody = new Set();
let blokada = null;
let nasluch = false;

async function popros() {
  if (blokada || powody.size === 0) return;
  if (!navigator.wakeLock || typeof navigator.wakeLock.request !== "function") return;
  try {
    const nowa = await navigator.wakeLock.request("screen");
    if (powody.size === 0) {
      nowa.release().catch(() => {});
      return;
    }
    blokada = nowa;
    nowa.addEventListener("release", () => {
      if (blokada === nowa) blokada = null;
    });
  } catch {
    // odmowa albo brak zgody systemu: gramy dalej
  }
}

function przyWidocznosci() {
  if (!document.hidden) popros();
}

export function trzymaj(powod) {
  if (!nasluch) {
    nasluch = true;
    document.addEventListener("visibilitychange", przyWidocznosci);
  }
  powody.add(powod);
  popros();
}

export function zwolnij(powod) {
  powody.delete(powod);
  if (powody.size === 0 && blokada) {
    const stara = blokada;
    blokada = null;
    stara.release().catch(() => {});
  }
}
