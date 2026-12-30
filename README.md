# rubyat.me

A static Astro site. The forms and comments use four functions in a Supabase database.

## Go live
1. Supabase: create a project, open SQL Editor, run `database/setup.sql`, then `private/cv-upload.sql`.
2. Copy the project URL and the **publishable** key into `src/site.config.ts`. Never use the secret key.
3. In the repository's Settings > Pages, choose GitHub Actions as the source and tick Enforce HTTPS. Do this **before** the next step: with the old "Deploy from a branch" setting, GitHub would publish the source files instead of the site.
4. Merge to `main`. The workflow builds and publishes the site.

## Look after it
- **Requests:** Supabase > Table Editor > `cv_requests` and `requests`.
- **Comments:** Table Editor > `comments`. Tick `approved` to publish one.
- **New CV:** edit `src/profile.ts`, run `npm run cv`, then run the new `private/cv-upload.sql`.
- **New project:** add a `.md` file to `src/content/projects` (copy an existing one) and photos to `public/images/projects`. `cover` replaces the drawing; `gallery` adds more photos.
- Supabase can pause a free project after a week with very little use and emails a warning first. Resume it from its dashboard.

## Security
- Tables have row level security, no policies and no public grants. Visitors can only call `request_cv`, `send_request`, `add_comment` and `list_comments`.
- Each visitor can send 8 messages an hour, 400 a day are accepted in total, and a hidden field catches simple bots.
- A content security policy lets pages run only this site's own scripts and contact only the database.
- Turn on two-factor sign-in for GitHub, Supabase and the domain registrar. Those accounts control the site.
- `npm audit` reports issues in svgo's parsers, a build tool that Astro depends on. Nothing from it is in the published pages. Dependabot will offer the fix when Astro has it.

## Test
`npx astro build`, serve `dist`, then `BASE=http://127.0.0.1:4401 node tests/site.test.mjs`.
