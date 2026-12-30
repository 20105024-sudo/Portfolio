# rubyat.me

A static Astro site. The forms, comments and blog use functions in a Supabase database.

## Go live
1. Supabase: create a project. In Authentication > Users, choose Add user, enter your email and a strong password, and tick Auto Confirm User. This must be the only account.
   Then open SQL Editor and run `database/setup.sql`, `private/cv-upload.sql` and `private/blog-drafts.sql` (made by `node scripts/build-blog-seed.mjs`). The first file makes the only account the owner.
   Last, in the Authentication sign-in settings, turn off "Allow new users to sign up".
2. Copy the project URL and the **publishable** key into `src/site.config.ts`. Never use the secret key.
3. In the repository's Settings > Pages, choose GitHub Actions as the source and tick Enforce HTTPS. Do this **before** the next step: with the old "Deploy from a branch" setting, GitHub would publish the source files instead of the site.
4. Merge to `main`. The workflow builds and publishes the site.

## Look after it
- **Blog:** open `/write/` on the site and sign in. Write, add hashtags and pictures, then save a draft or publish. The post appears at once, with no rebuild. The blog shows only hashtags that have a published post.
- **Comments and messages:** the other two tabs on `/write/`. A comment is public only after you approve it.
- **Password:** change it in Supabase > Authentication > Users.
- **Suggested hashtags:** `starterTags` in `src/site.config.ts`.
- **Logo:** `public/logo.svg` (header), `logo-light.svg` (footer), `icon.svg` and `icon-180.png` (tab and phone).
- **New CV:** edit `src/profile.ts`, run `npm run cv`, then run the new `private/cv-upload.sql`.
- **New project:** add a `.md` file to `src/content/projects` (copy an existing one) and photos to `public/images/projects`. `cover` replaces the drawing; `gallery` adds more photos.
- Supabase can pause a free project after a week with very little use and emails a warning first. Resume it from its dashboard.

## Security
- Tables have row level security, no policies and no public grants. Visitors can only call `request_cv`, `send_request`, `add_comment`, `list_comments`, `list_posts` and `get_post`. The writing functions and picture uploads check that the caller is the owner; another account gets nothing.
- Posts are Markdown. The site builds the page from a short list of safe elements, so HTML or scripts in a post appear as plain text.
- Each visitor can send 8 messages an hour, 400 a day are accepted in total, and a hidden field catches simple bots.
- A content security policy lets pages run only this site's own scripts and contact only the database.
- Turn on two-factor sign-in for GitHub, Supabase and the domain registrar. Those accounts control the site.
- `npm audit` reports issues in svgo's parsers, a build tool that Astro depends on. Nothing from it is in the published pages. Dependabot will offer the fix when Astro has it.

## Test
`npx astro build`, serve `dist`, then `BASE=http://127.0.0.1:4401 node tests/site.test.mjs`.

`tests/blog.test.mjs` runs the blog and writing page from sign-in to delete against a local database. The settings it needs are listed at the top of the file.
