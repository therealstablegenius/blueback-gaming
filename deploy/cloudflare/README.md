# Cloudflare SaaS deployment target
The production Worker has one initial permitted host (bluebackgaming.com).
A new customer host maps to a unique, stable tenant identifier, not a request
header or user-supplied ID. The primary ID retains the existing Durable Object
name to avoid a silent ledger reset. Each additional tenant has its own DO,
database, room memberships, progressive pool, fleet and admin key. API and
unknown-host responses are never publicly cacheable. Images and videos are
shared public assets with a one-hour cache; HTML/JS revalidate.

## Operator onboarding (pilot)
1. Verify customer control of the hostname and certificate via Cloudflare for
   SaaS custom hostnames. Configure a fallback origin and Worker routing in
   a deliberately scoped SaaS zone. Do not add a blanket wildcard route to
   the existing zone without checking all unrelated subdomains.
2. Add the exact validated hostname and stable identifier to TENANT_HOSTS
   (JSON object) in an approved Wrangler configuration. Start with the
   existing single host. A sample with a placeholder customer is included.
3. Supply TENANT_SECRETS through Wrangler secret input (never in Git or
   environment-variable configuration files). It is a JSON object keyed by
   tenant ID, with optional adminKey, oracleReadKey and oracleSigningKey.
   Each credential must be unique, at least 32 characters, and the Oracle
   keys must be a pair. Missing credentials disable privileged access.
4. Verify a cross-tenant cookie, admin key and room ID fail on the other
   tenant. Keep customer hostname off the platform until these checks pass.
5. Build and test the reviewed commit, then deploy the existing Worker via a
   trusted authorized Wrangler session. Do not activate cash or payments.

Cloudflare for SaaS provisioning, domain verification and certificate
lifecycle are operator-managed in this release; a hosted billing and
self-service tenant control plane are not included. Registry is intentionally
bounded to a pilot (128 tenant IDs, actual platform variable size may be
lower). Expand to an authenticated, quota-controlled control plane when
needed; fleet nodes do not share a fixed application cap.

Cloudflare official reference:
https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/advanced-settings/worker-as-origin/
