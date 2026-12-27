# Reader performance

## RC-08a • Web Vitals

After pnpm install --frozen-lockfile and pnpm build, install Playwright Chromium with `pnpm --filter @footballfan/web exec playwright install chromium --only-shell`. Run `pnpm test:vitals` on an idle machine with ports 3001 and 4173 free. The reader preview and fixture API use the browser suite configuration.

Each feed and direct story journey starts five fresh Chromium contexts per profile. Desktop uses 1440×900, 10 ms latency and 20 Mbps. Mobile uses touch at 390×844, 4× CPU slowdown, 80 ms and 4 Mbps. Upload is half the download rate. The test injects web-vitals before page scripts, switches to Latest or follows the correction anchor and waits for the resulting content. It records LCP and INP in milliseconds and unitless CLS through 500 ms after the interaction. Samples stay in performance-results. No monitoring script ships to readers. These short lab journeys cannot establish real-user percentiles.

## RC-08b • Mixed read burst

Run `pnpm test:load` from the root after building the local PostgreSQL image as described in RELEASE.md. The disposable database contains 20 public story IDs sharing synthetic evidence and one withdrawn control. Eight readers alternate 1,000 feed requests distributed across Top, Latest and Discussed with 500 popular-story and 500 rotating catalogue requests. Each feed must return exactly the approved ID set. Each detail must match the requested ID. Four consumers concurrently deliver 10,000 observations from 200 simulated sources. Record nearest-rank p95 per group through response decoding and verification. Check the private queue and delivery deadline.

This burst models twice the planning volume with an assumed 50% feed mix. It excludes internet latency, external publishers, real catalogue diversity, production cache behaviour and sustained peak demand.

## RC-08c • Regression checks

Use a fresh build and run these commands in order from the root. The last command evaluates existing results. Do not reuse files from a previous run if collection failed.

```sh
pnpm test:load
pnpm test:vitals
pnpm test:performance
```

CI uploads available JSON as reader-performance for 14 days. Compare summary.json with the last green run for the same runner class. Inspect raw journey samples for variance. Reproduce failures with the same build and profile before changing budgets.

| Signal                                               | Gate                                                   |
| ---------------------------------------------------- | ------------------------------------------------------ |
| Each journey, fourth sorted value of five per metric | LCP ≤2500 ms, INP ≤200 ms, CLS ≤0.1                    |
| Each API group                                       | p95 <400 ms with all expected reads successful         |
| Burst through final queue checks                     | <900 seconds                                           |
| Sum of individually gzipped client assets            | JS ≤110% of 169,947 bytes and CSS ≤110% of 2,517 bytes |

Missing metrics or incorrect workload counts fail validation. Review bundle changes by chunk and remove incidental dependencies. A baseline change requires a documented reason and fresh measurements in the same review. Repeat with a realistic catalogue, sustained traffic, TLS, edge caching and physical devices before release.

### Local implementation evidence

Two runs of 20 Chromium samples completed. The second run peaked at 256 ms p75 LCP, 40 ms p75 INP and zero observed layout shift across profiles. Docker was unresponsive. A temporary private Unix socket PostgreSQL 17.12 cluster ran the same migrations, seed and load workload with a substituted cluster launcher. The worst group measured 7.59 ms p95 rounded up. The standard container path remains a hosted verification item.

## PRE-03 identity bundle

The original 10% growth gate includes the lazy OIDC popup code. Keep the contracts package free of import-time side effects so unused operational schemas can be removed from the reader build. Button and Badge use additive classes with clsx. Define conflicting utility choices as component variants instead of relying on runtime class merging.
