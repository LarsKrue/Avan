# AVAN Scrollytelling Prototype — README

## Ablageort der Dateien

**Entwicklung:** `/root/.openclaw/workspace/Ventures/Finance_Steward/avan-story/`
**Deployment:** `/var/www/avan-story/`

## Finale URL

```
https://217.160.171.5/finance/story/
```

Der Pfad `/finance/story` leitet per 301 auf `/finance/story/` weiter.

## Inhaltsquelle

Die Markdown-Datei `avan-user-story-storytelling-konzept.md` dient ausschließlich als **redaktionelle Spezifikation**. Sie wird:
- **nicht** zur Laufzeit geladen (kein `fetch()`)
- **nicht** geparst (kein Markdown-Parser)
- **nicht** als Datenquelle verwendet

Alle Inhalte wurden manuell und kontrolliert in semantisches HTML übertragen.

## Nginx-Entscheidung

**Fall B — Eigener Location-Block erforderlich.**

Die bestehende Route `/finance/` ist ein Reverse-Proxy auf `127.0.0.1:8090` (Finance Steward App). Ohne einen eigenen `location ^~ /finance/story/`-Block würden die statischen Dateien vom Proxy abgefangen.

### Vorgenommene Nginx-Änderung

Ergänzt in `/etc/nginx/sites-available/astarion` (HTTPS server block):

```nginx
# AVAN Story — statische Scrollytelling-Seite
location = /finance/story {
    return 301 /finance/story/;
}

location ^~ /finance/story/ {
    alias /var/www/avan-story/;
    index index.html;
    try_files $uri $uri/ /finance/story/index.html;
    access_log off;
    expires 1h;
    add_header Cache-Control "public, max-age=3600";
}
```

**Backup:** `/etc/nginx/sites-available/astarion.bak-<timestamp>`

### Warum `^~` + `alias`

- `^~` stellt sicher, dass dieser Prefix-Match Vorrang vor dem generellen `/finance/`-Proxy hat
- `alias` weil die Dateien unter `/var/www/avan-story/` liegen, nicht unter `/var/www/html/finance/story/`

## Testbefehle

```bash
# Basis-Erreichbarkeit
curl -I -k https://127.0.0.1/finance/story/

# Redirect-Prüfung
curl -I -k https://127.0.0.1/finance/story

# CSS und JS
curl -I -k https://127.0.0.1/finance/story/styles.css
curl -I -k https://127.0.0.1/finance/story/story.js

# Bild
curl -I -k https://127.0.0.1/finance/story/images/andreas-morning.svg

# Nginx-Status
sudo nginx -t
sudo systemctl status nginx --no-pager
```

Bei mehreren vhosts: `-H 'Host: 217.160.171.5'` mitsenden.

## Dateirechte

```
owner: www-data:www-data
permissions: 644 (Dateien), 755 (Verzeichnisse)
```

Setzen mit:
```bash
sudo chown -R www-data:www-data /var/www/avan-story/
sudo find /var/www/avan-story/ -type f -exec chmod 644 {} \;
sudo find /var/www/avan-story/ -type d -exec chmod 755 {} \;
```

## Bilder

Alle Bilder sind derzeit **SVG-Platzhalter**. Sie zeigen Szenentitel und Beschreibung und sind gegen fotorealistische WebP/AVIF-Bilder austauschbar.

### Austausch

1. Fotorealistisches Bild als WebP oder AVIF erstellen
2. Unter dem entsprechenden Dateinamen im `images/`-Verzeichnis ablegen
3. `<img src="images/<name>.webp">` im HTML referenzieren (Attribut src anpassen)

### Bildzuordnung

| Datei | Szene | Beschreibung |
|---|---|---|
| `andreas-morning.svg` | Prolog, 06:30 | Andreas im frühen Büro, dunkles kaltes Licht |
| `finance-close.svg` | 08:00 | Simone und Lukas, Multi-Monitor, Excel/SAP |
| `board-meeting.svg` | 10:00 | Vorstandssitzung, Andreas präsentiert |
| `liquidity-shock.svg` | 11:30 | Kritischer Ton, leeres Boardroom |
| `decision-workshop.svg` | 14:00 | Konferenzraum, ERP-Gespräch |
| `coffee-break.svg` | Workshop | Kaffeepause, Andreas und Reiner am Fenster |
| `server-room.svg` | AVAN connects | 2HE-Server im Rack, Serverraum |
| `calibration.svg` | Calibrate | Setup-Phase, Agenten |
| `analysis.svg` | Operate | Simone, Dashboards, klares Licht |
| `andreas-evening.svg` | Same Tuesday | Feierabend, warmes Licht |

## Szene-Zuordnung

| # | Section ID | Zeit | Titel | Layout |
|---|---|---|---|---|
| 01 | `prologue` | — | Prolog | Cinematic |
| 02 | `july-0630` | 06:30 | Friday's numbers | Cinematic |
| 03 | `july-0800` | 08:00 | The close | Editorial Split |
| 04 | `july-1000` | 10:00 | Board meeting | Editorial Split |
| 05 | `july-1130` | 11:30 | Liquidity shock | Splash |
| 06 | `july-1400` | 14:00 | ERP conversation | Editorial Split |
| 07 | `workshop` | Sep | Decision workshop | Cinematic |
| 08 | `avan-connect` | Wk 0 | AVAN connects | Cinematic |
| 09 | `avan-calibrate` | Wk 0–6 | AVAN prepares itself | Full |
| 10 | `operate` | Wk 6+ | Digital CFO organisation | Full |
| 11 | `change` | — | Change & improvement | Full |
| 12 | `same-tuesday` | Jan | Same Tuesday | Before/After |

## Browser-Testhinweise

Getestet werden sollte mindestens:
- Firefox (aktuell)
- Chrome / Chromium (aktuell)
- Safari / WebKit (mobile + desktop)
- Desktop (>1024px): Timeline links, Split-Screen, Before/After dreispaltig
- Tablet (768–1024px): Reduzierte Timeline, Split bleibt
- Mobile (<900px): Sticky Header, Bottom Sheet, Before/After gestapelt

Besonderes prüfen:
- Sticky Header beim Scrollen
- Timeline-Aktivierung beim Scrollen
- Anker-Positionierung (Header-Offset)
- Bildzuschnitt bei verschiedenen Aspect Ratios
- `100svh` auf iOS Safari
- `prefers-reduced-motion` deaktiviert Drift und smooth scroll

## Offene Punkte für nächste Ausbaustufe

- Fotorealistische Bilder (Character Bible: Andreas, Simone, Lukas, Reiner)
- KPI-Panel mit Detail-Drawer (Klick öffnet Definition, Quelle, Berechnungslogik)
- Agenten-Panel mit Detail-Ansicht
- Evidence Drawer (seitliche Belegansicht)
- Szenario-Modus im Agenten-Netzwerk
- Subtile Parallaxe (2.5D) auf Cinematic-Szenen
- Eventuelle Migration auf Next.js + GSAP für die Produktionsversion (siehe §28 der Spezifikation)
