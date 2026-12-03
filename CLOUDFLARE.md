# Deploy the portfolio to Cloudflare Workers

Use Node.js 22.12 or newer in a supported LTS line. On Windows, run the Cloudflare commands from a Linux checkout in WSL and install dependencies inside WSL. Vercel continues to use `npm run build`.

## Local preview

Use a clean build directory without real `.env` or `.env.*` files. Next.js reads those during prerendering, and OpenNext can copy their contents into the Worker bundle. Keep local Worker secrets in the ignored `.dev.vars` file.

```sh
npm ci
cp .dev.vars.example .dev.vars
```

Fill in the four entries locally, then run:

```sh
npm run preview
```

Open the local URL printed by Wrangler. The preview uses local Cloudflare cache storage. Next.js can prerender seed content before Wrangler supplies the runtime secrets. Public pages and `/api/content` have a 60-second revalidation period. A rendered homepage alone cannot confirm Atlas connectivity. With an existing admin account, sign in and read a known database record in the admin panel.

## Secrets and Atlas

| Secret | Purpose |
| --- | --- |
| `MONGODB_URI` | Atlas connection string, including the intended database name. |
| `JWT_SECRET` | Random signing secret of at least 32 characters for admin cookies. |
| `ADMIN_EMAIL` | Email address for the first admin login. |
| `ADMIN_PASSWORD` | Password for the first admin login. Subsequent logins use the stored bcrypt hash. |

The default Workers egress has no fixed IP. For this direct public Atlas connection, configure Atlas **Network Access** to allow `0.0.0.0/0`. That permits connections from any IPv4 address. Use TLS and a database user scoped to the portfolio database.

`NEXT_PUBLIC_SITE_URL` is an optional public build variable for the site's canonical URL. `ADMIN_RESET` is an optional recovery switch. Leave it unset during normal operation.

## Deploy from the command line

Sign in and create the R2 cache bucket once. Enable R2 in the Cloudflare account first.

```sh
npx wrangler login
npx wrangler r2 bucket create shuvo-portfolio-cache
```

Set each production secret at the interactive prompt. Wrangler can offer to create the Worker on the first secret upload.

```sh
npx wrangler secret put MONGODB_URI
npx wrangler secret put JWT_SECRET
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASSWORD
npm run deploy
```

The Worker is named `shuvo-portfolio`. Its R2 bucket stores incremental cache entries. The self-reference and SQLite-backed Durable Objects handle timed revalidation and invalidation after admin edits. Wrangler applies the Durable Object migration during deployment. [OpenNext caching](https://opennext.js.org/cloudflare/caching)

Wrangler 4.171.0 measured this build at **1,543.85 KiB gzip** against the **3,072 KiB** Workers Free limit. To remeasure a locally built Worker without uploading it or populating the remote cache, run `OPEN_NEXT_DEPLOY=true npx wrangler deploy --dry-run` in WSL or Linux. [OpenNext Worker size limits](https://opennext.js.org/cloudflare#note-on-worker-size-limits)

## Deploy automatically from GitHub

In **Workers & Pages**, select the Worker and connect its build settings to the GitHub repository. Select the branch to deploy and use the repository root as the build directory. Create the cache bucket and configure the four Worker runtime secrets before the first deployment.

| Dashboard setting | Value |
| --- | --- |
| Build command | `npx opennextjs-cloudflare build` |
| Deploy command | `npx wrangler deploy` |

Set `NEXT_PUBLIC_SITE_URL` in the build environment if using a custom domain. Keep admin credentials and the signing secret in Worker secrets. Provide a separate build-time database credential only if the prerender step must read Atlas.
