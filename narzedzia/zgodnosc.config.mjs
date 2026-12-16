// Sprawdzanie zgodności ze starszymi telefonami: npm run zgodnosc.
// Najstarsze wspierane: iPhone z iOS 13.4 (Safari 13.1) i Android z WebView/Chrome 80.
// Składnia nie może być nowsza niż ES2021 (np. pola klas z ES2022 nie zadziałają na iOS 13/14),
// a funkcje spoza tych przeglądarek muszą mieć zamiennik w zgodnosc.js albo sprawdzenie przed użyciem.
import compat from "eslint-plugin-compat";
import globals from "globals";

export const PRZEGLADARKI = ["ios_saf >= 13.4", "safari >= 13.1", "chrome >= 80", "and_chr >= 80", "samsung >= 13"];

export default [
  {
    files: ["**/*.js"],
    ignores: ["testy/**", "narzedzia/**", "android/**", "node_modules/**", "www/**"],
    languageOptions: {
      ecmaVersion: 2021,
      sourceType: "module",
      globals: { ...globals.browser, ...globals.serviceworker },
    },
    plugins: { compat },
    settings: {
      browsers: PRZEGLADARKI,
      // Uzupełnione w zgodnosc.js albo używane dopiero po sprawdzeniu, że istnieją.
      polyfills: [
        "structuredClone",
        "Object.hasOwn",
        "Array.prototype.at",
        "AudioContext",
        "navigator.wakeLock",
        "navigator.storage",
      ],
    },
    rules: { "compat/compat": "error" },
  },
];
