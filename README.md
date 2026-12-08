# ORCAWEB DIGITAL — Website

Redesign of [orcawebdigital.com](https://orcawebdigital.com/): *Dominate the Digital Ocean*.

Built with Next.js 16 (App Router, Turbopack, Cache Components), React 19, TypeScript, Tailwind CSS v4, GSAP (ScrollTrigger + SplitText), Lenis smooth scrolling, and three.js / React Three Fiber for the particle scenes.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # production build (all pages are prerendered)
npm start            # serve the production build
npx eslint src       # lint
npx tsc --noEmit     # type-check
```

## Configuration

Copy `.env.example` to `.env.local` and fill in your own values. Never commit `.env.local`. On a host such as Vercel, add the same variables in the project's Environment Variables settings.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical domain for meta tags, sitemap and structured data. Defaults to `https://orcawebdigital.com`. |
| `RESEND_API_KEY` | API key from [resend.com](https://resend.com) for emailing contact-form enquiries. |
| `CONTACT_TO_EMAIL` | Fallback inbox(es) for enquiries. The inboxes are normally chosen in `/admin/` → Settings. |
| `CONTACT_FROM_EMAIL` | Sender on a domain verified in Resend, e.g. `ORCAWEB Website <web@orcawebdigital.com>`. |
| `CONTACT_WEBHOOK_URL` | Optional. Every enquiry is also POSTed here as JSON (CRM, Google Sheets, Zapier, Make…). |
| `GOOGLE_SITE_VERIFICATION` | Optional. The code from Google Search Console's "HTML tag" verification method. |
| `BING_SITE_VERIFICATION` | Optional. The code from Bing Webmaster Tools' "HTML Meta Tag" verification method. |
| `ADMIN_PASSWORD` | Password for the admin panel at `/admin/` (10+ characters). |
| `ADMIN_SESSION_SECRET` | Random 32+ character string that signs the admin login cookie. |
| `ORCA_DATA_DIR` | Optional. Folder for the client list and uploaded logos (default `./data`). |

The contact form (`/contact-us/`, `/lets-discuss/`) posts to `src/app/api/contact/route.ts`. It validates input, rate-limits by IP, and silently drops bots via a honeypot field.

What happens depending on configuration:

- **Always:** the enquiry is saved and shown in `/admin/` → Enquiries.
- **Email configured** (`RESEND_API_KEY` + `CONTACT_FROM_EMAIL`): it is also emailed to the inboxes chosen in `/admin/` → Settings. The Enquiries tab shows whether each email was sent.
- **Webhook configured:** it is also POSTed to `CONTACT_WEBHOOK_URL`.
- The visitor sees an error (with your email and phone instead) only if the enquiry could not be saved or sent anywhere.

## Admin panel

Open **`/admin/`** (for example `https://orcawebdigital.com/admin/`) to see how the website is doing and to control it. Saved changes go live immediately. Tabs:

- **Dashboard**: visitors today, in the last 7 and 30 days, a 30-day chart, the most viewed pages, where visitors come from, their devices, client-logo clicks and the latest enquiries. Visits are counted privately on your own server: no cookies, no Google Analytics, nothing personal stored. A visitor is counted once per day.
- **Enquiries**: every message sent from the Contact Us and Let’s Discuss forms, with call, WhatsApp and email shortcuts. Mark enquiries as read or new, delete them, or download them all as a CSV for Excel or Google Sheets.
- **Clients**: the client logos. Add a client (name, logo, and a link to a page on this site or an external page), then edit, replace the logo, hide or show, reorder, or delete. On the website only the logo is shown; clicking it opens the link.
  - Until you change the list, **8 sample clients** (fictional brands, marked "Sample") are shown. Use **Remove all samples** to clear them.
- **Contact & Social**: email addresses, phone numbers, WhatsApp number (leave empty to hide the WhatsApp button), footer text and social links, used across the whole site.
- **Home Page Text**: every heading and paragraph on the home page.
- **Home Sections**: switch each home page section on or off (including Our Clients); section numbers adjust automatically.
- **Settings**: switch the separate **Our Clients page** (`/our-clients/`, with its menu link) on or off, and choose which inboxes receive form enquiries (default `orcawebdigital@gmail.com`).

Each settings tab has **Reset to original**, which restores the original website text. The originals live in `src/content/site.ts`; admin edits are saved as overrides in `data/settings.json`.

**One-time setup** (you do this yourself; never share these values or commit them):

1. In `.env.local` (or your host's environment variables) set `ADMIN_PASSWORD` to a long password only you know.
2. Set `ADMIN_SESSION_SECRET` to a random string. Generate one with:
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
3. Restart the site (`npm run build` then `npm start`, or redeploy).

Changing either value signs everyone out. Sessions last 8 hours. After 5 wrong passwords an IP address is locked out for 15 minutes.

**Where the data is stored:** `data/clients.json`, `data/settings.json`, `data/enquiries.json`, `data/analytics.json` and `data/logos/` on the server (not in git). This needs a host with a writable, persistent disk: a VPS, a cloud VM, Hostinger/cPanel Node.js hosting, Railway or Render with a volume, and so on. Back up the `data` folder with the site. If the site is redeployed into a fresh folder, set `ORCA_DATA_DIR` to a folder outside the project so the logos survive. Serverless hosts such as Vercel or Netlify have no lasting disk, so uploads would vanish. If you deploy there, the storage in `src/lib/data-dir.ts` and `src/lib/clients-store.ts` has to be switched to a storage service (such as Vercel Blob, S3 or Cloudinary) first.

If you run more than one server instance, also set `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (any stable random base64 key) so the admin forms work on every instance.

## Getting found on Google

The site ships with per-page titles, descriptions and canonical URLs, `sitemap.xml`, `robots.txt`, structured data (organization with its 15 services, website, breadcrumbs, service and blog-post schemas) and 301 redirects from the old WordPress URLs. To get it indexed:

1. In [Google Search Console](https://search.google.com/search-console) add the property `https://orcawebdigital.com`, choose the **HTML tag** method, put the code in `GOOGLE_SITE_VERIFICATION`, redeploy, then click Verify.
2. Under **Sitemaps**, submit `https://orcawebdigital.com/sitemap.xml`.
3. Repeat in [Bing Webmaster Tools](https://www.bing.com/webmasters) with `BING_SITE_VERIFICATION` (or import from Search Console).
4. Create or claim a **Google Business Profile** for the Indore office with the same name, phone and website; for local searches ("digital marketing agency in Indore") this matters as much as the site itself.

## Security

Every response carries a Content-Security-Policy (same-origin only), HSTS, `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a locked-down Permissions-Policy (`next.config.ts`). The contact API accepts only same-site JSON posts under 16 KB, validates and strips every field, rate-limits by IP, times out outbound calls after 10 s and never exposes configuration. The admin panel checks the signed session on every action (not only on the page), compares passwords in constant time, rate-limits logins, accepts only real image files up to 1.5 MB (SVGs with scripts or links are refused, and every logo is served with a sandboxing CSP), is excluded from search engines, and only allows `http(s)` work links. If you add a third-party script (analytics, chat widget, map embed), add its domain to the CSP in `next.config.ts` or the browser will block it.

## Where things live

| Path | What |
| --- | --- |
| `src/content/site.ts` | Contact details, navigation, home/about copy, process, values, certifications |
| `src/content/services.ts` | The 15 services, their categories (colours + 3D shape) and the services page copy |
| `src/content/blog.ts` | Blog helpers (dates, reading time, URLs) |
| `src/content/generated/*.json` | Service, blog-post and privacy-policy bodies extracted from the live site |
| `src/components/three/` | Particle system: shape generators, shader, lazy canvas, per-section scenes |
| `src/components/layout/AnimationController.tsx` | Scroll animations driven by `data-split` / `data-reveal` / `data-stagger` / `data-parallax` attributes |
| `src/lib/seo.tsx` | Metadata helper and JSON-LD (Organization, Breadcrumb, Service, BlogPosting) |
| `next.config.ts` | Redirects for old WordPress URLs (`/category/blog/`, `/author/…`, `/feed/`, `/about-us/`, `/contact/`) |

URLs match the live site (trailing slashes, blog posts at the root such as `/how-branding-impacts-business-growth/`, services under `/services/<slug>/`), so existing links and search rankings carry over.

### Regenerating content from the crawl

`content-source/site-content.md` is the verbatim crawl of the live site. After editing it, rebuild the JSON with:

```bash
python -I content-source/extract.py
```

To add a blog post or service by hand, edit the JSON in `src/content/generated/` directly (and, for a service, add its entry in `src/content/services.ts`).

## Performance and accessibility

- 3D canvases mount only when scrolled near, pause off-screen, and use fewer particles on phones and low-memory devices.
- `prefers-reduced-motion` turns off smooth scrolling, split-text and scroll animations; scenes render a still frame.
- The custom cursor appears only with a mouse. Touch devices keep native scrolling.
- Content is server-rendered and readable without JavaScript (a 3-second failsafe reveals anything an animation was waiting on).
