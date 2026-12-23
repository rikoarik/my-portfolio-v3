# Content manager

## Edit the live site

Sign in to [production admin](https://arklabs.my.id/admin) with the production password. Open **Projects**, **Profile**, **Services** or **Pages & SEO**. Dots mark sections with unsaved changes. **Simpan konten** publishes all changed content sections together, including links affected by a project slug change. The project status field is a public label. Even a project labeled Draft will appear once you save.

Use **Lihat situs** or reload a public page to check the result. The public HTML, project routes, sitemap and chat context read the published content without a rebuild. If another session saved first, copy your edits before reloading. **AI Chat** has a separate **Simpan AI** button. See [AI configuration](CHAT.md) for access and recovery.

The production function stores edited sections in a private Vercel Blob at `portfolio/content.v1`. Unedited sections use the JSON files in the deployment. A section that matches the bundled version again returns to file defaults. A deploy keeps the saved sections. Editing local JSON does not overwrite them. If storage is unavailable, public pages can still render the bundled files.

Upload public images only. The uploader stores WebP variants under `portfolio/images/`. Each file becomes accessible through its own `/api/image` link. Removing a reference does not delete the file. Never put secrets in public fields. The Indonesian dictionary and photography archive are still maintained in the repo. New strings without a translation appear as entered in both languages.

## Production access

The admin checks the signed cookie against an active session in private Blob storage on each request. Logout revokes that session on the server. Sessions expire after four hours. The registry keeps up to 32 active sessions and prunes expired entries on the next update. If a session expires during editing, copy the changes before signing in again.

The server decodes and re-encodes static WebP images before storing them. Each image is limited to 12 megapixels and 8192 pixels in height. Login and chat throttling currently apply per function instance. For a shared quota across instances, configure rate limits at the hosting edge.

## Local development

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

## Local images

Uploads are resized in the browser to a 1600 px WebP and a 480 px WebP, then
stored in `public/images/cms/`. Existing images can be referenced by path from
the asset fields.

## Local builds

To preview a static version of the local content, run the following command.

```sh
npm run build
```

Or use **Build & file details → Build site** in the sidebar, which runs the same command and shows the
last lines of output. The build prerenders every page from `content/*.json`
into `dist/`.

## Local access

- The CMS API is registered by a Vite plugin (`cms/vite-cms.ts`) that only runs
  on the dev server. `npm run build` ignores it (the prerender uses
  `configFile: false`).
- `CMS_PASSWORD` is read from `.env*` (never bundled).
- Sessions use an HMAC-signed, HttpOnly, SameSite=Strict cookie. Mutations also
  require an `x-cms-request` header and a matching `Origin`.
- Login attempts are limited to 8 per 10 minutes per client.
- The dev server binds to `127.0.0.1`. Do not expose it on a public network
  while the CMS is enabled.

The production function at `/api/admin` has its own session and storage. It cannot run a local build or write to the repo.

## Smoke test

With the dev server running:

```sh
CMS_PASSWORD=your-password node scripts/cms-smoke.mjs
```

It signs in, visits every section, checks for console errors, and writes
screenshots to `/tmp/cms-*.png`. Set `CMS_URL` to use another port.
