# NUTRIKOWI ERP en la nube (plan gratis)

El ERP de `docs/erp/` funciona de dos formas:

- **Demostración** (como hasta ahora): `docs/erp/js/nube-config.js` vacío. Datos ficticios, se
  guardan solo en el navegador y hay selector «Ver como».
- **Real**: con los datos del proyecto de Supabase en `nube-config.js`. Cada persona entra con
  usuario y contraseña, solo ve lo de su puesto y todo se guarda en la nube.

Todo cabe en planes gratuitos y sin tarjeta: **Supabase Free** (base de datos, inicio de sesión,
fotos y la función de usuarios) y **Cloudflare Pages** (publica la página).

## Qué hay en esta carpeta

| Archivo | Para qué |
|---|---|
| `supabase/migrations/20261217000000_erp.sql` | Tablas, permisos por rol (Row Level Security), folios, bitácora y almacenamiento de fotos |
| `supabase/functions/usuarios/index.ts` | Alta de usuarios, contraseñas y bajas (solo el jefe); crea al primer jefe |
| `supabase/config.toml` | Configuración para probar en local (`supabase start`) |

### Cómo se guardan los datos

- Cada registro (recepción, carga, orden de trabajo, curso…) es una fila de `registros` con sus
  datos en JSON. Los catálogos y ajustes son una fila por clave.
- La tabla `permisos` dice qué ve y qué cambia cada rol:
  - **Jefe**: todo.
  - **Almacenista**: lee materias primas, crea recepciones y corrige solo las suyas, y da de alta
    choferes, unidades, guardias e insumos. No ve diésel, patio ni capacitación.
  - **Supervisor de patio**: lee los catálogos del patio, crea y ve solo sus solicitudes y las
    órdenes que salieron de ellas. No ve los demás módulos.
- La base pone el autor, las fechas y los folios (`MP-…`, `HZ-…`). Nada se borra físicamente:
  se marca como borrado, y cada cambio queda en `bitacora`.
- Las fotos van al bucket privado `fotos`, comprimidas a ~1024 px (unos 150 KB cada una).

## Instalación (una sola vez)

Se necesita Node.js. Los comandos se corren desde la raíz del repositorio.

1. **Entrar a Supabase desde la terminal** (abre el navegador para autorizar):
   ```bash
   npx supabase login
   ```
2. **Ligar el proyecto.** El *project ref* está en Supabase → Project Settings → General:
   ```bash
   npx supabase link --project-ref TU_PROJECT_REF --workdir nube
   ```
3. **Crear las tablas y permisos:**
   ```bash
   npx supabase db push --workdir nube
   ```
4. **Publicar la función de usuarios:**
   ```bash
   npx supabase functions deploy usuarios --no-verify-jwt --workdir nube
   ```
5. **Cerrar el registro libre.** En Supabase → Authentication → Sign In / Providers, desactiva
   «Allow new users to sign up». Las cuentas solo las crea el jefe desde el ERP.
6. **Conectar la página.** En Supabase → Project Settings → API copia la *Project URL* y la
   *publishable key* (o la *anon key*) en `docs/erp/js/nube-config.js`:
   ```js
   window.NUTRIKOWI_NUBE = { url: 'https://TU_PROYECTO.supabase.co', llave: 'sb_publishable_…' };
   ```
   Ambas son públicas por diseño. **Nunca** pongas ahí la *secret key* ni la *service_role key*.
7. **Publicar en Cloudflare Pages** (abre el navegador para autorizar la primera vez):
   ```bash
   npx wrangler login
   ```
   ```bash
   npx wrangler pages deploy docs --project-name nutrikowi-erp --branch main
   ```
   El ERP queda en `https://nutrikowi-erp.pages.dev/erp/`.
8. **Primer uso.** Abre esa dirección: como no hay usuarios, pide crear la cuenta del Jefe de
   Seguridad Industrial. Después, desde el menú con su nombre → *Usuarios del ERP*, el jefe da de
   alta al almacenista y al supervisor de patio.

Para publicar cambios después, repite el paso 7. Si cambia la base de datos, repite el paso 3.

## Límites del plan gratis y qué hacer

| Límite | Qué pasa | Qué hacer |
|---|---|---|
| El proyecto se pausa tras 7 días sin uso | Nadie puede entrar | Reactivarlo con un clic en el panel de Supabase; no se pierde nada |
| 500 MB de base de datos | Alcanza para años de registros | Revisar en el menú → *Espacio usado* |
| 1 GB de fotos | Unas 6,000 fotos | Igual; si pasa del 85 %, archivar las más antiguas |
| Sin respaldos automáticos | — | Menú → *Descargar respaldo* (Excel y JSON) cada mes, guardarlo en USB o Drive |

## Probar en local

Con Docker:
```bash
npx supabase start --workdir nube
```
```bash
npx supabase functions serve --workdir nube
```
Y en `nube-config.js` usar `url: 'http://127.0.0.1:54321'` y la *publishable key* que imprime
`supabase start`. No subas ese cambio.
