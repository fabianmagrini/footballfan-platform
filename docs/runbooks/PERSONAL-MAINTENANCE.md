# Personal maintenance and rollback

READY-04 is an offline implementation for [ADR 0033](../adr/0033-personal-readiness.md). Keep continuous availability as the normal operating target. Use maintenance for a controlled change or incident. Never use it to implement a daily SQL stop.

## Admission

Set the independent outer gate to maintenance before any revision change. Verify anonymous and invited traffic, writes, assets, sign-in and callbacks receive an uncached 503 with no redirect or automatic retry. Keep the maintenance responder independent of SQL and the retiring revision. Preserve monitoring and maintenance access. The offline Worker and gateway are described below. Hosted qualification remains pending.

The Personal Terraform input personal_maintenance defaults to false. When true it requires job_slot unset and supplies FF_MAINTENANCE to both containers. This fallback takes effect at process startup. A template change creates a revision and cannot stop older revisions or replace the outer gate. Never trust a request header or query parameter to open access. The API allows only exact GET /api/v1/health for startup. A held revision must fail readiness. The separate emergency spending hold retains its own controls.

Run `pnpm test:hosting`, `pnpm --filter @footballfan/api test src/maintenance.test.ts` and the GCP mock suite. These tests cover private response handling, guard exclusion, malformed settings and disallowed Terraform combinations.

## Drain

1. Keep the outer gate closed. Wait for admitted HTTP requests and all writes to settle. Confirm independent monitoring, maintenance access and disabled scheduled jobs. Stop the retiring web listener before stopping its API in a controlled rehearsal. Do not rely on signal ordering during a platform termination.
2. On SIGTERM or SIGINT the Personal API closes its listener and waits for active HTTP responses and subscribed Nest handlers before closing application pools and telemetry. Web stops admission and closes the HTTP listener before telemetry shutdown. Repeated signals do not initiate another drain.
3. Each process has an eight-second shutdown deadline. A timeout or teardown error exits nonzero. Keep maintenance active for a missing exit, timeout, interrupted request, uncertain write or missing evidence. Inspect authoritative records using [mutation recovery](GCP-BOOTSTRAP.md#confirming-mutation-outcomes). Never resend a callback or mutation as a drain probe.
4. Check all old processes are retired and cannot reconnect. Verify zero old sessions independently of application logs, including idle connections. A closed socket or a local drain event alone cannot prove this. Preserve monitoring and maintenance sessions.

Run `pnpm --filter @footballfan/api test src/drain.test.ts` and, after building, `pnpm test:portability` with disposable loopback TEST_DATABASE_URL. The process test locks the reader version table, observes the blocked backend, signals the API and checks connection refusal before unlocking. It requires a successful response, clean exit and disappearance of that backend. The fixture does not prove fleet shutdown or hosted shutdown ordering.

## Replacement and rollback

The [single-slot rehearsal](../../infra/hosting/personal-change.mjs) accepts a unique change ID, Personal profile, prior baseline and candidate. Both must be distinct scanned linux/amd64 release records with immutable image references. A worker-only difference cannot justify replacing the web/API slot. The adapter represents a protected operator, not a public endpoint. Use the existing [release process](RELEASE.md) for independent evidence, approval and immutable registry mapping. This local rehearsal has no cloud adapter and grants no authority to deploy.

1. The adapter must acquire exclusive ownership and check the live baseline before holding admission. Bind every response to the change ID and expected digest. Reject replay, conflicting ownership and stale observations. Keep the gate closed on lost contact. Never reopen because a lock expired.
2. Before and after drain require a verified hold, healthy monitoring, maintenance access, paused work, compatible schema, verified backup and reconciled writes. Require zero in-flight work and old sessions, clean exit and prevention of reconnects before starting the next process.
3. Test the destination privately with the outer gate closed. Require readiness, anonymous denial, sign-in, existing session continuity, an authenticated reader and a verified disposable write. Record only sanitized results. A known failed check triggers another protected drain and restoration of the pinned baseline. No database or schema reversal is automatic.
4. Apply the same verification to the restored baseline. Recheck safeguards and scan freshness before reopening. The adapter must atomically check ownership, expected digest and deadline at reopen. An ambiguous acknowledgement requires independent inspection and reassertion of maintenance. Missing evidence, uncertain writes, failed rollback or the two-minute rehearsal deadline stop the sequence. Reconcile before creating a new change.
5. Verify the shared entry point after reopening and retain the incident record. A rollback is a failed promotion even when service is healthy. Retain both images and the backup until review closes.

Run `pnpm test:hosting` and `pnpm test:release` for simulated release evidence, refusal paths and existing approval controls. The disposable portability test uses separate loopback processes with the same build and a deliberately unhealthy configuration. It checks continuity, denial and a receipt-backed write after restoring the prior configuration. It does not exercise real image replacement, cloud IAM, external routing or live Google sign-in.

## READY-05a Worker admission

Only https://personal.footballfan.com.au is accepted. Disable previews and workers.dev. Set FF_MAINTENANCE explicitly to false only after approval. Any other value holds all paths before key lookup or federation. Cloudflare Access may challenge visitors before Worker execution. Configure ACCESS_ISSUER as the HTTPS team origin without trailing slash and ACCESS_AUD as the application's 64-character lowercase hex tag. The Worker accepts signed RS256 application assertions, never a cookie or email header alone. Verify locally with node --test infra/hosting/personal.test.mjs.

## READY-05b Proxy boundaries

Use infra/hosting/personal/worker.mjs with GATEWAY bound to [Google federated credentials](https://developers.cloudflare.com/workers/configuration/federated-credentials/google-cloud/). Pin target_url and GATEWAY_ORIGIN to the same untagged Sydney service origin. No fallback fetch. Restrict invocation to the Worker account in Run IAM. Never expose the raw gateway listener outside that enforcement boundary. The host check alone cannot authenticate a caller.

The Node entry point infra/hosting/personal/serve.mjs needs srvx and jose, GATEWAY_ORIGIN, a distinct APP_ORIGIN and FF_MAINTENANCE=false to serve. Use deterministic https://SERVICE-PROJECTNUMBER.australia-southeast1.run.app origins without trailing slashes. Grant only the gateway runtime account invocation on the internal app. Fetch an [app-audience identity token](https://docs.cloud.google.com/run/docs/authenticating/service-to-service) per request. Use all-traffic Direct VPC egress with Private Google Access. Keep the API on loopback. Confirm the exact service URLs and host forwarding during hosted qualification.

Run node --test infra/hosting/personal.test.mjs to verify credential replacement, no-store responses, exact redirects and failure handling. Never log headers, cookies, query strings or provider errors. Neither hop retries writes.

## READY-05c Integrated rehearsal

Run pnpm test:hosting. The in-memory chain uses signed test assertions, a simulated binding and metadata service, the real web admission and callback handlers, and simulated reader status. Check sign-in redirection without a seat, API denial, callback cookies, withdrawal, loss of Access, outage and recovery. The Personal Terraform mock and invitation test pin the public origin. Keep the Google callback at https://personal.footballfan.com.au/api/v1/identity/callback/google. Other hosted profiles retain staging.

Before activation verify the [Access keys](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/), account eligibility, revoked sessions at the edge, denied direct requests at both IAM boundaries, network isolation and outbound Google OAuth. Check for automatic redirects, credential exposure in logs and real billing. On failure hold the Worker and gateway, keep the application private and follow the rollback procedure above. No change to DNS, ingress, IAM or provider resources is included.

## READY-05d Preflight policy review

Use verifyPolicy in infra/hosting/personal/policy.mjs with independently reviewed Cloudflare account and Worker IDs, Google project ID and number, gateway and application origins. Compare the normalized candidate policy with expectedPolicy. Include effective inherited invokers. Reject any difference, extra scopes, preview execution, alternate endpoint or public grant. The offline verifier does not discover live IAM or enforce provider settings. Both proxies preserve a 307 only between distinct local story slug paths on GET. Sign-in and callback destinations use separate 303 allowlists. Run pnpm test:hosting for policy mutations and unsafe redirect cases.
