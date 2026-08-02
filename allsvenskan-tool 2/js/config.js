// Konfiguration för Allsvenskan-appen
// DATA_URL pekar på den JSON-fil som byggs av scripts/build-data.js.
// Om hämtning misslyckas faller appen tillbaka på data/sample.json.

const CONFIG = {
  // URL till JSON-data. Byggs automatiskt av scripts/build-data.js
  // och deployas via GitHub Actions. Exempel:
  // DATA_URL: 'https://api.example.com/allsvenskan-2026.json'
  DATA_URL: 'data/allsvenskan.json',

  // Säsong som visas i titlar
  SEASON: 2026,

  // Antal omgångar som visas i "Form"-kolumnen
  FORM_LENGTH: 5,

  // Antal matcher i kommande-listan
  UPCOMING_LIMIT: 10,

  // Cache i millisekunder (5 minuter)
  CACHE_TTL: 5 * 60 * 1000,
};
