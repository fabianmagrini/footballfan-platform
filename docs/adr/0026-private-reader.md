# 0026 · Private reader access

Accepted for named hosted profiles. Local development keeps public fixture browsing.

Reuse the Auth0 community audience, verified identity, seat transaction and profile grants. A second identity service would require reconciling two invitation lists. Require a reader session before serving any private route, including operator screens. Keep community and editorial authorization independent.

Use the existing short-lived browser session store. Hash the random reader cookie with the fixed purpose string `reader`. Action sessions require a separate 43-character proof, so the digest inputs cannot overlap. No proof or provider credential is returned by the reader exchange. Each read checks expiry, client, issuer, profile and current membership. This adds a loopback call and database work per request. Avoid caching positive decisions because revocation must take effect on the next request.

The private network and isolated API sidecar remain mandatory. Public launch needs a separate decision and release review.
