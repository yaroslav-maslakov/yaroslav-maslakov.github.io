# Environment configuration and deployment

The repository contains one shared application codebase. Environment-specific public Supabase configuration is injected during the build and is never stored in application source files.

## Staging — Cloudflare Pages

Project: `journalist-site-staging`  
Branch: `staging`  
Build command: `APP_ENV=staging npm run build`  
Output directory: `dist`

Cloudflare Pages project variables (both Production and Preview scopes):

- `SUPABASE_URL` — staging project URL (`https://fjdwyhzfqchrnxozeitv.supabase.co`)
- `SUPABASE_ANON_KEY` — staging publishable/anon key
- `APP_ENV` — `staging`

## Production — GitHub Pages

The workflow `.github/workflows/deploy-production.yml` builds the site on pushes to `main`. Before enabling it:

1. In repository Settings → Secrets and variables → Actions → Variables, add:
   - `SUPABASE_URL` — production project URL (`https://jtplvfweyguheyqyewal.supabase.co`)
   - `SUPABASE_ANON_KEY` — production publishable/anon key
2. In repository Settings → Pages → Build and deployment, select **GitHub Actions** as the source.
3. Confirm the `github-pages` environment is allowed to deploy.

The workflow sets `APP_ENV=production`. The build script refuses to build if the project URL does not match the selected environment.

## Security rules

- Browser configuration contains only the public Supabase URL and publishable/anon key. These values are expected to be visible to site visitors.
- Never put a Supabase `service_role` key, database password, DeepL key, GA4 service-account JSON, or any other privileged credential in browser configuration, GitHub Variables, or generated static files.
- Privileged credentials belong only in the corresponding Supabase project's Edge Function secrets.
- Keep staging and production Supabase projects, Auth users, storage, and secrets separate.
- The build emits `dist/assets/js/app-config.js`; this generated file is ignored by Git and must not be committed.
- The build fails if required variables are missing, if the Supabase URL belongs to the wrong environment, or if hard-coded Supabase credentials remain in HTML/JS.
