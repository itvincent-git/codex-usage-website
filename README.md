# Codex Usage Desktop website

Static, six-language website (English, Simplified Chinese, Traditional Chinese, Japanese, Korean, and German) for [Codex Usage Desktop](https://github.com/itvincent-git/codex-usage-desktop). Built with Astro 7, TypeScript, Tailwind CSS, MDX, and small React navigation islands.

## Local development

Requires Node.js 24 and pnpm 11.

```sh
pnpm install
pnpm dev
```

Check the source and generated site:

```sh
pnpm check
pnpm build
pnpm verify
```

Run the browser regression checks against a production preview (using the port printed by Astro):

```sh
pnpm preview --host 127.0.0.1 --port 4322
# In another terminal:
playwright-cli open http://127.0.0.1:4322
playwright-cli run-code --filename scripts/verify-ui.playwright.js
```

The browser checks cover all six languages, language switching, responsive layouts, theme contrast, keyboard navigation, Windows and Mac downloads, scroll animations, reduced motion, and navigation with JavaScript disabled.

The build writes static files to `dist/`. Documentation lives in `src/content/docs/{en,zh,zh-tw,ja,ko,de}`. Each guide needs the same slug in all six languages for language switching and alternate links. Each language has 20 pages, including the homepage, download page, five feature pages, documentation index, and twelve guides. The site verifier also checks that guide links stay in their own language.

Shared colors and typography live in `tailwind.preset.mjs`. The marketing pages use the app's light palette. Documentation follows the system color scheme. Shared navigation and buttons live in `src/styles/global.css`, with demo interfaces in `src/styles/visuals.css`.

The homepage uses `src/styles/home.css` and `src/lib/tour.ts`. Each section sets a background via `data-tone`. Illustrations marked with `data-motion` animate on entry and pause offscreen. Render the final state in HTML so the page works with JavaScript disabled and with reduced motion. Use fictional data for every example.

## UI/UX skill

[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) is installed in the development environment's global Codex skills directory, `$CODEX_HOME/skills/ui-ux-pro-max/` (default: `~/.codex/skills/ui-ux-pro-max/`). It provides UI/UX guidance and search data, including Astro recommendations. Requires Python 3; no extra Python packages are needed. The skill is no longer bundled in this repository and is optional for building the website.

Invoke it in a prompt, for example: `Use $ui-ux-pro-max to review this site's responsive layout.` To check the global search tool from any directory:

```sh
python3 "${CODEX_HOME:-$HOME/.codex}/skills/ui-ux-pro-max/scripts/search.py" "responsive layout" --stack astro
```

The installed revision and local adaptations are recorded in `UPSTREAM.md` inside the global skill directory. The [security audit](UI_UX_PRO_MAX_SECURITY_AUDIT.md) records the reviewed version and migration.

## Deployment

For local deployment, install the locked dependencies and sign in to the Cloudflare account that owns `itvincent.net`:

```sh
pnpm install --frozen-lockfile
pnpm exec wrangler login
pnpm run deploy
```

`pnpm run deploy` checks the source, builds the site, verifies the generated pages, and deploys to https://codex-usage.itvincent.net. Any failed step stops the deployment. To run the same checks and validate the deployment package without publishing or requiring a login:

```sh
pnpm run deploy --dry-run
```

For non-interactive deployment, provide `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` through your environment instead of running `wrangler login`. Keep credentials out of Git.

The `main` branch workflow checks and deploys the site with Wrangler. Set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as GitHub Actions secrets. The Cloudflare account must own `itvincent.net`. `wrangler.jsonc` defines the custom domain. Astro renders all pages as static files.

The homepage plays the intro MP4 inline on demand. Only that asset runs through `worker/video.mjs` before static serving, to support [byte range requests for video playback](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests). These requests count toward Workers usage. The build generates `worker/intro-size.mjs` from the packaged file. Keep the route in sync if you rename the MP4. To test playback and seeking against the local Cloudflare runtime, run the following commands in separate terminals after `pnpm build`.

```sh
pnpm exec wrangler dev --local --port 8787
# In another terminal
node scripts/verify-video.mjs http://127.0.0.1:8787
```

Download links target fixed filenames under the desktop project's latest GitHub release. Keep those filenames in sync if its release process changes. The public settings and pricing screenshots show interface settings and public model prices. The account screenshot uses fictional account information. Usage and session visuals use sample data. The social card is a source-controlled SVG with sample data, rendered to `public/og.png` for social previews.
