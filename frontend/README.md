# Folkode Frontend

Aplicación web pública y panel de administración (`/admin`) de Folkode, desarrollada con **Next.js 16** (App Router + Turbopack), **React 19**, **Tailwind CSS v4** y **TypeScript**.

## Arquitectura

- **Desacople total:** El frontend **no accede a la base de datos ni utiliza Prisma** (Principio 1 de `docs/constitution.md`). Todo dato dinámico proviene de la API REST del backend en `backend/`.
- **Consumo de API:** Todas las peticiones HTTP pasan por el cliente `fetchApi` en `src/services/api.ts` hacia `NEXT_PUBLIC_API_URL`, estructurado en servicios tipados (`project.service.ts`, `client.service.ts`, `transactions.service.ts`, `contact.service.ts`).
- **Autenticación:** Gestionada mediante **Auth.js v5 (NextAuth)** en `src/lib/auth/`. El proveedor de credenciales delega la autenticación a `POST /api/auth/login` en el backend y almacena el JWT en la sesión para enviarlo como cabecera `Authorization: Bearer <token>`. La única ruta API de Next.js es `src/app/api/auth/[...nextauth]/route.ts`.
- **Diseño y estilos:** Implementado con Tailwind CSS v4 (`@theme`), variables de diseño en `src/app/globals.css`, tipografías variables locales (Montserrat y Plus Jakarta Sans) y animaciones con **Motion** (`motion/react`).

## Variables de entorno

Copiá el archivo de ejemplo para iniciar tu entorno local:

```bash
cp .env.example .env.local
```

### Configuración básica

- `NEXT_PUBLIC_API_URL`: URL del servidor backend Express (por defecto `http://localhost:4000`).
- `NEXT_PUBLIC_APP_URL`: URL de la aplicación web (por defecto `http://localhost:3000`).
- `NEXT_PUBLIC_SITE_URL`: dominio canónico para indexación y metadatos SEO (`https://www.folkode.com.ar`).
- `AUTH_SECRET`: clave secreta para las cookies de sesión (generala con `openssl rand -base64 32`).

## Scripts disponibles
Desde la carpeta `frontend/`:

```bash
# Desarrollo
npm run dev          # Inicia el servidor de desarrollo en http://localhost:3000

# Verificación de calidad
npm run lint         # Ejecuta ESLint 9
npm run typecheck    # Ejecuta next typegen y tsc --noEmit
npm test             # Ejecuta las pruebas unitarias con Jest y React Testing Library

# Compilación y producción
npm run build        # Compila la aplicación en modo standalone (para Docker o VPS)
npm run start        # Inicia la aplicación compilada
```
