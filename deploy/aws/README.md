# AWS demo deployment (single writer)

This is an optional alternative to Cloudflare Workers; do not operate both as
authoritative copies of the same ledger. The container uses the same Node
engine and local SQLite implementation as the tested local preview. The
Docker/Compose deployment itself has not been run in an AWS account.

1. Provision a supported EC2 Linux instance with Docker Engine and Compose v2.
   Attach an encrypted persistent EBS volume, mount it and set the data folder
   ownership to 1000:1000 and mode 700. Keep backups and test restores; use
   SQLite's backup API or stop writes before taking disk snapshots.
2. Confirm ownership and DNS state for bluebackgaming.com, then configure DNS for the approved hostname pointed at the instance, and allow
   TCP 80/443 for TLS and HTTP redirect. Restrict management access; do not
   expose the app container port. Caddy handles HTTPS. For Cloudflare-proxied
   DNS, configure the origin certificate/TLS mode appropriately rather than
   disabling certificate verification.
3. Outside the repository, create an owner-readable environment file with
   ADMIN_API_KEY, ORACLE_READ_KEY, ORACLE_SIGNING_KEY (unique strong random
   credentials) and optionally ORACLE_PEER_WALLET_ADDRESS (public reference).
   Do not share the whole file with the Oracle.
4. Create a separate Compose variables file, e.g. /secure/blueback-compose.env:
   PUBLIC_HOST=bluebackgaming.com
   BLUEBACK_DATA_DIR=/mounted/ebs/blueback
   BLUEBACK_SECRETS_ENV=/secure/blueback-private.env
5. From the repo root run:

   ```bash
   npm test
   docker compose --env-file /secure/blueback-compose.env -f deploy/aws/compose.yaml config --quiet
   docker compose --env-file /secure/blueback-compose.env -f deploy/aws/compose.yaml up -d --build
   ```

   Open the approved HTTPS lobby, /cabinet, /room and /admin. Run the white-glove
   verification using the same credentials securely. Check media playback,
   two-player room flow and persistence after restart.

Only one app replica may write the SQLite database. Do not mount a shared
network filesystem to scale this database. A multi-instance AWS deployment
requires a redesigned authoritative transactional storage layer (e.g. RDS or
DynamoDB), tested distributed room coordination, failure recovery and
independent security review. Pin reviewed container image digests before a
production release. No real-money processing, cloud resources or AWS costs
have been enabled by this package.
