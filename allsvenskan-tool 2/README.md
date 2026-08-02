# Allsvenskan 2026

En statisk webbplats som visar matcher, resultat, tabell, hemmatabell, bortatabell, kommande matcher, publik, skytteliga och lagstatistik för Allsvenskan. Data hämtas automatiskt från [football-data.org](https://www.football-data.org/) och byggs in i sidan vid varje publicering.

## Funktioner

- Total tabell med formkurva
- Hemma- och bortatabell
- Resultat med filtrering per omgång
- Kommande matcher
- Lagstatistik (flest mål, bäst försvar, flest vinster, bäst form)
- Publiksammanställning
- Skytteliga
- Responsiv mörk design
- Automatisk datauppdatering varje dag

## Steg 1: Skaffa API-nyckel

1. Gå till [football-data.org](https://www.football-data.org/) och registrera dig gratis.
2. Kopiera din API-nyckel.

## Steg 2: Ladda upp till GitHub

1. Skapa ett nytt repository på GitHub, t.ex. `allsvenskan-tool`.
2. Ladda upp **alla filer** från mappen `~/Lemon/allsvenskan-tool/` till repot.

   Det enklaste sättet är via terminalen:

   ```bash
   cd ~/Lemon/allsvenskan-tool
   git init
   git add .
   git commit -m "Första versionen av Allsvenskan-sajten"
   git branch -M main
   git remote add origin https://github.com/DITT-ANVANDARNAMN/allsvenskan-tool.git
   git push -u origin main
   ```

   Ersätt `DITT-ANVANDARNAMN` med ditt GitHub-användarnamn.

## Steg 3: Lägg till API-nyckel som GitHub Secret

1. Gå till ditt repository på GitHub.
2. Klicka på **Settings > Secrets and variables > Actions**.
3. Klicka på **New repository secret**.
4. Namn: `FOOTBALL_DATA_API_KEY`
5. Värde: din API-nyckel från football-data.org.
6. Klicka på **Add secret**.

## Steg 4: Aktivera GitHub Pages

1. I ditt repository, gå till **Settings > Pages**.
2. Under **Build and deployment**, välj **GitHub Actions**.
3. Workflow-filen `.github/workflows/deploy.yml` körs automatiskt vid nästa push.

Efter någon minut finns sajten på:

```
https://DITT-ANVANDARNAMN.github.io/allsvenskan-tool
```

## Filstruktur

```
allsvenskan-tool/
├── .github/workflows/deploy.yml   # Automatisk deploy och datahämtning
├── css/style.css                  # Design
├── data/
│   ├── allsvenskan.json           # Genereras automatiskt (inte i git)
│   └── sample.json                # Exempeldata som fallback
├── js/
│   ├── app.js                     # App-logik
│   ├── config.js                  # Inställningar
│   └── data.js                    # Dataladdning och cache
├── scripts/
│   └── build-data.js              # Hämtar data från football-data.org
├── index.html                     # Huvudsida
├── package.json
├── .gitignore
└── README.md
```

## Kör lokalt

```bash
cd ~/Lemon/allsvenskan-tool
python3 -m http.server 8000
```

Öppna `http://localhost:8000`. Lokalt visas exempeldata tills du kör bygget:

```bash
FOOTBALL_DATA_API_KEY=din-nyckel node scripts/build-data.js
```

## Byta datakälla

Om du vill använda en annan datakälla än football-data.org:

1. Ersätt innehållet i `scripts/build-data.js` eller skapa en egen JSON-fil på samma format som `data/sample.json`.
2. Uppdatera `js/config.js` så att `DATA_URL` pekar på din JSON-fil.

## Tekniker

- HTML5
- CSS3
- Vanilla JavaScript
- Node.js för byggscript
- GitHub Actions för deployment och schemalagd datauppdatering

## Licens

MIT
