# TrainerOS

Aplicación web gratuita para entrenadores personales y sus alumnos. Permite a los entrenadores gestionar clientes, diseñar rutinas de entrenamiento, administrar su banco de ejercicios y llevar un libro diario de finanzas desde el escritorio, mientras cada alumno consulta su programa y registra sus series, cargas y progreso desde el celular en el gimnasio.

---

## Tabla de contenidos

1. [Características principales](#características-principales)
2. [Modelo de acceso y seguridad](#modelo-de-acceso-y-seguridad)
3. [Stack tecnológico](#stack-tecnológico)
4. [Arquitectura y estructura del proyecto](#arquitectura-y-estructura-del-proyecto)
5. [Mapa de rutas](#mapa-de-rutas)
6. [Variables de entorno](#variables-de-entorno)
7. [Base de datos y migraciones](#base-de-datos-y-migraciones)
8. [Scripts y pruebas](#scripts-y-pruebas)
9. [Salida a producción](#salida-a-producción)
10. [Documentación adicional](#documentación-adicional)

---

## Características principales

### Panel del entrenador (`/admin`)
- **Dashboard operativo:** vista general del estado de los alumnos, sesiones recientes y alertas de seguimiento.
- **Gestión de alumnos:** alta, edición, asignación de rutinas, seguimiento de evolución de cargas, historial de sesiones y registro de peso corporal.
- **Constructor de rutinas:** creación y edición de programas organizados por días, bloques y ejercicios, con series, repeticiones y cargas objetivo.
- **Banco de ejercicios:** catálogo propio de ejercicios clasificados por grupo muscular, con instrucciones técnicas y soporte para videos demostrativos.
- **Libro diario de finanzas:** registro manual de entradas y salidas con concepto libre, vinculación opcional con alumnos, resumen mensual y anulación auditada con motivo (los movimientos no se eliminan físicamente).
- **Vista previa de alumno (`/vista-alumno`):** inspección en tiempo real y en modo de solo lectura de la interfaz exacta que ve cualquiera de sus alumnos.

### Área del alumno (`/alumno`)
- **Acceso sin contraseña:** ingreso directo mediante el link único de su entrenador (`/t/:slug`) y su correo electrónico.
- **Sesión en el gimnasio:** interfaz móvil de alto contraste pensada para usarse con una mano entre series, con controles táctiles amplios (mínimo 44px).
- **Registro de entrenamiento:** carga rápida de peso y repeticiones por serie, opción para deshacer series registradas, cierre de sesión con feedback de esfuerzo y cierre automático de sesiones antiguas abiertas.
- **Detalle e historial por ejercicio:** consulta de técnica, video e historial de cargas previas para cada ejercicio de la rutina.

---

## Modelo de acceso y seguridad

- **Entrenador:** se registra e inicia sesión con correo y contraseña (o con Google OAuth si está habilitado) en `/login`. Al crear su cuenta recibe un link propio con formato `/t/su-nombre`.
- **Alumno:** el entrenador lo da de alta con su correo electrónico y le comparte su link `/t/su-nombre`. El alumno abre el link, ingresa su correo y accede directamente a sus rutinas sin necesidad de recordar una contraseña.
  - Si el correo no fue cargado por ese entrenador, el acceso es rechazado.
  - Si el correo pertenece además a una cuenta de entrenador o está vinculado a más de un entrenador, el sistema envía un enlace de acceso por correo electrónico para validar la identidad.
- **Vista previa:** el entrenador puede abrir `/vista-alumno/:clienteId` para ver la pantalla de su alumno. Es estrictamente de solo lectura: bloquea la creación de sesiones y el registro de series.

> **Seguridad en base de datos:** todos los permisos de lectura y escritura se aplican en PostgreSQL mediante **Row Level Security (RLS)** y funciones RPC transaccionales. El frontend actúa únicamente como capa de presentación y no como barrera de seguridad.

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| **Frontend** | React 19, TypeScript 6, Vite 8 |
| **Enrutamiento y Estado Remoto** | React Router 7, TanStack Query v5 |
| **Estilos y UI** | CSS Custom Properties (Design System *Hoja de Series*), Tailwind CSS v4, Lucide Icons, tipografía Sofia Sans |
| **Backend / BaaS** | Supabase (PostgreSQL, Supabase Auth, Edge Functions en Deno) |
| **Testing** | Vitest (unitarios), pgTAP / Supabase Test DB (RLS y SQL), Playwright (E2E) |
| **Calidad de código y CI** | ESLint 10, GitHub Actions |

---

## Arquitectura y estructura del proyecto

El código fuente está organizado por dominios funcionales (*feature-based architecture*) dentro de `src/features/`:

```text
TrainerOS-Frontend/
├── .github/workflows/       # Pipeline de CI (lint, unit tests, build y tests RLS en Supabase)
├── docs/                    # Referencias históricas y mockups
├── e2e/                     # Pruebas end-to-end con Playwright
├── public/                  # Recursos estáticos públicos
├── src/
│   ├── app/                 # Configuración global del router (router.tsx) y página 404
│   ├── assets/              # Imágenes y recursos empaquetados
│   ├── components/          # Componentes UI compartidos (Logo, ConfirmModal, EmptyState, Skeletons)
│   ├── features/
│   │   ├── admin/           # Layout del entrenador, dashboard, clientes, rutinas y vista previa
│   │   ├── auth/            # Contexto de sesión, LoginPage, TrainerAccessPage (/t/:slug), ProtectedRoute
│   │   ├── client/          # Layout del alumno, dashboard, sesión activa, detalle de ejercicio, peso
│   │   ├── exercises/       # Banco de ejercicios y formulario de alta/edición
│   │   ├── finance/         # Libro diario de finanzas, modales de movimiento y cálculos mensuales
│   │   ├── landing/         # Componentes de portada / redirección inicial
│   │   ├── legal/           # Páginas de términos y política de privacidad
│   │   └── workouts/        # API, hooks y componentes de rutinas y sesiones de entrenamiento
│   ├── lib/                 # Cliente de Supabase y fábrica centralizada de query keys
│   ├── types/               # Tipos TypeScript autogenerados desde el esquema de Supabase
│   └── utils/               # Utilidades puras (fechas, parseo de videos, links de entrenador)
├── supabase/
│   ├── functions/           # Edge Functions (request-client-access)
│   ├── migrations/          # Migraciones SQL secuenciales (esquema, RLS, RPCs, rate limit)
│   ├── tests/database/      # Suite de pruebas pgTAP para permisos RLS y flujos de base de datos
│   ├── config.toml          # Configuración del entorno local de Supabase
│   └── seed.sql             # Datos semilla para desarrollo local
├── DESIGN.md                # Especificación del sistema de diseño ("Hoja de Series")
├── PRODUCT.md               # Definición de producto, principios y reglas de dominio
└── vercel.json              # Reglas de rewrite para despliegue SPA en Vercel
```

---

## Mapa de rutas

| Ruta | Rol requerido | Descripción |
|---|---|---|
| `/` | Público / Redirección | Redirige según la sesión activa (`/admin/dashboard`, `/alumno` o `/login`) |
| `/login` | Público | Inicio de sesión y registro de entrenadores |
| `/restablecer-contrasena` | Público | Recuperación y cambio de contraseña |
| `/t/:slug` | Público | Portal de acceso rápido para los alumnos de un entrenador |
| `/admin/dashboard` | Entrenador | Resumen general y actividad de alumnos |
| `/admin/clientes` | Entrenador | Listado de alumnos, alta (`/nuevo`), detalle (`/:id`) y edición (`/:id/editar`) |
| `/admin/entrenamientos` | Entrenador | Gestión de rutinas y acceso al banco de ejercicios |
| `/admin/entrenamientos/rutinas/nueva` | Entrenador | Creación y edición (`/:id/editar`) de rutinas |
| `/admin/entrenamientos/ejercicios` | Entrenador | Banco de ejercicios, alta (`/nuevo`) y edición (`/:id/editar`) |
| `/admin/finanzas` | Entrenador | Libro diario de ingresos y egresos |
| `/vista-alumno` | Entrenador | Selector y vista previa de solo lectura del área del alumno (`/:clienteId`) |
| `/alumno` | Alumno | Programa activo del alumno e inicio de sesión de entrenamiento |
| `/alumno/sesion/:sesionId` | Alumno | Ejecución de sesión en vivo y detalle de ejercicio (`.../ejercicio/:ejercicioId`) |
| `/privacidad`, `/terminos` | Público | Documentación legal |

---

## Variables de entorno

### Frontend (`.env.local`)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `VITE_SUPABASE_URL` | URL de la API del proyecto de Supabase (local o nube) | `http://127.0.0.1:54321` |
| `VITE_SUPABASE_ANON_KEY` | Clave pública anónima (`anon` / `publishable`) de Supabase | `eyJhbGciOi...` |
| `VITE_GOOGLE_SIGN_IN` | Habilita o deshabilita el botón "Entrar con Google" (`true` / `false`) | `false` (local) / `true` (nube) |

### Edge Functions (`supabase/.env.local` o secretos en producción)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `APP_URL` | URL base del frontend permitida para CORS y redirecciones (admite múltiples URLs separadas por comas; la primera se toma como principal) | `http://127.0.0.1:5173` |

---

## Base de datos y migraciones

Todo cambio en el esquema, políticas RLS o funciones RPC debe realizarse mediante una nueva migración dentro de `supabase/migrations/`. **No modifiques el esquema manualmente desde el panel web de Supabase.**

```bash
# 1. Crear una nueva migración
npx supabase migration new nombre_del_cambio

# 2. Reaplicar todas las migraciones desde cero y cargar seed.sql
npx supabase db reset

# 3. Regenerar los tipos TypeScript a partir del esquema local
npx supabase gen types typescript --local > src/types/database.types.ts
```

---

## Scripts y pruebas

| Comando | Descripción | Requisitos |
|---|---|---|
| `npm run dev` | Inicia el servidor de desarrollo con Vite | — |
| `npm run build` | Compila TypeScript (`tsc -b`) y genera el bundle de producción en `dist/` | — |
| `npm run preview` | Sirve localmente el bundle compilado en `dist/` | Haber corrido `npm run build` |
| `npm run lint` | Ejecuta el análisis estático con ESLint | — |
| `npm run test` | Ejecuta los tests unitarios de lógica de negocio con Vitest | — |
| `npm run test:db` | Ejecuta la suite pgTAP de permisos RLS, accesos, rutinas y finanzas | Supabase local corriendo |
| `npm run test:e2e` | Ejecuta las pruebas E2E de flujo completo en navegador con Playwright | Supabase local + Edge Function sirviendo `.env.e2e` |

### Ejecución de pruebas E2E

La primera vez, instalá el navegador de Playwright:

```bash
npx playwright install chromium
```

Antes de correr `npm run test:e2e`, dejá corriendo la Edge Function con la configuración de pruebas en otra terminal:

```bash
npx supabase functions serve --env-file supabase/.env.e2e
```

---

## Salida a producción

1. **Realizar un backup** completo de la base de datos de producción.
2. **Verificar precondiciones del esquema:**
   - La migración `00003_row_level_security.sql` **elimina todas las políticas previas** del esquema `public` para reemplazarlas por las definitivas.
   - La migración `00002` fallará si un mismo entrenador tiene dos clientes registrados con el mismo correo electrónico.
3. **Vincular el proyecto y aplicar las migraciones:**
   Si el esquema inicial (`00001`) fue cargado manualmente en su momento, primero marcalo como aplicado antes de hacer `push`:
   ```bash
   npx supabase link --project-ref <id-del-proyecto>
   npx supabase migration repair --status applied 00001
   npx supabase db push
   ```
4. **Desplegar la Edge Function de acceso de alumnos:**
   ```bash
   npx supabase functions deploy request-client-access
   ```
5. **Configurar los secretos de la función:**
   ```bash
   npx supabase secrets set APP_URL=https://tu-dominio.com
   ```
   *(Para permitir más de un origen, separalos con comas; el primero se usará como URL principal).*
6. **Configurar URLs de autenticación en Supabase:**
   En *Authentication → URL Configuration*, cargá el dominio de producción en **Site URL** y en **Redirect URLs**.
7. **Configurar un servidor SMTP propio:**
   El servicio de correo integrado por defecto en Supabase tiene un límite de envío muy bajo y no debe usarse en producción.
8. **Publicar el frontend:**
   Desplegá en Vercel (o plataforma equivalente con soporte para SPA rewrite hacia `/index.html`) definiendo las variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_GOOGLE_SIGN_IN`.

> **Importante:** las migraciones de base de datos y la nueva versión del frontend deben salir a producción al mismo tiempo. Activar RLS deshabilita por diseño los enlaces antiguos con formato `/alumno/:id`.

### Configurar "Entrar con Google" (opcional)

El acceso con Google está destinado exclusivamente a entrenadores (toda cuenta nueva autenticada por Google se registra con rol de entrenador; los alumnos siempre ingresan mediante el link `/t/:slug` de su entrenador).

1. En **Google Cloud Console**, creá un cliente OAuth 2.0 de tipo *"Aplicación web"* y agregá como URI de redirección autorizada:
   `https://<id-del-proyecto>.supabase.co/auth/v1/callback`
2. En el panel de **Supabase**, andá a *Authentication → Sign In / Providers → Google*, activalo y pegá el *Client ID* y el *Client Secret*.
3. En *Authentication → URL Configuration*, agregá a **Redirect URLs** cada dirección donde corra la aplicación (por ejemplo, `http://localhost:5173` y tu dominio de producción).
4. Definí `VITE_GOOGLE_SIGN_IN=true` en las variables de entorno del frontend. Si esta variable no está en `true`, el botón de Google se oculta automáticamente.

---

## Documentación adicional

- **[PRODUCT.md](./PRODUCT.md):** propósito del producto, contexto de uso en escritorio y gimnasio, reglas del dominio y principios de producto.
- **[DESIGN.md](./DESIGN.md):** sistema de diseño *"Hoja de Series"*, paleta de colores, jerarquía tipográfica, tokens y reglas de componentes.
