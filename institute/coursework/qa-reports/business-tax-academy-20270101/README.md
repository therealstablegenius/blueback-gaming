# QA handoff — Blueback University Business & Tax Academy

Date: 2027-01-01 16:04 CST  
Reviewer lane: Career readiness  
Candidate reviewed: PR #752, `reserve/university-business-tax-20270101`, head `8c35435aa45e3ccc419d74e94845a6ba2defcef8`  
QA branch base: `main` at `c30a470454d7ce2f0fb72bb35321fe2757ae5e0c`

## Scope

This is an independent, reserve-only academic QA handoff for PR #752. The candidate adds three nine-week beta self-study courses:

- NPO-101 — 501(c)(3) Nonprofit Leadership & Management
- TAX-101 — Personal & Small-Business Tax Fundamentals
- TAX-201 — Professional Tax Preparer Training & Practice Lab

The candidate describes 27 instructional scripts/assignments, 15 formative questions, an 80% practice threshold, transcripts, source links and fictional data. The simulator/course UI remains a lesson-and-action workflow; no map geometry, map runtime, saves, or production boundaries are changed by this QA branch.

## Independent findings

- The structure is academically promising: measurable applied projects, nine lessons per course, separate practice checks, remediation text, and explicit limits against treating completion as IRS certification or tax/legal advice.
- The source model is directionally appropriate. IRS primary materials cover PTIN requirements, the distinction between PTIN and EFIN, authorized e-file providers, tax-exempt organization status/filings, and written information security plans. PTIN requirements apply to compensated preparation of covered federal returns; EFINs relate to approved e-file providers; a WISP is required for tax professionals. See the official sources listed below.
- The candidate itself correctly records unresolved faculty tax/legal review and browser/complete release gates. Those are release blockers, not defects to bypass.
- Tax rules, thresholds, eligibility tests and state requirements are time-sensitive. A reviewer must re-check all examples and links against the tax year displayed to learners before any official enrollment or graded credit.

## Gate result

**Held in draft; no merge, publication or deployment.**

Passed in this handoff: bounded scope, course-ID uniqueness within the candidate, source attribution present, fictional-data/privacy boundary present, separate assessment boundary present, and no map-affecting paths in the candidate diff.

Held for a distinct validation run: qualified tax/nonprofit faculty review, current-tax-year content review, full browser/mobile keyboard and screen-reader checks, link and external-resource verification, and the repository's complete school release gates. The candidate's reported local tests (3/3 Node tests and JavaScript syntax check) are recorded as candidate evidence, not independently rerun from this latest main-based QA branch.

## Official source anchors checked

- IRS PTIN requirements: https://www.irs.gov/tax-professionals/ptin-requirements-for-tax-return-preparers
- IRS PTIN FAQ (PTIN vs EFIN and who needs a PTIN): https://www.irs.gov/tax-professionals/frequently-asked-questions-do-i-need-a-ptin
- IRS authorized e-file provider locator: https://www.irs.gov/e-file-providers/authorized-irs-e-file-provider-locator-service-for-tax-professionals
- IRS tax-exempt organization search and filing/revocation information: https://www.irs.gov/charities-non-profits/search-for-tax-exempt-organizations
- IRS written information security plan guidance: https://www.irs.gov/newsroom/tax-pros-protect-client-data-with-a-written-information-security-plan

These sources are educational references only; they do not make Blueback University accredited, an IRS provider, a tax-preparer credentialing body, or a substitute for qualified professional review.

## Next action

Keep PR #752 and this QA handoff in reserve. Request tax/nonprofit subject-matter review and a separate browser/accessibility run before considering any school-only publication. Do not merge to main or deploy while the standing release freeze remains active.
