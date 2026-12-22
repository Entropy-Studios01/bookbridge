# BookBridge Marketing Website

Public marketing website for **BookBridge** — *Where Every Book Finds Its Next Chapter.*

This standalone Next.js App Router website introduces BookBridge, explains how buying, selling, donating, and exchanging pre-loved books works, and connects visitors directly to the live BookBridge web application.

---

## Architecture & Routes

Built with **Next.js 16**, **React 19**, **TypeScript**, and **Tailwind CSS**:

- `/` — Main landing page (Hero, How It Works, Why BookBridge, Interactive Feature Showcase, Community & Mission, Final CTA)
- `/how-it-works` — Detailed walkthrough of Sale, Donation, Exchange, Condition Grading, and Safety
- `/about` — Platform mission, design principles, and Web + Android ecosystem overview
- `/contact` — In-app reporting paths, safety/help resources, and configurable support email status
- `/safety` — In-person exchange & pickup safety guide
- `/privacy` — Privacy Policy aligned with BookBridge application privacy controls
- `/terms` — Terms of Service & Community Guidelines
- `/sitemap.xml` & `/robots.txt` — Dynamic SEO metadata routes

---

## Local Development

```powershell
# 1. Install dependencies
npm install

# 2. Optional: configure environment variables
Copy-Item .env.example .env.local

# 3. Start local development server (runs on port 3001)
npm run dev
```

Open `http://localhost:3001`.

By default, application CTAs (`Explore Books`, `Login`, `Get Started`, `Create Account`) point to `http://localhost:3000` (the default port of the main `apps/web` application).

---

## Environment Variables

| Variable | Required | Local Default | Production Example | Purpose |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes (prod) | `http://localhost:3001` | `https://bookbridge.in` | Canonical URL, Open Graph URL, `sitemap.xml`, and `robots.txt` |
| `NEXT_PUBLIC_BOOKBRIDGE_APP_URL` | Yes (prod) | `http://localhost:3000` | `https://app.bookbridge.in` | Target URL for Login, Register, Explore Books, and List a Book CTAs |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional | Unset | `support@bookbridge.in` | Displays a verified `mailto:` support button on `/contact` when set |

---

## Verification Scripts

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
```

---

## Vercel Deployment Instructions

This repository is ready for independent deployment on Vercel:

1. Import `sudheermaurya043-sm/bookbridge-website` as a new Vercel project.
2. Keep **Root Directory** as `.` (repository root).
3. Framework Preset: **Next.js** (already specified in `vercel.json`).
   - Install Command: `npm install`
   - Build Command: `npm run build`
4. Add Production Environment Variables in Vercel Project Settings:
   - `NEXT_PUBLIC_SITE_URL=https://bookbridge.in`
   - `NEXT_PUBLIC_BOOKBRIDGE_APP_URL=https://app.bookbridge.in`
   - `NEXT_PUBLIC_CONTACT_EMAIL=` *(optional — set only when a real inbox is active)*
5. Deploy to preview/production, then attach your custom domain (e.g. `bookbridge.in` and `www.bookbridge.in`) in Vercel **Domains** and update DNS records accordingly.
6. Before public launch, review `/privacy`, `/terms`, and `/contact` to add your finalized legal entity name and verified support contact details.
