# Despliegue: Supabase + Cloud Run + Firebase Hosting

Guía manual para preparar la nube. El **agente IA no debe** ejecutar nada de aquí: requiere credenciales y decisiones de coste.

Stack:

- **DB + Storage:** Supabase prod (un solo proyecto, free tier).
- **API:** Google Cloud Run (`europe-southwest1`, Madrid).
- **Web:** Firebase Hosting (mismo proyecto GCP).
- **CI/CD:** GitHub Actions con Workload Identity Federation (sin keys JSON).

Coste objetivo: <2 USD/mes con tráfico bajo.

---

## 1. Supabase prod

1. Crear proyecto en https://supabase.com → región `eu-west-*`.
2. **Database → Connection string**:
   - Copiar `URI` puerto **5432** → este es `DIRECT_URL` (para `prisma migrate`).
   - Copiar `Transaction pooler` puerto **6543** + `?pgbouncer=true&connection_limit=10` → este es `DATABASE_URL` (runtime API). Con `--max-instances=2` son como mucho 20 conexiones del pooler; comprueba que el compute de Supabase las admite. Un límite de 1 serializa las consultas de cada instancia y ralentiza rutinas y sesiones. CI sigue comprobando con una sola conexión que los flujos simultáneos de asignación, sesiones y exportación no se bloquean (`apps/api/test/sessions/single-connection.postgres.spec.ts`).
3. **Project Settings → API**:
   - Copiar `URL` → `SUPABASE_URL`.
   - Copiar `service_role` secret → `SUPABASE_SERVICE_ROLE_KEY` (mantener oculto).
   - Copiar `anon` public key → `EXPO_PUBLIC_SUPABASE_ANON_KEY` (web).
4. **Storage → New buckets**:
   - `trainerpro-prod`, **público**. Solo catálogo subido por el coach (`library/`). Las imágenes GLOBAL del catálogo no van aquí: las sirve la API desde `/assets/exercises`.
   - `trainerpro-prod-private`, **privado**. Avatares, fotos de progreso y adjuntos de chat (`clients/`, `chat/`). El adaptador lo crea con `public: false` y se niega a usarlo si el bucket es público.
5. **Aplicar primera migración manualmente** desde local antes de activar CI:
   ```bash
   DIRECT_URL='postgresql://...:5432/postgres' \
   DATABASE_URL='postgresql://...:5432/postgres' \
     pnpm --filter @trainerpro/api db:migrate:deploy
   ```

### Medios privados

La API firma las rutas `clients/` y `chat/` con HMAC-SHA256 (`MEDIA_URL_SIGNING_SECRET`) y una caducidad (`PRIVATE_MEDIA_URL_TTL_SECONDS`, por defecto 3600). La URL es `/files/private/<ruta>?exp=&sig=`. No lleva sesión: la firma es la autorización, y solo la generan los endpoints que ya comprueban el acceso al cliente o al hilo. Una firma alterada, caducada o de otra ruta responde 403. `library/` y `/assets/exercises` siguen siendo públicos.

Orden al pasar un bucket que ya tiene fotos de cliente:

1. Desplegar la API con los dos buckets y el secreto.
2. `pnpm --filter @trainerpro/api exec tsx scripts/move-private-media.ts` (solo lista).
3. Repetir con `--apply`. Copia `clients/` y `chat/` al bucket privado, comprueba el tamaño y borra el original.
4. Cuando `clients/` y `chat/` ya no estén en `trainerpro-prod`, márcalo público. Hasta entonces la biblioteca del coach no se puede abrir sin sesión.
5. Abrir un cliente con foto y comprobar que la imagen carga desde `/files/private/` y que la URL pública antigua ya no existe.

En `trainerpro-prod` el bucket ya existía como privado. Las fotos de cliente se copiaron a `trainerpro-prod-private`. No lo pongas público mientras la API desplegada siga subiendo avatares a ese bucket.

---

## 2. Google Cloud Platform

### 2.1 Proyecto y APIs

1. Crear proyecto `trainerpro-prod`. Habilitar billing (tarjeta).
2. Anotar `PROJECT_ID` y `PROJECT_NUMBER`.
3. Habilitar APIs:
   ```bash
   gcloud services enable \
     run.googleapis.com \
     artifactregistry.googleapis.com \
     secretmanager.googleapis.com \
     iamcredentials.googleapis.com \
     iam.googleapis.com \
     --project=trainerpro-prod
   ```

### 2.2 Artifact Registry (imágenes Docker)

```bash
gcloud artifacts repositories create api-images \
  --repository-format=docker \
  --location=europe-southwest1 \
  --project=trainerpro-prod
```

### 2.3 Secret Manager

Crear los siguientes secrets (cada uno con `--data-file=-` y pegar el valor):

- `DATABASE_URL` (pooler 6543)
- `DIRECT_URL` (5432)
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET` → valor `trainerpro-prod`
- `SUPABASE_PRIVATE_STORAGE_BUCKET` → valor `trainerpro-prod-private`
- `MEDIA_URL_SIGNING_SECRET` → secreto aleatorio largo. Rotarlo invalida las URLs de medios privados ya emitidas; los clientes piden otras al recargar.
- `GEMINI_API_KEY`

```bash
echo -n 'postgresql://...' | gcloud secrets create DATABASE_URL --data-file=- --project=trainerpro-prod
# repetir para cada uno
```

### 2.4 Service Account de despliegue

```bash
gcloud iam service-accounts create github-deployer \
  --project=trainerpro-prod

SA="github-deployer@trainerpro-prod.iam.gserviceaccount.com"

for ROLE in roles/run.admin roles/artifactregistry.writer \
            roles/iam.serviceAccountUser roles/secretmanager.secretAccessor \
            roles/firebasehosting.admin; do
  gcloud projects add-iam-policy-binding trainerpro-prod \
    --member="serviceAccount:$SA" --role="$ROLE"
done
```

Dar al SA acceso a usar cada secret (más restrictivo que `secretAccessor` global, opcional pero recomendado):

```bash
for S in DATABASE_URL DIRECT_URL SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY \
         SUPABASE_STORAGE_BUCKET SUPABASE_PRIVATE_STORAGE_BUCKET \
         MEDIA_URL_SIGNING_SECRET GEMINI_API_KEY; do
  gcloud secrets add-iam-policy-binding $S \
    --member="serviceAccount:$SA" \
    --role=roles/secretmanager.secretAccessor \
    --project=trainerpro-prod
done
```

### 2.5 Workload Identity Federation (auth GitHub → GCP sin JSON keys)

```bash
PROJECT_NUMBER=$(gcloud projects describe trainerpro-prod --format='value(projectNumber)')

gcloud iam workload-identity-pools create github-pool \
  --location=global --project=trainerpro-prod

gcloud iam workload-identity-pools providers create-oidc github-provider \
  --location=global \
  --workload-identity-pool=github-pool \
  --display-name="GitHub Actions" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.repository_owner=assertion.repository_owner" \
  --attribute-condition="assertion.repository_owner=='<TU_USUARIO_GITHUB>'" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --project=trainerpro-prod

# Permitir que el repo asuma el SA
gcloud iam service-accounts add-iam-policy-binding $SA \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github-pool/attribute.repository/<USUARIO>/<REPO>" \
  --project=trainerpro-prod
```

Anotar el provider full path (lo necesita GitHub):

```
projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github-pool/providers/github-provider
```

---

## 3. Firebase Hosting

1. https://console.firebase.google.com → "Add project" → seleccionar el GCP `trainerpro-prod` existente.
2. Hosting → **Get started**, anotar `siteId` (por defecto = projectId).
3. En local:
   ```bash
   pnpm dlx firebase-tools login
   pnpm dlx firebase-tools init hosting
   # public dir: apps/web/dist
   # SPA: yes
   # Set up GitHub Actions: NO (lo gestionamos manual con WIF)
   ```
4. Esto crea `firebase.json` y `.firebaserc` en raíz. Commitearlos.

---

## 4. Secrets en GitHub (Settings → Secrets and variables → Actions)

**Variables:**

- `GCP_PROJECT_ID` = `trainerpro-prod`
- `FIREBASE_SITE` = el `siteId`

**Secrets:**

- `GCP_WORKLOAD_IDENTITY_PROVIDER` = el path de §2.5
- `GCP_SERVICE_ACCOUNT` = `github-deployer@trainerpro-prod.iam.gserviceaccount.com`
- `FIREBASE_SERVICE_ACCOUNT` = JSON de un SA con `roles/firebasehosting.admin` (la action de Firebase aún pide JSON; se puede generar uno limitado solo a Hosting). Ver https://github.com/FirebaseExtended/action-hosting-deploy
- `EXPO_PUBLIC_SUPABASE_URL` = mismo valor que `SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` = anon key

---

## 5. Primer despliegue

1. Verifica que todo lo de §1–4 está hecho.
2. Lanza manualmente el workflow desde GitHub → Actions → Deploy → **Run workflow**.
3. Ver los 3 jobs en orden (`deploy-db` → `deploy-api` → `deploy-web`).
4. Validar:
   ```bash
   curl https://api-<hash>-<region>.a.run.app/health
   open https://<siteId>.web.app
   ```
5. A partir de aquí, cualquier push a `main` despliega automáticamente.

---

## 5b. Landing (segundo sitio de Firebase Hosting, gratis)

La landing (`apps/landing`) es estática y vive en su propio sitio de Firebase Hosting, dentro del mismo proyecto. `firebase.json` tiene dos targets: `web` (la web del entrenador, sitio `trainerpro-prod`) y `landing` (sitio `trainerpro-landing`, definidos en `.firebaserc`). Si el `siteId` de tu web no es `trainerpro-prod`, cámbialo en `.firebaserc`.

Pasos manuales (una sola vez):

1. Crear el sitio: `pnpm dlx firebase-tools hosting:sites:create trainerpro-landing --project trainerpro-prod`. Si el nombre está ocupado, elige otro y actualiza `.firebaserc`, `index.html`, `robots.txt`, `sitemap.xml` y `VITE_SITE_URL`.
2. Primer despliegue manual: `pnpm --filter @trainerpro/landing build` y `pnpm dlx firebase-tools deploy --only hosting:landing`. Comprueba después que `hosting:web` sigue sirviendo la web del entrenador.
3. Variables de GitHub (Settings → Variables): `MOBILE_WEB_URL` (URL de producción de EAS Hosting), `LANDING_APK_URL` (ver más abajo) y `RELEASES_REPO` (por ejemplo `magobejm/trainerpro-releases`).
4. A partir de aquí el job `deploy-landing` de `deploy.yml` la publica en cada push a `main`, sin depender de la API ni de la base de datos.

Variables de build de la landing: ver `apps/landing/.env.example`. Sin ellas se usan los valores por defecto.

### Distribución del APK

El APK pesa unos 95 MB y el plan gratuito de Firebase Hosting da 360 MB/día de transferencia, así que el APK se sirve desde GitHub Releases:

1. Crea un repo **público** solo para binarios (`magobejm/trainerpro-releases`); los assets de un repo privado no se pueden descargar sin sesión.
2. Genera el APK con EAS (`eas build --profile production-apk --platform android`) y copia la URL del artefacto.
3. Lanza el workflow **Release APK** (Actions → Release APK → Run workflow) con esa URL y la versión. Necesita el secret `RELEASES_TOKEN` (token con permiso de contenido en el repo de releases).
4. La URL estable es `https://github.com/<repo>/releases/latest/download/trainerpro.apk`; ponla en `LANDING_APK_URL`. Con cada versión nueva actualiza las variables de GitHub `LANDING_APK_VERSION` y `LANDING_APK_SIZE` (por ejemplo `1.3.2` y `95 MB`); el siguiente despliegue de la landing las usa. El job manual `build-mobile-apk` de `deploy.yml` construye el perfil `preview` (canal de pruebas); para la landing usa el perfil `production-apk` desde tu equipo.

---

## 6. Desarrollo local

Usa **Supabase CLI** — te da DB + Auth + Storage + Studio en un solo stack, fiel a producción. La Data API (PostgREST y GraphQL) está apagada en `supabase/config.toml` (`api.enabled = false`), igual que en el proyecto alojado: los clientes no leen tablas por `/rest/v1`. Los datos pasan por la API NestJS.

```powershell
pnpm dlx supabase start         # arranca DB (54322), Auth, Storage, Studio
pnpm dev:webapi                 # API + web (lee apps/api/.env.local)
```

Studio en `http://127.0.0.1:54323`.

`apps/api/.env.local` apunta por defecto a Supabase CLI (puerto 54322 / db `postgres`).

### Workaround: imagen de Postgres no descarga

Si `pnpm dlx supabase start` falla con `EOF` descargando `public.ecr.aws/supabase/postgres:<version>` (problema intermitente de AWS ECR), re-etiqueta una versión cacheada como la nueva:

```powershell
docker images public.ecr.aws/supabase/postgres                                      # ver cacheadas
docker tag public.ecr.aws/supabase/postgres:<vieja> public.ecr.aws/supabase/postgres:<nueva>
pnpm dlx supabase start
```

### El docker-compose Postgres del repo NO es para dev

`docker-compose.yml` define un `postgres:16-alpine` en el puerto 5432. **Solo lo usa el CI** (job `db-migrations` de `.github/workflows/ci.yml`) para validar que las migraciones aplican desde cero en cada PR. No lo arranques en local — confunde con la DB de Supabase CLI.

---

### Colores de los días de rutina por cliente

La migración `0037_client_routine_day_colors` crea únicamente la tabla de preferencias `client_routine_day_color`, con una clave única por cliente y día. No modifica los eventos agendados ni los datos existentes. Guardar una preferencia afecta a las nuevas sesiones que se arrastren al calendario.

Orden de despliegue: aplicar las migraciones con `db:migrate:deploy`, publicar la API y después la web. Las versiones anteriores de la API pueden convivir con la tabla nueva; al revertir código se conserva la tabla. No ejecutar `migrate reset` ni semillas para desplegar este cambio.

Las pruebas HTTP con PostgreSQL usan `TEST_ROUTINE_COLORS_DATABASE_URL` y exigen una base local independiente cuyo nombre empiece por `routine_colors_test_`.

## 7. Diagnóstico de coste

Mensualmente comprobar:

- **GCP → Billing**: alerta a 5 USD recomendada.
- **Supabase → Settings → Usage**: DB <500 MB, Storage <1 GB.
- **Cloud Run → Metrics**: instance count debe caer a 0 cuando no hay tráfico.

Si Storage de Supabase se acerca a 1 GB:

- Comprimir/redimensionar fotos en upload (`sharp` ya está en deps).
- Si no es suficiente, migrar bucket a GCS (escribir tercer adaptador en `apps/api/src/modules/files/infra/`).
