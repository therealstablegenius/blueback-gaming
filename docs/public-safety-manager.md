# Blueback public-safety call manager
KC Living Map panel links to the provider's public listening pages for regional law enforcement, KCFD fire and EMS. The regional audio feed does not establish KCPD dispatch availability. Fire and EMS share the same community radio stream; availability can change and links open separately. It is not an audio location service. Broadcastify's current terms https://status.broadcastify.com/terms/ require commercial licensing for programmatic access or commercial reuse; no audio, metadata, archives or talkgroups are automatically retrieved or embedded. Obtain a written license before integrating a stream. Agency-verified aggregate telemetry only, and only for authorized non-sensitive uses, can be added in separate provenance-tagged layers. No scanner-derived GPS, individual emergency records, GPS for actual responders, dispatch, or recording.

Official static KCFD facilities: https://data.kcmo.org/Public-Safety/Fire-Stations/h3f8-cpr4. Historical police calls: https://data.kcmo.org/dataset/911-Calls-For-Service/4cef-rqti (monthly, KCPD-dispatched records; do not use as EMS demand). No actual records were imported. See ems-context.md for SQL, coverage scenarios and historical replay. In-game call queue and optional spoken cue are clearly fictional and do not interact with emergency services. Run node --test test-public-safety-manager.mjs and python gis/test_ems_replay.py. Physical mobile-device validation remains pending.

## Release and source review — 2026-12-25 (Central time)
PR #210 was merged at bef91857218c1c837e79558fc0734674fbad8d0d; its descendant production run 51895380670 succeeded. A production browser smoke test opened Public safety calls, queued each of POLICE/FIRE/EMS, advanced a fictional police call to COMPLETE_SIM, then cleared the queue. The two existing agency dataset links resolved to their respective Open Data KC page titles, but their current record vintage, counts and reuse terms were not retrieved. No new production deployment is proposed by this documentation.

| Resource | Scope | Source status and constraints |
| --- | --- | --- |
| [KCPD official services](https://www.kcpolice.org/) | Police | Public external link, reviewed 2026-12-25; not telemetry |
| [KCFD official services](https://www.kcmo.gov/city-hall/departments/fire) | Fire and EMS | Public external link, reviewed 2026-12-25; not telemetry |
| [KCFD fire station dataset](https://data.kcmo.org/Public-Safety/Fire-Stations/h3f8-cpr4) | Static facility GIS | HISTORICAL on import; record vintage and reuse terms not verified; no import |
| [KCPD calls for service](https://data.kcmo.org/dataset/911-Calls-For-Service/4cef-rqti) | Monthly police-dispatched records | HISTORICAL on import; record vintage and reuse terms not verified; never use as EMS demand |
| Existing regional law enforcement and shared KCFD fire/EMS Broadcastify links | External listening only | Live availability and KCPD coverage unverified; no programmatic audio, metadata or archive access without separate license |
| Authorized city-level aggregates | Police/fire/EMS | No feed authorization or credentials configured; no AUTHORIZED_LIVE records |
| Fictional call exercises and coverage estimates | Police/fire/EMS | SIM only; scenario assumptions, not actual dispatch or response times |

Catalog review date is separate from source vintage. A null source vintage means the underlying dataset's publication or as-of date is unknown, not that a current record was imported. The historical GIS and police datasets must remain distinct. Before any data ingestion, confirm reuse rights, source snapshot date and appropriate aggregate disclosure controls. Never infer an individual call, patient or responder position from audio or published statistics.
