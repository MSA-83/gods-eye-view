# GEV deployment: AWS + Cloudflare

**Status checked:** 2026-12-07
**Baseline:** `MSA-83/gods-eye-view` at `origin/main`
**Change branch:** `ops/aws-cloudflare-deployment-2026-12-07`
**Runtime:** Node.js 24 + Vite middleware server, port 4173

## 1. Architecture decision

This checkout is not a static-only Vite site. The standalone Vite server loads the local provider plugins and serves many same-origin `/api/*` routes for aircraft, vessels, CCTV, weather, geocoding, voice, and other providers. The Dockerfile starts that Node/Vite server; the Docker image is therefore the correct deployable unit.

Do **not** point a Workers Static Assets deployment at `dist/` and call it a complete deployment. That would serve the browser bundle but would not reproduce the Node middleware API. A Cloudflare Worker rewrite would need an explicit, tested port of the required API routes and provider semantics.

Recommended target when the account prerequisites are cleared:

```text
Browser
  │ HTTPS + Cloudflare Access
  ▼
Cloudflare edge / DNS
  │ Cloudflare Tunnel (outbound connector)
  ▼
cloudflared sidecar
  │ private Docker network
  ▼
GEV Node/Vite container :4173
  ├── static application
  └── same-origin /api/* provider middleware
```

AWS EC2 is a possible container host, not a requirement of the app. Keep the origin port private. The existing Compose file publishes port 4173 only on host loopback; the Tunnel sidecar reaches the app over the Compose network.

## 2. Cloudflare account findings

Read-only account inspection on 2026-12-07 found:

- One Cloudflare account is connected.
- No active zones/domains are visible in this account.
- The account-level `workers.dev` subdomain is `sentinel-x-gateway`.
- Six Workers exist; none is named `gods-eye-view`.
- No Cloudflare Tunnels exist in the account.
- Seven Access applications exist; all are named for `sentinel-x` or its gateway. No GEV Access application exists.
- Existing `sentinel-x` and gateway Workers/Access applications are outside this deployment and must not be modified or repurposed.

A public Tunnel hostname requires an active domain/zone on Cloudflare. The Cloudflare Access self-hosted application also requires a hostname in an active zone. Do not publish this app publicly without Access: it brokers configured provider APIs and can consume provider quotas.

Cloudflare references:
- Tunnel setup: https://developers.cloudflare.com/tunnel/get-started/
- Publish a self-hosted app with Access: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/
- Tunnel token handling: https://developers.cloudflare.com/tunnel/reference/tunnel-tokens/

### Required dashboard sequence (not completed)

1. Add/activate a domain in this Cloudflare account and complete its DNS setup.
2. Create a Cloudflare Access self-hosted application for the exact GEV hostname.
3. Add a restrictive Allow policy for the intended identity only. Access is deny-by-default.
4. Create a remotely-managed Tunnel named for GEV.
5. Add a published application route:
   - Hostname: the same GEV hostname
   - Service: `http://gods-eye-view:4173`
6. Enable **Protect with Access** for the Tunnel route/origin validation.
7. Copy the Tunnel token to the deployment host's private `.env.cloudflare` file. Never put it in Git, a frontend variable, or a command recorded in shell history.
8. Start the stack using the Compose overlay below and verify Access login, app loading, and API responses.

The route should be created only after the Access application and policy exist. Otherwise the published hostname is public.

## 3. Compose overlay

The optional `compose.cloudflare.yaml` adds a remotely-managed `cloudflared` sidecar. It does not alter the base Compose file or publish another host port.

On the deployment host:

```bash
cp cloudflare.env.example .env.cloudflare
chmod 600 .env.cloudflare
${EDITOR:-vi} .env.cloudflare
```

Set:
- `GEV_PUBLIC_HOST`: the exact hostname configured in the Cloudflare Tunnel and Access application, without scheme or path.
- `TUNNEL_TOKEN`: the remotely-managed Tunnel token.

Start or update:

```bash
docker compose --env-file .env.cloudflare \
  -f compose.yaml -f compose.cloudflare.yaml \
  up -d --build
```

Inspect:

```bash
docker compose --env-file .env.cloudflare \
  -f compose.yaml -f compose.cloudflare.yaml ps

docker compose --env-file .env.cloudflare \
  -f compose.yaml -f compose.cloudflare.yaml logs --tail=100 cloudflared gods-eye-view
```

The overlay sets `GEV_ALLOWED_HOSTS` to the exact public hostname. The app already binds to `0.0.0.0` inside its container; host port 4173 remains bound to `127.0.0.1`. The Tunnel token is passed as an environment variable, not a command-line argument.

Do not run this overlay until a real hostname, Access application, Tunnel and token exist. The example hostname is deliberately non-routable.

## 4. GEV security constraints

- Keep the origin's port 4173 closed to the Internet. Do not add a public EC2 security-group rule for 4173.
- Require Cloudflare Access for every public request. Do not rely on an obscure URL as authentication.
- Keep the Tunnel token secret and rotate it if exposed.
- Keep `GEV_ALLOWED_HOSTS` exact. Do not use wildcard/suffix entries or `allowedHosts: true`.
- The Provider Settings key-write/status middleware is deliberately loopback-only and is not installed in preview mode. Keep it that way; configure provider keys locally or through the trusted local workflow.
- `GOOGLE_MAPS_API_KEY`, `CESIUM_ION_TOKEN`, and `MAPILLARY_CLIENT_TOKEN` are intentionally browser-visible. Restrict them at their providers by API, quota, and referrer. Server-side provider keys must remain server-side.
- App-level per-IP throttles are not billing caps. Configure provider-side quotas/budgets separately.
- Validate the app's API routes and WebSocket-dependent features after deployment. A successful homepage response alone is not a deployment test.

## 5. AWS findings and deployment gate

AWS region checked: `eu-north-1`.

Live read-only checks on 2026-12-07:
- No pending, running, stopping, or stopped EC2 instances were returned.
- Free Plan API: `FREE / ACTIVE`, remaining credits **$187.328476 USD**, expiry **2027-05-27**.
- Monthly cost budget: **$5 USD** limit, reported actual **$2.392 USD**. This budget excludes credit/refund record types.
- Zero-spend budget: reported actual **$0 USD**.
- The account is a member of an AWS Organization with SCPs enabled.

The Organization policy simulation again returned `explicitDeny` for:
- `lambda:CreateFunction`
- `dynamodb:CreateTable`
- API Gateway `GET` and `POST`

The simulator also reported Organization denies for some EC2 actions, but its result for EC2 describe operations conflicted with successful live read calls. Treat EC2 create permission as **unverified**, not approved. The Organization management administrator must inspect the effective SCP. An IAM Allow policy in this member account cannot override an explicit SCP Deny.

The Free Plan API says the plan is active, but Organization membership creates an eligibility/billing discrepancy that must be resolved with the management account/Billing console. Credits are not a hard spend cap, and AWS Budgets are alerts, not kill switches.

### Deployment gate

Do not provision EC2, deploy the evidence API, create paid services, or run Terraform `apply` until all are true:

1. The management account administrator confirms the effective SCP and grants only the required actions.
2. Billing confirms the account's Free Plan eligibility and the possible out-of-pocket cost of the selected resources.
3. The deployment plan is regenerated and reviewed. No broad IAM grants or public origin ports.
4. The user explicitly approves any plan that can incur charges.

The separate `gev-research-api-v1` Terraform project remains a validated but undeployed evidence-ingestion API. Its previous local unit tests and `tofu validate` do not mean AWS resources exist.

## 6. Verification checklist

After prerequisites are met:

- [ ] `docker compose ... config --quiet` passes.
- [ ] Container health check passes and homepage returns HTTP 200.
- [ ] Cloudflare Tunnel reports Healthy.
- [ ] Access login is required from a clean browser session.
- [ ] Unauthenticated requests are denied.
- [ ] Allowed hostname loads; an unlisted Host header is rejected.
- [ ] Representative `/api/*` endpoints return expected schema/status.
- [ ] No server-side secrets appear in HTML, JS bundles, logs, or browser network responses.
- [ ] Origin port 4173 is not reachable from the public Internet.
- [ ] Provider quotas and AWS budget alerts are configured independently of application throttles.
