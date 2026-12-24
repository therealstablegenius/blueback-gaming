# Blueback Casino → Blueback Marketplace

This is a navigation integration, not a wallet bridge. A casino player visits the separately hosted marketplace and starts an independent demo account. Neither Gold Coins nor Sweepstakes Coins are exchange assets, and no casino session, player identity, wallet address, credits, winnings or payment information are passed. Real deposits/withdrawals and fiat settlement remain disabled.

The Azure casino staging branch contains the same gateway modules. Its public GET /api/marketplace-link returns approved link metadata (or disabled status); GET /marketplace issues a 303 redirect to the configured HTTPS origin (or returns 503 if disabled). The handler matches only those exact GET routes on bluebackgaming.com. It sets no-referrer and never copies query parameters. Existing game paths delegate to the original handler unchanged. It is not a Cloudflare/production integration.

Set MARKETPLACE_URL only to the independently verified and owner-approved HTTPS marketplace origin after Azure private staging deployment, domain registration, DNS/TLS verification, authorization, and end-to-end checks. No URL was assigned. Do not put any player ID/token in the URL. Do not publish the sample launch-link.html until the new domain and gateway are approved. On the marketplace, a return link opens bluebackgaming.com in a new tab. 
