# Blueback Gaming — independent AWS environment
Same premium casino, same checked-in game and ledger engine. Independent
from Cloudflare, with separate storage, identities, progressive pools and
secrets. No replication or shared jackpot across clouds is implied.

## Run the development image locally
From the repo root (Node 24, Docker):
```sh
npm run verify:saas
docker compose -f aws/compose.dev.yaml up --build
curl -H 'Host: dev.blueback.test' http://127.0.0.1:3000/health
```
The Docker dev port is bound to loopback. The managed app intentionally uses
canonical HTTPS origins and Secure cookies; an interactive browser needs a
trusted local HTTPS reverse proxy and local DNS/hosts aliases for the two
test domains. The HTTP command above is a health smoke check, not a browser
login. The automated suite exercises actual login/rooms/credits across two
tenant hosts and retains state after restart.

## AWS development and pilot are distinct stacks
Use a different VPC/subnet selection (prefer separate accounts), certificate,
secrets and DNS hostname for each. Set Environment=aws-dev for development,
Environment=aws-pilot for the pilot. Never point the production Blueback
domain at an unverified development stack.

The template `pilot.template.json` provisions an HTTPS Application Load
Balancer, a private EC2 instance with IMDSv2 and SSM (no SSH ingress), one
retained encrypted gp3 EBS data volume, scoped ECR and secret access, and
CloudWatch application logs. Tenant SQLite files are independent and run
with one writer. This is deliberately a **single-AZ, single-writer pilot**:
do not run multiple replicas on a shared volume or place SQLite WAL on
EFS. It is not a highly available production database.

### Prerequisites
- Existing VPC, two public ALB subnets in different AZs and a private
  instance subnet in the supplied AZ, with outbound HTTPS access to Amazon
  Linux packages and ECR, Secrets Manager, SSM, CloudWatch Logs. Configure
  NAT or appropriate VPC endpoints and package access separately.
- Existing ACM certificate covering each AWS hostname in the same region.
- ECR repository; publish the Docker image by immutable digest in the same
  region. Use the exact repository ARN. Pin the base image to an approved
  digest, scan the image and stage it before release; no credentials in Git.
- Environment-specific Secrets Manager secret (default service-managed
  encryption, or separately scoped KMS permission if using a customer key).
  Secret JSON shape: `{"tenants":{"dev.example.com":"blueback-dev"},"secrets":{}}`.
  For a tenant, add an optional object with unique adminKey, oracleReadKey
  and oracleSigningKey. Oracle keys must form a distinct pair. Generate strong
  private keys outside source control; no payment or wallet credentials.

### Deploy by authorized operator (creates billable resources)
```sh
aws cloudformation validate-template --template-body file://aws/pilot.template.json
docker build -f aws/Dockerfile -t blueback-gaming:release .
# Tag/push to your own authorized ECR repository and resolve its SHA256 digest.
# Populate shell variables from the actual approved AWS environment.
aws cloudformation deploy \
  --stack-name blueback-aws-dev \
  --template-file aws/pilot.template.json \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides Environment=aws-dev \
    VpcId="$VPC_ID" PublicSubnets="$PUBLIC_SUBNET_IDS" \
    PrivateSubnet="$PRIVATE_SUBNET_ID" AvailabilityZone="$AZ" \
    CertificateArn="$CERTIFICATE_ARN" ImageUri="$IMAGE_DIGEST_URI" \
    RepositoryArn="$REPOSITORY_ARN" RuntimeSecretArn="$RUNTIME_SECRET_ARN"
aws cloudformation describe-stacks --stack-name blueback-aws-dev \
  --query 'Stacks[0].Outputs'
```
Create a verified DNS alias/CNAME to the returned ALB DNS for the intended
AWS hostname; the exact hostname must be in the secret registry and on the
ACM certificate. The ALB health-check route is not public; the public
/health route still requires a configured tenant host.

### Pilot acceptance and operations
- Confirm the instance is healthy via ALB and SSM; confirm /health returns
  DEMO_ONLY. Check actual two-device multiplayer, admin node pairing and
  voice on a target phone/Pi; check no cross-tenant access or real transfers.
- Configure encrypted AWS Backup or EBS snapshots plus restoration testing;
  snapshots alone do not establish app-consistent recovery. Stop the
  single writer or use verified SQLite online backups for a consistent
  restore point; never copy only the SQLite main file while WAL is live.
- Version backups independently by environment and tenant. Run a restore
  rehearsal and document actual recovery time before launch. The retained
  volume and log group remain billable after stack deletion.
- Use an approved, digest-pinned release and maintenance window; drain
  requests, back up data, stop the previous writer, update image via SSM,
  start and health-check. CloudFormation UserData is initial bootstrap,
  not a continuous release runner. Never attach the same data volume to
  concurrent writers. Validate schema compatibility before rollback.
- Apply AWS WAF/rate limits and alarms for CPU, disk, error rate, request
  latency, ledger audits, backups, and expiring certificates. Budget for ALB,
  EC2, EBS, log storage, NAT and transfer. No pricing/billing setup executed.
- Before high-availability production: external transactional database
  adapter with equivalent serializable settlement tests, managed identity,
  durable centralized quota/telemetry, failover, load and recovery tests,
  external security review. No horizontal scale or uptime SLA is claimed.

Validation here: Node integration tests and static template checks only.
AWS CloudFormation service validation, the OCI build, IAM execution,
networking, certificates, backups, and live deployment need an authorized
AWS environment. No AWS resources were created.
