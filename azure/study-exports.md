# Blueback University study exports

The pilot adds a read-only public endpoint to the Node Azure server. It does not run inside Static Web Apps. Student data, grades and credentials must never be uploaded to this container. Only publish assignments cleared for public release.

## Offline check from repository root

Use an empty destination and replace the example date with the approved first day of the term.

```
python3 institute/coursework/microsoft_school.py 2027-01-04 --out /tmp/bbu-weekly
TEST_EXPORTS=/tmp/bbu-weekly node --test azure/study-exports.test.mjs
```

For a local server only, set BBU_STUDY_DIRECTORY to that absolute directory. The Speech option in the generator contacts Azure and may incur charges. It is off by default.

## Azure staging

Use a Node VM with system-assigned identity, a private bbu-study container and Storage Blob Data Reader scoped to that container. A separate publisher uploads reviewed exports. Set BBU_STUDY_ACCOUNT to the storage account name only and leave BBU_STUDY_DIRECTORY unset. Neither setting is needed for ordinary registrar operations. No storage key is required.

Test GET /api/institute/study/DISC-100.ics for nine all-day events. Check /api/institute/study/DISC-100-1.mp3 only after generating and uploading audio. Confirm the registrar and enrollment checks separately. Missing assets return 404. Identity or storage failures return 503. Keep Cloudflare traffic unchanged until staging passes.

To disable exports, unset both variables and restart the pilot process. Existing cached downloads can remain for five minutes. No database migration is involved.
