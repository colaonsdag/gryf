// Budzik metronomu w osobnym wątku: co kilkanaście milisekund wysyła „tick”.
// Dzięki temu rytm nie zależy od tego, czy karta jest zasłonięta.

let uchwyt = null;

self.onmessage = (zdarzenie) => {
  const dane = zdarzenie.data || {};
  if (uchwyt !== null) {
    clearInterval(uchwyt);
    uchwyt = null;
  }
  if (dane.komenda === "start") {
    uchwyt = setInterval(() => self.postMessage("tick"), dane.interwal || 25);
  }
};
