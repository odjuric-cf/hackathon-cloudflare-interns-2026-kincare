# KinCare

A hackathon demo for a carer dashboard built on Cloudflare Workers, D1, R2, and Workers AI.

## Local development

```txt
pnpm install
pnpm run dev
```

Then open http://localhost:5173.

Seed the local D1 database:

```txt
pnpm run db:migrate
pnpm run db:seed
```

Generate TypeScript types from `wrangler.jsonc`:

```txt
pnpm run cf-typegen
```

## Production deployment

1. Make sure you are logged in to Wrangler and your account ID is set:

```txt
wrangler login
export CLOUDFLARE_ACCOUNT_ID=<your-account-id>
```

2. Create the R2 buckets (D1 is auto-provisioned on first deploy):

```txt
pnpm run r2:create
```

3. Apply D1 migrations to the remote database:

```txt
pnpm run db:migrate:remote
```

4. Deploy the Worker and assets:

```txt
pnpm run deploy:prod
```

If you already have a D1 database, add its ID to `wrangler.jsonc` under `d1_databases[0].database_id` instead of relying on automatic provisioning.

## Environment variables

Copy `.dev.vars.example` to `.dev.vars` for local development secrets. `CLOUDFLARE_ACCOUNT_ID` should be exported in your shell; it is not read from `.dev.vars`.

Pass `CloudflareBindings` as generics when instantiating Hono:

```ts
// src/server/index.ts
const app = new Hono<{ Bindings: CloudflareBindings }>()
```
