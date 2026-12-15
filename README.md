# Fifth System — UAE E-Invoicing Readiness Checker

A Next.js app for **check.fifthsystem.com**. SMEs answer 22 questions, enter their name, email and company, and get a readiness score, a deadline-risk level and their top 3 gaps. Every submission is saved as a lead in Supabase. A paid "Full Readiness Report" (Stripe, AED) is built in but switched off until `PAID_ENABLED=true`.

## What's in the project

| Path | What it does |
|---|---|
| `lib/questions.ts` | The 22 questions, answer options, weights, gap text and remediation steps. Edit wording here. |
| `lib/scoring.ts` | Turns answers into a score out of 100, area scores, a band and a deadline risk. |
| `components/Checker.tsx` | The questionnaire screens and the email capture form. |
| `app/api/submit/route.ts` | Scores the answers on the server and saves the lead. |
| `app/results/[id]/page.tsx` | Free results page: score, band, risk, top 3 gaps, booking button. |
| `app/api/checkout/route.ts` | Starts Stripe Checkout for the full report (only when paid mode is on). |
| `app/api/stripe-webhook/route.ts` | Marks a report as paid when Stripe confirms payment. |
| `app/report/[id]/page.tsx` | Full report: area scores, every gap with steps, provider questions, print to PDF. |
| `supabase/schema.sql` | The database table. Run it once in Supabase. |
| `tests/scoring.test.ts` | Checks the scoring model (`npm test`). |

## Scoring model

- 3 profile questions (revenue, VAT status, invoice volume) set context and are not scored.
- 19 scored questions across 5 areas: service provider, systems and connection, data quality, people and process, timeline. Each answer scores 0 to 1 and is multiplied by the question's weight; the total is scaled to 100.
- Bands: 80+ On track · 60–79 Needs work · 40–59 At risk · under 40 High risk.
- Deadline risk is High if no provider is appointed and there is no go-live plan before the deadline, or if the score is under 45. It is Low only with a provider appointed, a go-live before July 2027 and a score of 70+.
- A gap is any answer scoring under 0.75. Gaps are ranked by points lost; the free page shows the top 3 with a one-line reason, and the full report shows all of them with steps.

## Deploy, step by step

### 1. Accounts (free tiers are enough)
- **GitHub**: github.com
- **Vercel**: vercel.com, sign up with your GitHub account
- **Supabase**: supabase.com

### 2. Create the database
1. In Supabase, click **New project**. Name it `fifth-system-checker`, set a strong database password and save it in your password manager. Choose the region closest to your users.
2. When the project is ready, open **SQL Editor → New query**, paste the whole of `supabase/schema.sql` and click **Run**.
3. Go to **Project Settings → API** and copy two values: the **Project URL** and the **service_role** key. The service_role key is a secret: never put it in front-end code, a public repo or an email.

### 3. Put the code on GitHub
1. Unzip the project.
2. On GitHub, create a new **private** repository called `fifth-system-checker`, with no README.
3. In a terminal, inside the project folder:
   ```bash
   git init
   git add .
   git commit -m "Readiness checker v1"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/fifth-system-checker.git
   git push -u origin main
   ```
   (No terminal? Use GitHub Desktop, or drag the files into the repository page with **Add file → Upload files**. Don't upload `node_modules` or `.env.local`.)

### 4. Optional: run it on your computer first
Needs Node.js 18.18 or later (nodejs.org).
```bash
npm install
cp .env.example .env.local   # then fill in the Supabase values
npm run dev                  # open http://localhost:3000
npm test                     # checks the scoring model
```

### 5. Deploy on Vercel
1. In Vercel, click **Add New → Project** and import `fifth-system-checker` from GitHub. Vercel detects Next.js automatically.
2. Open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | your Supabase Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | your service_role key |
   | `NEXT_PUBLIC_BOOKING_URL` | your booking link (Calendly or Zoho Bookings), or `mailto:hello@fifthsystem.com?subject=Readiness%20check` |
   | `NEXT_PUBLIC_SITE_URL` | `https://check.fifthsystem.com` |
   | `PAID_ENABLED` | `false` |

3. Click **Deploy**. After a minute or two you get a `*.vercel.app` address. Do one full test there before adding the domain.

### 6. Point check.fifthsystem.com at it
1. In the Vercel project: **Settings → Domains → Add**, enter `check.fifthsystem.com`.
2. Vercel shows the DNS record it needs, normally a **CNAME** with name `check` and a value such as `cname.vercel-dns.com`. Use exactly the value Vercel shows.
3. Add that record wherever DNS for fifthsystem.com is managed: your domain registrar, or Vercel itself if the domain's nameservers already point to Vercel (in that case Vercel may add it for you).
4. Wait for Vercel to show the domain as **Valid** (usually minutes, up to a few hours). HTTPS is set up automatically.

### 7. Link it from fifthsystem.com
Add a button to the main site, for example "Check your readiness (5 minutes)", linking to `https://check.fifthsystem.com`.

### 8. Give partners a tracked link
Add `?ref=` with a short name: `https://check.fifthsystem.com/?ref=covoro`. The name is saved with each lead in the `source` column, so you can see which partner sent whom.

### 9. See your leads
Supabase → **Table Editor → assessments**. Every submission is a row with contact details, answers, score, band, risk, source and marketing consent. Use **Export → CSV** to download.

### 10. Test before you share it
- [ ] Complete the check on a phone and on a laptop.
- [ ] The results page shows a score, a band, a deadline risk and three gaps.
- [ ] A row appears in Supabase with the right details.
- [ ] The booking button opens your booking page or email.
- [ ] Results links can't be guessed: each one uses a random ID.

## Turning on the paid report (later)
1. Create a Stripe account for **Studio Omale Ltd** and stay in **Test mode**.
2. **Developers → API keys**: copy the **Secret key** (`sk_test_…`).
3. **Developers → Webhooks → Add endpoint**: URL `https://check.fifthsystem.com/api/stripe-webhook`, event `checkout.session.completed`. Copy the **Signing secret** (`whsec_…`).
4. In Vercel add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `REPORT_PRICE_AED=249`, and set `PAID_ENABLED=true`. Redeploy (**Deployments → … → Redeploy**).
5. Test with card `4242 4242 4242 4242`, any future expiry and any CVC. After payment you return to the results page, which shows **Open your full report** within a few seconds.
6. When it works, repeat steps 2–4 with your **live** keys and a live webhook.

## Before launch
- Check every statement in `lib/questions.ts` against current Ministry of Finance and FTA guidance.
- Add a privacy notice page and link to it from the consent checkbox.
- Ask your accountant how VAT applies to Studio Omale Ltd selling reports to UAE businesses (only needed once paid mode is on).
