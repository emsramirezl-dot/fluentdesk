# FluentDesk — estudio de inglés para hispanohablantes

Aplicación web estática (HTML + CSS + JS puro, sin dependencias ni build) con tres talleres:

1. **Lectura viva** — 5 relatos por niveles (A1–B2) con traducción al toque en cada palabra, lectura guiada karaoke y quiz de comprensión.
2. **Laboratorio de voz** — drills de pares mínimos pensados para hispanohablantes con reconocimiento de voz y puntuación, más un reto relámpago.
3. **Frases que se quedan** — 36 frases en 7 mazos con repetición espaciada (Leitner) y juego de completar huecos.

Todo el progreso (XP, racha, SRS) se guarda en `localStorage` del navegador.

## Probarla localmente

Abre `index.html` directamente, o:

```bash
python3 -m http.server 8000
# luego visita http://localhost:8000
```

Nota: el reconocimiento de voz (micrófono) funciona en Chrome/Edge y requiere `http://localhost` o HTTPS (GitHub Pages lo cumple).

## Subir a GitHub y publicarla con GitHub Pages

1. Crea un repositorio vacío en GitHub, p. ej. `fluentdesk` (sin README ni licencia).
2. Desde esta carpeta (donde está este README):

```bash
git remote add origin https://github.com/TU-USUARIO/fluentdesk.git
git push -u origin main
```

3. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `/ (root)` → Save**.
4. En 1–2 minutos estará online en:

```
https://TU-USUARIO.github.io/fluentdesk/
```

> Si la publicas en un subdirectorio o proyecto de usuario (`usuario.github.io`), la ruta base ya es relativa, así que funciona sin cambios.

## Estructura

```
index.html          # shell de la app (5 vistas)
assets/style.css    # estilos editoriales
assets/data.js      # relatos, diccionario, frases, drills
assets/app.js       # estado, XP, racha, router, voz (TTS)
assets/reading.js   # taller de lectura
assets/pron.js      # laboratorio de pronunciación
assets/phrases.js   # flashcards SRS
assets/stats.js     # vista de progreso
```
