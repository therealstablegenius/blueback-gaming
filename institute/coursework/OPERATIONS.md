# Azure campus operations

## Separation and activation

The site build publishes the course list and browser-only study pass alongside the directory and practice center. The public pass contains only a random ID, class codes and self-study checkmarks. The learner can download and restore it on their own device. Both Cloudflare and Azure can display the directory, selected case samples, resources, TV and lab links. The Cloudflare site never accepts school credentials or stores student information. The campus API is mounted only inside the Azure Institute handler at `/api/institute/campus/`. A directory built with a matching public `AZURE_HOST` can link to that host. Otherwise give students the Azure host’s HTTPS directory address directly after activation.

The Azure container reads the existing admissions database for active students by email and checks guardian consent for minors. Apply through the Azure Institute page and admit in the existing registrar. Only use the Azure instance for student records. One student record per email. Campus work uses a separate `coursework.sqlite` in the same persistent data directory. The campus does not copy student work into game databases, send scores to a wallet, process payments or issue professional credentials.

A push to main may run deployment workflows. Check the actual **deploy job** separately from the check job. The Azure workflow skips deployment without Azure configuration. Do not run the infrastructure setup script as part of a code review. It may create billable resources.

## Private configuration

Use the protected settings for the Azure app service, currently the VM’s root-only `/srv/blueback/config/institute.env`. Keep every existing setting. Use the deployment’s normal secret-management process. Never place real tokens, sign-in codes or addresses in a repository, issue or job log.

1. On a trusted interactive terminal, run `node institute/coursework/ops.mjs staff individual-login admin`. Generate separate credentials for each instructor and advisor by replacing the last argument. Save each private random access key in the intended owner’s password manager. Keep only the printed account objects in a JSON array in `BU_STAFF_JSON`. Use unique logins. Rotation or removal invalidates the corresponding session. The existing registrar credential remains separate.
2. Configure the verified Azure Communication Services sender as `BU_EMAIL_FROM` and the HTTPS resource origin as `BU_EMAIL_ENDPOINT`. Grant the VM identity only the required email-send permission. Confirm managed identity access from the container. Set `BU_INBOX` privately to the confirmed Blueback Gaming recipient or enter that exact address on the admin desk after deployment. The interactive address check uses a digest. Never send codes to staff.
3. Recreate the application with the protected settings. Verify admission, single-use code delivery and school notices with approved synthetic data on staging. A provider acknowledgment indicates queue acceptance only. Check operation status and the received message independently. Sender failures leave notices pending with at most four automatic attempts. Staff can retry pending notices. A notice contains the verified address, UTC time and a reference only.
4. Verify an isolated restore, review retention and access owners, test staff roles, validate accessibility with learners, and confirm staff coverage for grading and moderation. Only then set `BU_RECORDS_READY=true` on the Azure instance. This is an operator attestation. The service also requires a named administrator, configured sender and inbox. A missing prerequisite keeps student login closed.
5. Open the directory over HTTPS on Azure and check `/api/institute/campus/info` for readiness. Staff use a personal username and key. Students enter the admitted email, agree to the notice, then enter a single-use code. Failed or unavailable sign-ins must never be described as successful. Close beta from the staff desk to block students and invalidate their sessions. This does not charge anyone. Closing the campus does not change the original free courses.

The browser sends same-origin JSON posts with a request header. Session cookies are Secure, HttpOnly and SameSite Strict. Codes expire in ten minutes and allow five verification attempts. Session duration is thirty minutes for staff and eight hours for students. Throttles are per process on the existing single-server deployment. The adult discussion rooms use pseudonyms and support reporting and removal. Do not paste identifying data. Moderation is a staff responsibility. No private messaging or external file upload is enabled.

## Roles and review

| Activity | Student | Advisor | Instructor | Administrator |
| --- | --- | --- | --- | --- |
| Submit personal work | Yes | No | No | No |
| View private support requests and send outreach | Own only | Yes | Yes | Yes |
| Preview tests and simulate a rubric without credit | No | No | Yes | Yes |
| Grade, review evidence, extend or authorize retries | No | No | Yes, subject to assignment | Yes, subject to assignment |
| Change pathway, placement and rubric policy, assign staff, suspend students or close beta | No | No | No | Yes |

The academic policy form accepts JSON. Each course ID in `requires` has an array of required IDs. Each goal has an array of alternative complete paths and a list of recommended electives. Cycles, unknown IDs and placement cutoffs below 80 are rejected. The original registrar programs are unchanged. Versioned submissions retain the rubric expectations and faculty decisions. Every manual extension, decision and retry adjustment requires an authenticated staff action. There is no student score-write endpoint. Admin sandbox scores never enter student records.

## Recovery and retention

The existing [Azure backup job](../../azure/backup.mjs) snapshots every SQLite file before deployment and nightly. Inspect its logs for failed off-machine copies. The repo describes seven days of local snapshots and thirty days of private storage. Verify those actual policies before activation. Require a successful restore rehearsal before launch and repeat quarterly and after schema changes.

1. Select the same backup date for both stores. Stop writes for an actual cutover. Copy the snapshots to a private working directory as `institute.sqlite` and `coursework.sqlite`. Keep the originals intact.
2. Run `node institute/coursework/ops.mjs restore-check PRIVATE_SOURCE NEW_EMPTY_PATH`. The destination must not exist. The tool verifies SQLite integrity and foreign keys, matches roster IDs, clears sessions and codes, holds pending messages and closes beta on the recovered copy.
3. Verify counts, assignments, appeals and completion records in isolation. Resolve messages manually to avoid sending duplicates. Use the normal audited Azure volume procedure to switch only after acceptance. Preserve a rollback snapshot. Test the original registrar and game health separately. Reopen beta only after verification.

**Proposed retention rules for the beta operator.** Confirm institutional retention requirements and holds before accepting real records. Expired sessions and one-use codes are invalid immediately and cleaned up during authentication. Remove abandoned drafts after 90 days of inactivity following notice, resolved chat and support items after 90 days, and accepted mail queue entries after 30 days. Review assessments, appeals and private work annually and retain through the applicable appeal period and approved academic retention schedule. Retain only the verification fields needed for issued awards under that schedule. These longer-period reviews and deletions are manual. Require a second reviewer, document holds, audit every disposition and let backup copies expire on schedule. Do not erase grade history to free space.

## Operator reference

[Email send](https://learn.microsoft.com/en-us/rest/api/communication/email/email/send?view=rest-communication-email-2023-03-31) · [Azure authentication](https://learn.microsoft.com/en-us/rest/api/communication/authentication) · [Managed identity](https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/how-to-use-vm-token) · [Authorization review](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
