// Pomocniki do budowania elementów bez wstawiania gotowego kodu HTML.

const SVG_NS = "http://www.w3.org/2000/svg";

function ustaw(wezel, atrybuty) {
  for (const [nazwa, wartosc] of Object.entries(atrybuty || {})) {
    if (wartosc === null || wartosc === undefined || wartosc === false) continue;
    if (nazwa.startsWith("on") && typeof wartosc === "function") {
      wezel.addEventListener(nazwa.slice(2), wartosc);
    } else {
      wezel.setAttribute(nazwa, wartosc === true ? "" : String(wartosc));
    }
  }
}

function dolacz(wezel, dzieci) {
  for (const d of dzieci.flat(Infinity)) {
    if (d === null || d === undefined || d === false) continue;
    wezel.append(d instanceof Node ? d : document.createTextNode(String(d)));
  }
  return wezel;
}

export function el(tag, atrybuty, ...dzieci) {
  const w = document.createElement(tag);
  ustaw(w, atrybuty);
  return dolacz(w, dzieci);
}

// Jak replaceChildren, ale pomija null, undefined i false (replaceChildren wypisałby „null”).
export function zastap(rodzic, ...dzieci) {
  rodzic.replaceChildren();
  return dolacz(rodzic, dzieci);
}

export function svg(tag, atrybuty, ...dzieci) {
  const w = document.createElementNS(SVG_NS, tag);
  ustaw(w, atrybuty);
  return dolacz(w, dzieci);
}
