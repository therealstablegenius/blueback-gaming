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
- [NEMSIS public dashboards](https://nemsis.org/view-reports/public-reports/version-3-public-dashboards/): nationwide reference. No reuse authorization or local snapshot verified; do not infer local volumes/coverage from national trends.
- [NEMSIS research dataset](https://nemsis.org/using-ems-data/request-research-data/) and [research dataset terms](https://nemsis.org/datasets/): published research dataset and previously reviewed licensing restrict specified licensed uses to nonprofit purposes. Do not request or ingest for Blueback without separate written authorization/current terms review; not local telemetry.
- [Missouri EMS data program](https://nemsis.org/state-data-managers/state-map-v3/missouri/) and [DHSS public-records information](https://health.mo.gov/citizens/sunshine-records-requests): external program and request-process information only. No request sent or data supplied.

Local historical EMS calibration needs agency-approved EMS-only aggregate counts with a reviewed commercial-use permission, reporting period, source vintage, geography, and suppression of small cells, without patient or responder identifiers. A citywide monthly total could calibrate volume without creating map pins. Until verified, keep EMS replay and coverage SIM. PR #240 separately proposes fail-closed review evidence for historical aggregate replay; that draft is not enabled or merged.

## Release and regression status

PR #210 merged at bef91857218c1c837e79558fc0734674fbad8d0d. The later #225 municipal integration is live; the normal publishing runs 51980581175 and 51980581176 succeeded. On December 26 a public browser check queued, assigned, completed and cleared all three fictional services, and observed the fictional municipal referral control. Court/jail behavior was locally unit tested; no persistent fictional case was created in the production browser. Physical mobile-device and real audio testing are not claimed.

This candidate reconciles only the source metadata, catalog assertions and test-only workflow from conflicted draft #217 onto the current main. It leaves municipal referrals, personnel, existing games and call-state logic unchanged. Prior #217 checks do not authorize release of this changed head. Run the public-safety fixture tests, GIS replay tests, full game/release tests, graphics and visual regression. No deploy or merge without Howard Rice's specific approval and successful full tests.
