# Cloudflare SaaS rollout

The provided Worker serves the lobby, PWA shell, media, authenticated practice
rooms, and existing cabinet and fleet APIs from one demo deployment. Follow
DEPLOYMENT.md to create and verify an HTTPS origin first.

## Primary site: bluebackgaming.com

The intended public hostname is **bluebackgaming.com**. Confirm ownership and the existing DNS/hosting state in the correct Cloudflare account first. After verifying the staging Worker, add this custom domain through the Worker Domains & Routes settings (or include the following route in a reviewed production Wrangler configuration):

```json
"routes": [{"pattern": "bluebackgaming.com", "custom_domain": true}]
```

This is the owner-operated origin; do not automatically replace existing records. Verify TLS, /health, login, invite links and the media range response at the domain before announcing the launch. The optional www alias requires a separate approved DNS/redirect configuration.

## Customer domain onboarding

For customer-owned domain onboarding, register a SaaS zone in the intended
Cloudflare account, configure a verified fallback origin/Worker route per
Cloudflare for SaaS documentation, then onboard and validate each approved
custom hostname and its certificate. Use a separate Worker deployment,
Durable Object namespace, keys and state for each customer until tenant
isolation, per-tenant routing, access, retention, and billing have been
implemented and independently tested. Do not point unrelated customers at
the same shared ledger. An existing Worker and its DO migration should be
preserved during an in-place upgrade.

This package includes an edge deployment configuration, not an enabled
Cloudflare SaaS subscription, custom hostname service or tenant billing.
No account-level resources are created automatically.

References:
- https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/
- https://developers.cloudflare.com/workers/static-assets/routing/
