# Regulando Emociones

App móvil offline para pausar antes de reaccionar. Expo SDK 52 + TypeScript estricto + expo-router.

## Ejecutar

```bash
npm install
npx expo start        # escanear el QR con Expo Go
npm run typecheck     # tsc --noEmit
```

## Estructura

```
app/                  Pantallas (expo-router)
  _layout.tsx         Bloqueo PIN/biometría, bypass a /pausa, Modo Discreto
  index.tsx           Inicio: contador, termómetro, puente WhatsApp
  pausa.tsx           Respirar · 5-4-3-2-1 · Lienzo + registro post-pausa
  kit.tsx             Kit de calma
  diario.tsx          Diario privado + Modo Humo
  ajustes.tsx         Contacto, PIN, edad, género, estilo de reacción, frases
src/
  theme/colors.ts     Paleta oscura calmante
  db/database.ts      SQLite (pausa_local.db) + siembra inicial
  logic/              Recomendaciones, PIN/biometría, WhatsApp, fechas
  components/         UI compartida, bloqueo, camuflaje, herramientas de pausa
```

Todos los datos viven en el teléfono. El PIN se guarda en `expo-secure-store`.
`query-string` está declarado a mano porque `expo-router` 4.0.x lo importa sin declararlo.
