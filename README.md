# No Fear AI

For students and researchers: check that references are real, and read clear answers about AI with sources you can check. A lot of what people read about AI has no source, no date and plenty of hype or fear; every article here lists its sources and shows when it was last updated.

Built with Next.js 16 (App Router) and Supabase. The goal is "build little, but build it solid": a short feature list where every write path is checked twice, once in the app and once in the database.

## Features

- **Articles** with five fixed topics (AI basics, AI for study, AI at work, checking sources, AI scams & safety), tags, topic and tag pages, Markdown and drafts
- **Sources on every article**: a published article must list at least one source (enforced in the app and in the database) and shows its published and last-updated dates
- **Home**: headline and Reference Check first, then three feature boxes, a chatbot comparison table, three steps, three guides (chosen in `lib/featured.ts`) and a few lines about the author
- **Guides** (`/guides`): every listed article, featured ones first. Articles in `HIDDEN_SLUGS` (`lib/featured.ts`) stay online at their own address but are left out of every list and the sitemap, and carry `noindex`; a topic with nothing left to read redirects to `/guides`
- **Start here** (`/start`): a short, sourced guide for people new to AI
- **About** (`/about`): the site's purpose, how articles are checked, how AI is used, and how to report a mistake
- **Library** of original sources (papers, reports, articles, PDFs), each with a plain-English summary
- **Passwordless sign-in**: a code by email (works inside the Threads and Instagram browsers, where Google refuses sign-in), or Google
- **Saved lists** (`/my-lists`): a signed-in reader can save the reference list they just checked. Saved only on their click, readable only by them (RLS), never the essay
- **Comments** for signed-in readers
- **Forum** (threads + replies), hidden for now: only admins can open `/forum`. Set `FORUM=on` and redeploy to bring it back; no data is deleted
- **Reporting**: content reported by 3 different people is hidden automatically until reviewed
- **Admin area**: write and edit posts, manage library sources, review reports (hide, unhide, delete, dismiss)
- **Paper Check** (`/tools/paper-check`): paste a DOI or a title and get a plain-English credibility report (retractions incl. Retraction Watch data, preprint vs peer-reviewed, journal checks, citations, funding), built on the free Crossref and OpenAlex APIs
- **Reference Check** (`/tools/reference-check`, also on the homepage): paste an essay or just the reference list. The browser splits it (`lib/paper-check/split-essay.ts`), sends only the references in batches of 25, and compares the citations locally. The essay is never sent: keep it out of requests, URLs, logs and analytics
- **Citation Match** (`/tools/citation-match`): compares in-text citations with the reference list and shows citations with no source and sources never cited. Runs entirely in the browser; the text is never sent
- **Essay and thesis page** (`/tools/thesis-check`, `/vi/tools/thesis-check`): tabs by situation (`components/StepTabs.tsx`). Writing guide (English: essays; Vietnamese: writing a thesis in English), a `.docx` check that runs in the browser (`lib/thesis/`: fonts, sizes, spacing, margins, headings, captions, wording, citations, summary figures; extra checks when the document itself is in English), and, in Vietnamese only, questions to practise for the defence. The file is never sent; every formatting preset in `lib/thesis/rules.ts` links to its source. Keep the ids `#soat` and `#tap`: posts link to them
- **Reference Check in Google Docs** (`google-docs-addon/`): a sidebar that checks the reference list of the open document through `/api/reference-check` and compares citations with the list inside the sidebar; read-only, not on the Marketplace yet
- **Demo mode**: without Supabase credentials the site runs on sample data (2 articles, 3 forum threads)

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions, `proxy.ts`), React 19, TypeScript |
| Database & auth | Supabase (Postgres + Auth) via `@supabase/ssr` and the publishable key |
| Validation | Zod 4 |
| Rendering | `react-markdown` with raw HTML disabled |
| Bot protection | Cloudflare Turnstile |
| Hosting | Vercel, with Resend SMTP for sign-in email |

## Security model

The database is the last line of defence, so the rules live there rather than only in the UI.

| Risk | Mitigation | Where |
|---|---|---|
| Editing or deleting someone else's content | Row Level Security on every table | `supabase/schema.sql` |
| Self-promotion to admin | Column-level grants: users can only update `display_name` | `supabase/schema.sql` |
| Posting as another user | `user_id` comes from `auth.uid()`, never from the client | `supabase/schema.sql` |
| XSS | Markdown rendered without raw HTML (`skipHtml`) | `components/Markdown.tsx` |
| Articles without sources | Published posts must have at least one http(s) source (`posts_published_needs_source`) | `lib/validation.ts`, `supabase/schema.sql` |
| Oversized or junk input | Zod on the server + length checks in the database | `lib/validation.ts`, `supabase/schema.sql` |
| Spam | Rate-limit triggers: comments 1/20 s (30/day), threads 1/60 s (5/day), replies 1/20 s (50/day) | `supabase/schema.sql` |
| Bots | Turnstile widget, token verified on the server (rejects on verification errors) | `components/Turnstile.tsx`, `lib/turnstile.ts` |
| Unauthorised admin access | Server-side admin check (404 for non-admins) + RLS | `lib/admin.ts` |
| Tracking images in user posts | Images are not rendered in user-written content | `components/Markdown.tsx` |
| Leaked secrets | Only the publishable key is used in the app; secrets stay in environment settings | `lib/env.ts`, `.gitignore` |
| Open redirects | Redirects limited to internal paths | `lib/safe-redirect.ts` |
| Clickjacking | Security headers (`X-Frame-Options: DENY` and others) | `next.config.ts` |

## Project structure

```
app/                  Pages, route handlers and Server Actions (posts, forum, admin, auth, tools)
components/           UI components
lib/                  Supabase clients, data access, validation, admin check
lib/paper-check/      Paper Check: DOI parsing, Crossref/OpenAlex calls, report rules
supabase/schema.sql   Tables, RLS policies, triggers (fresh install)
supabase/migrations/  Incremental database changes (002, 003, ...)
proxy.ts              Refreshes the auth session on each request
DEPLOY.md             Deployment notes: Vercel, domain, Resend, Turnstile
```

## Running locally

Requires Node.js 20.9+.

```bash
npm install
npm run dev        # http://localhost:3000, demo mode until .env.local is set
```

Supabase setup: `supabase/schema.sql` in the SQL Editor for a fresh database (or the files in `supabase/migrations/` in order for an existing one), then `.env.example` → `.env.local` with the project URL and publishable key. Admin role is granted in SQL:

```sql
insert into public.profiles (id, display_name, role)
select id, 'Admin', 'admin' from auth.users where email = 'you@example.com'
on conflict (id) do update set role = 'admin';
```

Deployment notes are in [DEPLOY.md](DEPLOY.md).

## Roadmap

- Automation: Zapier / Make notifications for new posts and new members
- AI: post summaries and a chatbot that answers from the blog's content
- Forum: editing within 15 minutes, pagination, reply notifications

## License

Code is released under the [MIT License](LICENSE).
