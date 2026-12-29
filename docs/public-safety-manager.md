# Blueback public-safety call manager

This catalog links to official agency resources, historical city datasets and external radio listening pages. It does not ingest or relay scanner traffic, contact emergency services, store real incidents, track responders or patients, or present real dispatch or response times. In-game calls, crews, vehicles, court referrals, coverage estimates and fictional call-wave replay are SIM only.

## Current source catalog — reviewed 2026-12-26 (Central time)

| Source | Scope | Publisher-reported update / cadence | Access and limitations |
| --- | --- | --- | --- |
| [KCPD official services](https://www.kcpolice.org/) | Police agency | No data vintage applicable | External resource only; not a telemetry feed |
| [KCFD official services](https://www.kcmo.gov/city-hall/departments/fire) | Fire agency | No data vintage applicable | External resource only; not a telemetry feed |
| [KCMO EMS Medical Director](https://www.kcmo.gov/city-hall/departments/city-manager-s-office/emergency-medical-services-ems) | EMS oversight and public information | No data vintage applicable | City public information link; direct page retrieval not independently verified; not an EMS call dataset |
| [KCFD Fire Stations](https://data.kcmo.org/Public-Safety/Fire-Stations/h3f8-cpr4) | Static GIS facilities | 2026-11-02 / as needed | HISTORICAL on authorized import; here link only, no records imported |
| [KCPD 911 Calls For Service](https://data.kcmo.org/dataset/911-Calls-For-Service/4cef-rqti) | Monthly KCPD-dispatched calls | 2026-12-07 / monthly | HISTORICAL on authorized import; here link only, no records imported; **never EMS demand** |
| Existing regional police and shared KCFD fire/EMS radio links | External listening | Not verified | Link only; no audio, feeds, metadata or archives requested programmatically; police coverage unverified; fire/EMS share a stream |
| Authorized police/fire/EMS aggregates | Aggregate-only approved telemetry | Not supplied | No approved feed, no AUTHORIZED_LIVE records |

The city dataset dates are **publisher-reported Data Last Updated strings** from indexed official Open Data KC catalog pages, rechecked December 26, 2026. The search index may lag the publisher. They are not the latest record date or a retrieved snapshot; underlying dataset rows and counts were not requested. Catalog fields explicitly distinguish `reviewedAt`, `sourceVintage`, `sourceVintageKind: PUBLISHER_DATA_LAST_UPDATED`, `metadataEvidence: INDEXED_PUBLIC_CATALOG`, `updateFrequency`, source category and permission. Other sources may have null vintage. No claims about present responder availability, geographic coverage, patient data or real incidents are made.

## Terms and safe source handling

Review [Open Data KC general terms](https://data.kcmo.org/terms) and the [program description](https://data.kcmo.org/stories/s/r6fc-iv6d). The general terms were reviewed earlier on December 26; public data use is subject to the specified application disclaimer, department-specific conditions and indemnity provisions. Department-specific reuse rights and authoritative snapshot dates are not verified. Do not import any records before human review of those terms, the source's scope/vintage and privacy controls. No license is implied by linking.

[Broadcastify terms](https://status.broadcastify.com/terms/) require separate commercial licensing for programmatic audio, metadata or archive access and commercial reuse. Do not scrape or poll feed pages, embed or proxy audio, record, transcribe or geocode radio chatter, or infer responder positions. Existing provider listening links open externally and are not verified for availability. No programmatic Broadcastify access occurred in this review. No licenses, credential changes or purchases.

Maintain SIM / HISTORICAL / AUTHORIZED_LIVE tags on any replay or authorized observation, with source ID, version/vintage, licensing, reviewed scope, coarse aggregate disclosure controls and an explicit authorization gate. Static facility GIS is not EMS demand; police calls are not EMS calls. See [EMS context](ems-context.md) for scenario coverage estimates and historical aggregate replay. Keep estimates clearly separate from measured response data. No live individual incident or patient locations; no automated dispatch.

## EMS source gap

Planning references only, not Kansas City incident feeds:
- [KCMO EMS Protocols — EMS CAD Data Policy, p. 48](https://www.kcmo.gov/home/showpublisheddocument/11312/639107421031370000#page=48): official governance reference; the policy describes secured CAD records and monthly response-time report review by the EMS Medical Director. This identifies the appropriate agency-controlled route for any approved, delayed citywide aggregate. It does not establish a public endpoint, commercial reuse permission, or access to CAD; do not request or retrieve raw CAD records.
- [2023–24 KCMO Resident Survey findings, Fire and EMS](https://www.kcmo.gov/home/showpublisheddocument/15062/638820335192630000#page=130): historical resident perception and service-priority context only. The survey is not measured dispatch volume, unit availability, actual response-time telemetry, or a source for simulation demand calibration. Link only; no survey data imported or reuse license verified.
- [NEMSIS public dashboards](https://nemsis.org/view-reports/public-reports/version-3-public-dashboards/): nationwide reference. No reuse authorization or local snapshot verified; do not infer local volumes/coverage from national trends.
- [NEMSIS research dataset](https://nemsis.org/using-ems-data/request-research-data/) and [research dataset terms](https://nemsis.org/datasets/): published research dataset and previously reviewed licensing restrict specified licensed uses to nonprofit purposes. Do not request or ingest for Blueback without separate written authorization/current terms review; not local telemetry.
- [Missouri EMS data program](https://nemsis.org/state-data-managers/state-map-v3/missouri/) and [DHSS public-records information](https://health.mo.gov/citizens/sunshine-records-requests): external program and request-process information only. No request sent or data supplied.

Local historical EMS calibration needs agency-approved EMS-only aggregate counts with a reviewed commercial-use permission, reporting period, source vintage, geography, and suppression of small cells, without patient or responder identifiers. A citywide monthly total could calibrate volume without creating map pins. Until verified, keep EMS replay and coverage SIM. PR #240 separately proposes fail-closed review evidence for historical aggregate replay; that draft is not enabled or merged.

## Release and regression status

PR #210 merged at bef91857218c1c837e79558fc0734674fbad8d0d. The later #225 municipal integration is live; the normal publishing runs 51980581175 and 51980581176 succeeded. On December 26 a public browser check queued, assigned, completed and cleared all three fictional services, and observed the fictional municipal referral control. Court/jail behavior was locally unit tested; no persistent fictional case was created in the production browser. Physical mobile-device and real audio testing are not claimed.

This candidate reconciles only the source metadata, catalog assertions and test-only workflow from conflicted draft #217 onto the current main. It leaves municipal referrals, personnel, existing games and call-state logic unchanged. Prior #217 checks do not authorize release of this changed head. Run the public-safety fixture tests, GIS replay tests, full game/release tests, graphics and visual regression. Under Howard's December 26 release freeze, keep this entire candidate in reserve. Do not merge to main, deploy, or use earlier release approvals even if tests pass.


### December 26, 2026 — reserve revalidation basis

At that time, the reserve candidate used the confirmed successful production source, `33fbaa3a7aae8c4e08dad7bd567b939c7b01eb9d` ([Worker run 52021059888](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52021059888)), as the isolated catalog validation base. The newer `933ebdfae554bdfdb3c16215f8d565af8a7132b2` main fails its module build at a duplicate aerospace declaration; it is not a validated release base. All four catalog candidate paths were compared against both bases; there were no overlapping source edits. The current candidate is a reserve-only source review, not an attempt to release a superseded build. Public source vintage from indexed Open Data KC catalog metadata was rechecked and unchanged. Neither new planning reference changes any source's authorization or live status.

### December 27, 2026 — historical fire and medical volume context

Two additional official publications were reviewed by their document text and
cataloged as `HISTORICAL_CONTEXT` (source tag `HISTORICAL`), with distinct
vintage semantics, `LINK_ONLY`, fixed publication, no data reuse permission
verified, and `replayEligible: false`:

- [KCFD 2021 annual report, printed p. 19](https://cdn.mediavalet.com/usil/kansascity/7OYrQRKKX0O2ixH5qbgcRQ/hLSbvusYoEWelzs-0u7gMA/Original/KCFD%20annual%20report%202021.pdf#page=18).
  Published annual statistics distinguish fire incidents from a combined
  Rescue & EMS category. Vintage is the report year (2021), not the PDF
  host's indexing date or the latest incident date. The combined measure
  cannot be substituted for EMS-only demand or current response coverage.
- [City Council Resolution 220405 (adopted May 12, 2022)](https://clerk.kcmo.gov/LegislationDetail.aspx?GUID=04FB9C96-5A4D-425D-9072-83D13B058453&ID=5650100&Options=&Search=).
  This historical statement describes approximate annual medical-call volume
  without defining an observation year or providing a measured time series.
  The adoption date is publication context, not an incident reporting date.

The 2026 Missouri [HB 1733 fiscal note, February 24, 2026, p. 4](https://documents.house.mo.gov/billtracking/bills261/fiscal/fispdf/4539H.01I.ORG.pdf#page=4)
also references KCFD statistics covering 2017–2021. A more recent document
date does not make the historical figures current. No quantities from these
documents are ingested, converted into hourly/cell demand, extrapolated to the
50,000 fictional population, or treated as live telemetry. They are external
reference links only; do not redistribute data or repurpose the documents
without separate permission and scope review. The still-missing input is
authorized, delayed, EMS-only aggregate demand with a defined period.

### December 27 — explicit catalog permission labels

All catalog entries now carry `access: LINK_ONLY`, `liveFeedAuthorized: false`
and `replayEligible: false`. These describe **this application's access**,
not whether a provider offers a service commercially. External listening rows
have `availability: UNVERIFIED`; no feed availability or metadata requests
are made. The panel renders separate access labels for external radio,
official agency links, historical static facility GIS, police-dispatched
historical records, and historical document context. Publisher dates remain
metadata rather than current incident dates. The links continue to open
externally; no stream, network ingest, raw records or credential setup is
added. A future separately reviewed aggregate dataset belongs in the GIS
provenance review workflow and is not enabled by any catalog flag.


### December 27 — budget KPI and EMS oversight context

The official [KCFD Technical Services Bureau FY 2023–24 budget page](https://stories.opengov.com/kansascitymo/published/d8ySkOYI4)
contains an indexed performance table for billable ambulance transports.
Its columns distinguish FY 2022 actuals, FY 2023 adopted figures and FY 2024
submitted figures. These are different categories, not three observed annual
call counts. The table's publisher update date is March 8, 2023; the FY 2022
actuals period is the historical reference vintage, not that update date.
The page's text retrieval omits the embedded table, so the KPI evidence is
explicitly marked `INDEXED_PUBLIC_KPI`. This is a link-only HISTORICAL context
entry, not a complete count of EMS-dispatched calls, actual coverage, capacity,
or an authorized replay input. No values are imported or converted to wave
counts; commercial reuse permission has not been verified.

The City's [Ordinance 260017](https://clerk.kcmo.gov/LegislationDetail.aspx?FullText=1&GUID=79628687-1636-439A-8532-0B9378CA5BAD&ID=7796456&Options=&Search=),
passed as substituted January 15, 2026, documents an authorization for renewal
of EMS medical-direction and education oversight. It supplements the official
medical-director governance reference, but does not grant Blueback access to
records, telemetry, audio or commercial use. No outreach or requests sent.

The missing input remains an agency-approved historical EMS-only aggregate
with a defined observation period, scope, suppression rules, and explicit
commercial-use permission; a billing KPI or budget projection cannot substitute.


### December 27 — Missouri EMS facility-source qualification (hold)

The official Missouri DHSS [Ambulance Services directory metadata](https://gis.mo.gov/arcgis/rest/services/DHSS/Ambulance_Services/FeatureServer)
identifies the Time Critical Diagnosis unit as its maintainer and describes
station/service-related geographic attributes. Reviewed public directory
description only on December 27, 2026; feature rows, coordinates, capacity
values, queries and edit operations were not accessed. The directory
acknowledges DHSS ownership, but does not establish observation vintage,
update cadence, facility-vs-mobile-position semantics or commercial reuse
permission. Treat its provenance as UNKNOWN / NOT QUALIFIED, with no
HISTORICAL or AUTHORIZED_LIVE ingestion tag, no map markers, and no coverage
or call-wave eligibility. A query interface is not a license or a live feed.

Before a statewide or Kansas City facility candidate can enter the GIS
ledger, obtain publisher confirmation that positions describe fixed public
facilities rather than responder/incident locations; verify record dates,
coordinate accuracy, reuse and redistribution scope, and whether capacity
fields are inventory rather than on-duty or available vehicles. Approve only
read-only static data and keep it separate from EMS-only delayed aggregate
demand. Do not convert ambulance counts to estimated real response capacity.
The [Missouri DHSS EMS office](https://health.mo.gov/providers/emergency-medical-services)
is an official program reference; its operational reporting systems are not
authorized data sources for this app. No accounts, outreach, requests for
records, purchases or credentials were created.

The indexed Open Data KC catalog still reports Fire Stations last updated
November 2, 2026 (as needed) and KCPD Calls For Service December 7, 2026
(monthly police-dispatched records only). No new source vintage or authorized
actual feed found. Existing source labels and SIM scenarios stay unchanged.

### December 28 — catalog reconciliation on restored aerospace base

The current validation base is main commit `be5f80b91e79af0c9e1211b68d0cf542b79bff58`.
Its normal [Worker publishing run 52294877704](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52294877704) succeeded after the full aerospace core and ISA export were restored on main; [Azure run 52294877534](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52294877534) failed tests and skipped deployment. This source catalog candidate does not modify the aerospace kernel or publish anything.

Preserve the complete reviewed catalog, documentation and source/fixture tests from draft #254 head `366415641c82df8af0d1274f9d82103e572c519a`. Its three existing changed paths were byte-identical between its merge base and this main; its new test-only workflow was absent from both. No overlapping source edits or unrelated draft additions carried forward. The new draft is the current-base validation successor to #254, not an additional independent release. Do not merge both, force-push, or rerun superseded builds.

The newly documented police observation-window metadata describes the publisher's stated start month (June 2024), not actual verified latest record dates, completeness, or response coverage. Metadata rechecked December 28 from indexed official catalog pages: KCPD December 7 (monthly), KCFD static facilities November 2 (as needed). Both remain HISTORICAL link-only; scope is explicitly police dispatch or static fire facilities. Two distinct external radio references serve three service labels; feed availability, authorization, coverage and numeric estimates remain unverified. Do not access Broadcastify programmatically.

Missouri's [EMS program](https://health.mo.gov/providers/emergency-medical-services), [general surveillance-data request guidance](https://health.mo.gov/guidelines-requests/data-release-policies-procedures-guidelines/surveillance-data-release-policies-procedures-guidelines), and [aggregate-data and cell-suppression definitions](https://health.mo.gov/guidelines-requests/data-release-policies-procedures-guidelines/data-definitions) are separately labeled information links, not KC EMS demand or licensed inputs. No actual dataset rows, live/patient locations, responder tracking, or external applications. Actual coverage remains unknown; no estimates invented.

Locally verified exact current-main blobs: the baseline 12/12 public safety/municipal fixture tests passed. All 17/17 catalog/municipal tests passed with the candidate against current-main dependencies; current-main GIS context migration and replay fixtures passed, plus JavaScript syntax and git whitespace checks. Full existing-game, municipal, graphics and visual CI on the new head must still be checked. Checked all current workflow triggers: the reserve branch is not a publishing target; new public-safety workflow runs tests only on PRs. Release freeze remains in force.

### Assembled KC 3D browser gate (December 28, reserve)

The production monitor did not explicitly exercise the Public safety calls panel and reported failed browser checks. This separate test-only job opens the assembled map on loopback, using the existing KC map fixtures, with external network requests and WebSockets blocked. It verifies actual panel controls, source labels and dates, the separate radio listening links (never opened), no embedded player, three opt-in SIM calls, queue advancement, fictional referral visibility and clearing. No source record, live location, actual radio, production endpoint or credentials are used. This supplements, not replaces, graphics, source and full-game gates. Local execution was unavailable; CI is required before claiming a pass. No application/game implementation is changed by this test addition.


### Current-map reserve integration checkpoint — 2026-12-28

- Base snapshot `ac2fed8d8470034103553cfbd600a474370cacad`: the KC 3D map HTML, JavaScript, CSS and build manifest changed since the previous validation. The public-safety control and manager hooks remain in the base. The five public-safety paths are disjoint from all 68 changes since the previous reserve base; no existing workflow changed.
- Preserve all unrelated game and map files from this base. Prior draft #385 head `6168580ff8b0316d81884e7098aaed229506a49e` passed 17 source tests, GIS fixture tests and the assembled Chromium fixture (run 52335234170), and Graphics/visual regression (52335234212). Full release tests were 641 pass, 7 fail, 3 skipped. These results apply to the older base, not this integration candidate.
- New integration run required before any release. No production write or feed access is authorized. Local execution environment was unavailable; use isolated PR-only CI. Official KCMO EMS CAD policy describes internal reporting but is not a public feed grant: https://www.kcmo.gov/home/showpublisheddocument/11312/639107421031370000#page=48 (policy vintage and public dataset coverage unverified).


### December 28 — historical KCPD call-center context (link only)

The [KCPD 2023 annual report, printed p. 33](https://kcpolice.org/media/5846/2023-annual-report.pdf#page=35) distinguishes police calls for service from call-center ambulance and fire intake categories, among other classifications. The report describes service for Kansas City and Claycomo at the primary answering point. **Call intake is not a measure of unique patients or verified KCFD-dispatched EMS or fire incidents.** The report year is 2023; it is not an observation timestamp or the vintage of the separate monthly Open Data KC police-dispatched dataset. Catalog as POLICE / HISTORICAL_CONTEXT, sourceTag HISTORICAL, scope KCPD_CALL_CENTER_ANNUAL_CONTEXT, publisher document, report year 2023, reviewed 2026-12-28, LINK_ONLY, not authorized for live feed or replay. Coverage and reuse permission remain unverified. No numerical report values, record rows or incident locations used or imported. No calibration of simulated waves from this publication.

Direct document text reviewed; official indexed city catalog metadata rechecked December 28 with publisher update strings unchanged (KCFD station inventory November 2, monthly KCPD officer-dispatched records December 7). No actual EMS-only approved aggregate or licensed scanner feed obtained.

The 16:15 CT reserve head c16b02a9096916cbea291ccb9fd0e042ab710f4b passed 17/17 source/SIM checks and both Python GIS fixtures (run 52397652558). The assembly and Graphics gate (52397652460) failed before browser/visual tests because the independent main aerospace-core.js was a placeholder; municipal run 52397652491: 588/600 passed, 9 failed, 3 skipped. Main successor aa9c7e71be082f25d4fd9b4d5ada5dd909249f4c changes aerospace-core.js only; its own normal Worker (52397743102) failed two Truth Ave paramotor step tests after the build; Azure (52397743136) failed 21 tests. Preserve that revised main baseline for the reserve comparison; do not modify aerospace or force/bypass gates. Fresh exact-head local execution unavailable; CI required. No live site publication or live feed access.

Targeted JS isolate against exact extracted catalog and exact three catalog regression blocks: pre-change historical-context assertion failed (three vs. four entries), post-change all three passed, 15 link-only rows. This is not the complete Node/assembled-browser suite; fresh CI must run.


### December 28 18:15 CT — assembled browser startup diagnostics (reserve)

Exact former head b2d9fa6e2e1fd3316d5f1172becf7351437dab46: source/SIM tests 17/17, GIS migration and replay passed, build and Genine passed; assembled loopback Chromium timed out waiting for window.KC3D.callManager before testing the panel. Full suite 626/651 passed, 22 failed, 3 skipped; municipal 627/651 passed, 21 failed, 3 skipped; graphics and visual passed ([public safety run 52407080900](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52407080900)). This is not evidence of a functioning public call manager at that head.

New main snapshot 8d458c7e3d1f57eb7161152016daa184ecbc1c3d changes only kc-grid.js, kc-live.js and a performance patch file (not a change to the KC public safety manager or workflows). Normal Worker run 52414548717 failed two Truth Ave paramotor tests with missing aerospace c.step; Azure 52414548690 failed 21 tests and skipped deploy. Reserve candidate preserves these independent main changes and does not edit the aerospace core. Prior constructor/move isolate establishes the engine defect but not the bootstrap timeout's root cause.

On startup failure only, the loopback smoke now emits bounded startup evidence (document-ready signal, page errors, console errors, failed same-origin document/script requests, count of blocked radio attempts). URLs in diagnostic messages have queries removed and external URL details redacted; no request/response bodies, session storage or real data, no additional external access. Existing 120-second readiness check and failure remain unchanged. Targeted exact-helper JS isolate with event and URL fixtures passed redaction, loopback filtering, cap and message truncation assertions; full browser CI required. Source/catalog and SIM logic unchanged, official indexed catalog dates rechecked (KCPD Dec 7, KCFD Nov 2); no approved local EMS aggregate/license supplied. No Broadcastify requests. Production check read-only; site route inaccessible from current observer. No changes to main, no publishing or rerun of a superseded commit.


### December 28 — federal NERIS Public source qualification (link only)

The [USFA NERIS Public overview](https://www.usfa.fema.gov/neris/public/) describes nationwide department-reported Incident Basics with a **publisher-declared 60-day lag**, not an operational feed. The official overview and [dataset-specific terms](https://public.neris.fsri.org/terms.html) (effective August 2026) were reviewed December 28. These terms defer to the [full governing terms](https://neris.fsri.org/terms-of-use), which could not be accessed for review; they also state that reporting departments own their data and automated access restrictions remain applicable. No dataset/API endpoint, incident rows, timestamps, locations, counts or third-party derived figures were accessed for this upgrade. No reuse permission inferred from the public link.

Add only the USFA informational URL as FIRE / OFFICIAL_RESOURCE, scope USFA_NERIS_PUBLIC_OVERVIEW; it describes fire and EMS reporting without claiming an EMS-only set. LINK_ONLY, NOT_QUALIFIED, no source tag/vintage/latest record date, coverage UNVERIFIED/null, replay and live feeds disabled. The declared lag is metadata, not the latest KCFD record date. Local reporting department identity, completeness, observation period, and commercial/automated use permissions remain unverified. Before any integration, confirm governing terms, local agency scope and permission for already-aggregated, sufficiently delayed and suppressed historical counts; do not expose incident/patient or responder positions. No data, credentials, license or production changes. Existing police and station datasets and radio labels stay separate. See prior source qualification in PR #409.


### December 29 — MARC regional call-taking information (link only)

The [Mid-America Regional Council 911 Statistics and Maintenance page](https://www.marc.org/safety-security/public-safety-communications/911-statistics-and-maintenance) describes regional public safety answering point call-volume, answer/ring-time and queue-time reports. These concern incoming emergency and non-emergency calls and call-taking performance; **not** police/fire/EMS dispatched incidents, unique medical patients, EMS-only demand, field response time, unit availability or service coverage. The public overview was reviewed December 29, 2026; no linked dashboards, report data, endpoints, records, counts, times or credentials were accessed. Local observation period, vintage, agency attribution, completeness and reuse terms remain unverified.

Cataloged as CROSS_SERVICE / OFFICIAL_RESOURCE, scope MARC_REGIONAL_CALL_INTAKE_OVERVIEW, LINK_ONLY, NOT_QUALIFIED; no source tag/vintage/reporting period/latest record date, no coverage estimate, replay or live eligibility. CROSS_SERVICE is a resource classification, never an additional dispatchable SIM service. Use the official overview as a separate external link. No ingestion, actual feed, license, data redistribution, or play-state changes; do not substitute regional incoming call totals for EMS-only demand. The city station and police datasets remain separate.
