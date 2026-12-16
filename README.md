# Regulando Emociones

App offline para pausar antes de reaccionar. Expo SDK 52 + TypeScript estricto + expo-router.
Funciona como app nativa (iOS/Android) y como app web instalable (PWA).

## Ejecutar

```bash
npm install
npx expo start        # app nativa: escanear el QR con Expo Go
npm run web           # versión web en modo desarrollo
npm run typecheck     # tsc --noEmit
```

## App web instalable (PWA)

```bash
npm run build:web                                         # publicar en la raíz de un dominio
WEB_BASE_URL=regulando-emociones npm run build:web        # publicar en una subcarpeta (GitHub Pages)
```

El resultado queda en `dist/`. Se sube tal cual a cualquier hosting estático con HTTPS
(incluye `404.html` y `.nojekyll` para GitHub Pages). Al abrirla, el navegador ofrece
"Instalar"; en iPhone: Safari → Compartir → "Agregar a pantalla de inicio".
Después de la primera visita funciona sin internet.

Diferencias de la versión web:

| | Nativa | Web |
|---|---|---|
| Datos | SQLite (`pausa_local.db`) | `localStorage` del navegador |
| PIN | `expo-secure-store` | Hash SHA-256 con sal en `localStorage` |
| Biometría | Huella / rostro | No disponible |
| Vibración | `expo-haptics` | `navigator.vibrate` (Android sí, iPhone no) |

Los íconos se regeneran con `npm run icons`.

## Estructura

```
app/                    Pantallas (expo-router)
  _layout.tsx           Bloqueo PIN/biometría, bypass a /pausa, Modo Discreto
  index.tsx             Inicio: contador, termómetro, puente WhatsApp
  pausa.tsx             Respirar · 5-4-3-2-1 · Lienzo + registro post-pausa
  kit.tsx               Kit de calma
  diario.tsx            Diario privado + Modo Humo
  ajustes.tsx           Contacto, PIN, edad, género, estilo de reacción, frases
src/
  theme/colors.ts       Paleta oscura calmante
  db/shared.ts          Tipos y valores por defecto
  db/database.ts        Almacenamiento nativo (SQLite) + siembra inicial
  db/database.web.ts    Almacenamiento web (localStorage), misma API
  logic/                Recomendaciones, PIN (+ .web), hápticos, diálogos, WhatsApp, fechas
  components/           UI compartida, bloqueo, camuflaje, instalación, herramientas de pausa
public/                 index.html, manifest, service worker e íconos de la PWA
scripts/                Compilación web e íconos
```

Todos los datos viven en el dispositivo; nada se envía a ningún servidor.
`query-string` está declarado a mano porque `expo-router` 4.0.x lo importa sin declararlo.

## Sitio público: regulandoemociones.softdev.mx

```bash
npm run build:site      # site-dist/: presentación en / (site/index.html) y la app en /app/
```

Producción corre en el servidor `z790`:

- Contenedor Docker `regulandoemociones` (`nginx:alpine`, `--restart unless-stopped`) en `127.0.0.1:13180`,
  sirviendo `~/apps/regulandoemociones/html` con la configuración `deploy/nginx.conf`.
- Cloudflare Tunnel `z790server`: regla `regulandoemociones.softdev.mx → http://127.0.0.1:13180`.
- DNS: CNAME `regulandoemociones` → el túnel (con proxy de Cloudflare).

Para actualizar: `npm run build:site`, copiar `site-dist/` a `~/apps/regulandoemociones/html` en el servidor
y reiniciar el contenedor con `docker restart regulandoemociones` (si se reemplaza la carpeta completa, el contenedor
sigue viendo la anterior hasta reiniciarse; si solo cambia `deploy/nginx.conf`, basta `docker exec regulandoemociones nginx -s reload`).
