# agentfiles

Temporary file uploads built for AI agents. Mint a single-use key, hand the
generated prompt to your agent, and let it `curl` a build (an APK, a zip, a
binary…) straight to a shareable link. Every uploaded file auto-expires and is
deleted after a lifetime you choose (24 hours by default).

## How it works

1. Sign in and create an **upload key**. Choose:
   - **File lifetime** — how long uploaded files live before they're purged.
   - **Usage** — single-use (one upload, then dead) or multi-use.
   - Optional max file size and an expiry for the key itself.
2. agentfiles shows a ready-to-paste **agent prompt** containing the secret
   key and a `curl` command. The secret is shown only once.
3. Your agent uploads a file and gets back a `downloadUrl`.
4. The file is served from that link until it expires, then it's gone.

### Upload API

```
POST /api/v1/upload
Authorization: Bearer <upload-key>      # or:  X-Upload-Key: <upload-key>
```

Two body styles are supported:

```bash
# raw binary (recommended for large files)
curl -sS -X POST "$APP_URL/api/v1/upload" \
  -H "X-Upload-Key: ak_xxx" \
  -H "X-Filename: app.apk" \
  --data-binary @./app.apk

# multipart form
curl -sS -X POST "$APP_URL/api/v1/upload" \
  -H "X-Upload-Key: ak_xxx" \
  -F "file=@./app.apk"
```

Response (`201`):

```json
{
  "id": "…",
  "filename": "app.apk",
  "contentType": "application/vnd.android.package-archive",
  "sizeBytes": 200000,
  "downloadUrl": "https://example.com/f/…",
  "expiresAt": "2026-06-15T06:18:31.424Z",
  "usesRemaining": 0
}
```

Errors: `401` (missing/invalid key), `403` (revoked/expired/exhausted key),
`413` (file too large).

## Tech stack

- **Next.js 16** (App Router) + **Tailwind CSS v4** + **shadcn/ui**
- **better-auth** for email/password auth
- **Drizzle ORM** + **PostgreSQL**, with drizzle-kit as the migrator
- File blobs stored on disk under `STORAGE_DIR`

## Local development

```bash
pnpm install
cp .env.example .env          # then edit values
# start a Postgres (or use: docker compose up db)
pnpm db:migrate               # apply migrations
pnpm dev
```

Generate a new migration after changing `src/db/schema.ts`:

```bash
pnpm db:generate
```

## Running with Docker

Build and run the whole stack (app + Postgres + a cleanup worker):

```bash
export BETTER_AUTH_SECRET=$(openssl rand -base64 32)
export APP_URL=http://localhost:3000
docker compose up --build
```

Migrations run automatically on container start. To use the prebuilt image
published to GHCR instead of building locally:

```bash
docker compose -f docker-compose.ghcr.yml up
```

### Configuration

| Variable             | Description                                            |
| -------------------- | ------------------------------------------------------ |
| `DATABASE_URL`       | Postgres connection string                             |
| `BETTER_AUTH_SECRET` | Random secret for auth (`openssl rand -base64 32`)     |
| `BETTER_AUTH_URL`    | Public base URL (used for auth + generated links)      |
| `APP_URL`            | Public base URL (preferred for generated links)        |
| `STORAGE_DIR`        | Directory for uploaded blobs (default `/data/uploads`) |
| `MAX_UPLOAD_BYTES`   | Hard per-file size ceiling (default 1 GiB)             |
| `CRON_SECRET`        | If set, required to call `/api/cron/cleanup`           |

### Expiring files

Expired files are removed two ways:

- **On access** — an expired download is purged and returns `410 Gone`.
- **On a schedule** — the `cleanup` worker posts to `/api/cron/cleanup`
  periodically (hourly by default).

## Releases

Pushing a `v*` tag triggers the GitHub Actions workflow
(`.github/workflows/release.yml`), which builds the image on a
[Blacksmith](https://blacksmith.sh) runner and publishes it to
`ghcr.io/jsserve-org/agentfiles`.

```bash
git tag v0.1.0
git push origin v0.1.0
```
