# Club Deportivo · Old Green RC

Panel de gestión (asistencia, inscripciones, reportes) con React + Vite + TypeScript + Tailwind, conectado a Google Sheets mediante Google Apps Script.

## Inicio rápido

```bash
cp .env.example .env      # completa VITE_APPS_SCRIPT_URL y VITE_SHEET_ID
npm install
npm run dev               # https://localhost:5173 (certificado autofirmado)
npm run build
```

Antes de publicar, lee **[SECURITY.md](./SECURITY.md)** (migración de contraseñas y backend `apps-script/Auth.gs`).

## Estructura

- `src/` código de la aplicación
- `apps-script/` backend de autenticación para Google Apps Script
- `deploy/`, `public/_headers`, `vercel.json` HTTPS y cabeceras de seguridad
