# Content manager

[Production admin](https://arkdev.my.id/admin) manages AI Chat. Sign in with the production password, update the connection or Markdown, then click **Simpan**. No rebuild is needed. See [AI configuration](CHAT.md) for storage, access and recovery.

The local CMS at `http://127.0.0.1:5173/admin` also edits portfolio content and uploads images. The instructions below describe this local CMS.

## Start

1. Create `.env.local` (already present in this workspace) with a password:

   ```sh
   CMS_PASSWORD=choose-a-real-password
   ```

2. Run the site:

   ```sh
   npm run dev
   ```

3. Open `http://127.0.0.1:5173/admin` and sign in.

The first screenshot/visit may briefly show the loading state while the admin
chunk is fetched. The site's intro reel is skipped on `/admin`.

## What is editable

| Section | File | Used by |
| --- | --- | --- |
| Projects | `content/projects.json` | `/work`, case studies, home page |
| Profile | `content/profile.json` | Home, About, footer |
| Services | `content/services.json` | `/services` |
| Pages & SEO | `content/site.json` | browser titles and descriptions |
| AI Chat | `content/chat/rules.md`, `content/chat/knowledge.md` and a private local connection file | Floating portfolio assistant |

See [Chat settings](CHAT.md) for provider configuration and how to update the assistant. The CMS never returns a stored API key. Configure the live provider separately in the production admin.

The photography archive on `/interest` is still code-managed in
`src/content/interest.ts` (an Instagram export with 37 unique frames, chapters, and
scattered hero positions). It is intentionally left out of the CMS until that
page's redesign settles; wiring it up would mean moving that data into JSON.

Saving writes pretty-printed JSON atomically (temp file + rename). Vite reloads
the site as soon as a file changes, so edits are visible immediately in dev.

Renaming a project slug also updates `relatedSlugs` and service proof links in
the draft. Both sections are marked unsaved, so save them together.

## Find and edit content

Use **Search projects** to filter by title, slug, category or status. On narrow screens click **Switch** first. Use **Overview** for card details, **Story** for your contribution, **Media** for the cover and gallery, and **Links** to select related projects by name. **Pages & SEO** shows a search preview for the selected page.

## Images

Uploads are resized in the browser to a 1600 px WebP and a 480 px WebP, then
stored in `public/images/cms/`. Existing images can be referenced by path from
the asset fields.

## Publishing

The content manager edits files; it does not deploy. For production:

```sh
npm run build
```

Or use **Build & file details → Build site** in the sidebar, which runs the same command and shows the
last lines of output. The build prerenders every page from `content/*.json`
into `dist/`.

## Security

- The CMS API is registered by a Vite plugin (`cms/vite-cms.ts`) that only runs
  on the dev server. `npm run build` ignores it (the prerender uses
  `configFile: false`).
- `CMS_PASSWORD` is read from `.env*` (never bundled).
- Sessions use an HMAC-signed, HttpOnly, SameSite=Strict cookie. Mutations also
  require an `x-cms-request` header and a matching `Origin`.
- Login attempts are limited to 8 per 10 minutes per client.
- The dev server binds to `127.0.0.1`. Do not expose it on a public network
  while the CMS is enabled.

The live admin uses a separate Vercel Function at `/api/admin`. The local file, upload and build endpoints are unavailable there.

## Smoke test

With the dev server running:

```sh
CMS_PASSWORD=your-password node scripts/cms-smoke.mjs
```

It signs in, visits every section, checks for console errors, and writes
screenshots to `/tmp/cms-*.png`. Set `CMS_URL` to use another port.
