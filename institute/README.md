# Blueback Institute registrar

The public page is live in the Blueback lineup at `/institute`
(`axiom0-casino/floor/institute.html`). This folder holds the registrar that
will power online enrollment and the student portal. It is not deployed yet.

## What it does

- **Catalog**: 25 courses across six tracks (Learning Core, CDL, Captain, Pilot, Broker, Youth). Free courses can never be charged.
- **Admissions**: applications, guardian consent for anyone under 18, age rules per course, registrar admits and issues a student number and a one-time access code (only its hash is stored).
- **Learning records**: best score per unit, mastery at 80%, a coach flag after two misses, completion only when every unit is mastered.
- **Certificates**: a code anyone can check at `/verify/<code>`, plus a SHA-256 root that can be committed to AfroLedger's EvidenceRegistry; the registrar records the transaction with `POST /api/registrar/anchor`.
- **Transcripts** for each student.
- **Financing**: interest-free, fee-free plans of up to 4 payments; grants, employer sponsors and AfroKoin-funded scholarships credited in dollars; payments and refunds; a loan interest list.

## Rules built in

- Paid enrollment stays closed until `STATE_CERTIFICATE_ID` is set. Missouri requires a certificate of approval before a school sells courses (RSMo 173.602), and unaccredited certified schools can't use "college" or "university" in their names.
- No student loans unless `LOANS_ENABLED=true` and a `LENDER_LICENSE_ID` is configured, after a licensed lender and legal review.
- Payment plans are capped at 4 payments with no interest or fees.
- Only hashes go on chain; student records stay in D1.
- Payments are recorded after the processor confirms them. HRM bank connects here once its repo is reachable.

## Run

```sh
npm test            # 7 tests over a local SQLite stand-in for D1
npx wrangler dev    # after creating the D1 database (see wrangler.toml)
```
