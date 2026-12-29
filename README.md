# Little Writing 小小写字

A fun finger-tracing and writing app for kids (Chinese, ABC, 123, Shapes, and Free Draw).

- Live site: **https://magistermitto.github.io/Little-Writing/**
- Repo: `https://github.com/MagisterMitto/Little-Writing.git`

## Folder Structure

| Path | What it is |
|---|---|
| `index.html` | Main app shell and modals |
| `css/styles.css` | Responsive layout (PC, iPad, phone, PWA) |
| `js/app.js` | UI wiring, progress/stars, PWA install prompt |
| `js/canvas.js` | Drawing board, stroke guide, celebration confetti |
| `js/audio.js` | Sound effects, music, voice playback |
| `js/data.js` | Characters, letters, numbers, shapes, stroke data |
| `audio/clips.json` | Bundled voice clips |
| `img/` | Avatar, app icons (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `app-icon-source.jpeg`) |
| `manifest.json` & `sw.js` | Installable PWA manifest and service worker |
| `littlewriting.bat` / `server.js` | Run locally (`http://localhost:...`) |
| `copy to github/` | Local staging folder (gitignored; cleared after pushing to GitHub) |

## Updating GitHub

```bash
git add -A
git commit -m "Describe your change"
git push origin main
```
