# Football Intelligence Platform

## Product and technical specification

**Version:** 0.1 · **Status:** Proposed · **Date:** 23 December 2026  
**Working title:** Football Intelligence Platform (a brand name has deliberately not been selected)  
**Target:** Web-first, global football news and community platform  
**Audience:** Product owners, UX designers, software engineers and coding agents

---

## 1. Executive summary

Build a football news-first product that discovers important developments, groups reporting about the same event, publishes attributed summaries and enables informed fan participation. Inspiration comes from Techmeme's editorial aggregation and Hacker News's submission, voting and discussion model; the product will have its own identity, interface, editorial policy and ranking algorithm.

Unlike a conventional news feed, the principal entity is an evolving **story**. Unlike a live scores app, its core proposition is understanding the news. Unlike an unrestricted social network, its community exists to improve discovery and discussion around football stories. AI works behind the scenes as an editorial assistant, not as an autonomous journalist publishing unverifiable claims.

### 1.1 North star

**Help a fan understand what matters in football today, why it matters and how reliably it has been reported, in five minutes.**

### 1.2 Strategic pillars

1. **Story intelligence:** discover, cluster, rank and update related developments rather than amplify duplicate headlines.
2. **Editorial integrity:** attribute consequential claims to accessible supporting sources, expose uncertainty and maintain a correction history.
3. **Community intelligence:** let fans surface useful links, challenge claims, contribute context and debate developments.
4. **Football knowledge:** understand clubs, players, competitions, managers, seasons, transfers and related storylines.
5. **Personal relevance:** make it easy to follow multiple teams, regions, competitions and journalists without losing sight of globally important stories.
6. **Operational efficiency:** use agents for bounded, auditable editorial tasks and deterministic workflows for reliability.

### 1.3 Positioning

| Inspiration          | Borrow the product pattern                                        | Differentiate                                                        |
| -------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------- |
| Techmeme             | Story aggregation, source attribution, relevance-based front page | Football-aware entities, transfer lifecycle, personalised coverage   |
| Hacker News          | Link submissions, upvotes, comments, moderation                   | Story-level voting, duplicate merging, source and claim transparency |
| NewsNow              | Broad coverage and club-specific feeds                            | More deliberate clustering and source diversity                      |
| OneFootball / FotMob | Team-oriented navigation and contextual football information      | News-first rather than scores-first                                  |

Do not reproduce the appearance, branding, copy or proprietary ranking rules of competing products.

Reference sites: [Techmeme](https://www.techmeme.com/about), [Hacker News](https://news.ycombinator.com/newsguidelines.html), [NewsNow Football](https://www.newsnow.co.uk/h/Sport/Football), [Football Front Page](https://footballfrontpage.com/about), [OneFootball](https://company.onefootball.com/) and [FotMob](https://www.fotmob.com/). These are inspiration and competitor references, not a claim that they provide licensed content or APIs for this product.

## 2. Users and jobs to be done

| Persona                     | Job to be done                                          | Desired outcome                                       |
| --------------------------- | ------------------------------------------------------- | ----------------------------------------------------- |
| Busy supporter              | Catch up with my clubs over coffee                      | Five-minute digest with no duplicates                 |
| Global football enthusiast  | Discover important developments outside my usual league | Relevant, diverse front page                          |
| Transfer follower           | Know what is confirmed versus speculation               | Clear claim status and timeline                       |
| Analytical supporter        | Read primary sources and useful discussion              | High-quality context, transparent provenance          |
| Club or journalist follower | Track reliable releases and reporting                   | Relevant following feed                               |
| Contributor                 | Surface overlooked reporting and add context            | Submission acknowledgement, discussion and reputation |
| Moderator / editor          | Resolve misinformation, disputes and editorial errors   | Evidence, workflow, accountability and audit history  |

Example seed interests for early testing: Arsenal, Juventus, Sydney FC, Wollongong Wolves, Italy and Australia; Premier League, Serie A, A-Leagues, Australian domestic competitions, Champions League and international football. Include women's football and less-covered competitions from the outset in the source strategy.

## 3. Scope and delivery roadmap

### 3.1 MVP (v0.1)

- Public global front page: Top, Latest, Discussed.
- Story pages with lead source, related coverage, attributed AI summary, status, discussion and chronological material updates.
- Source registry and authorised RSS/Atom, API and official announcement adapters.
- Automated canonicalisation, entity resolution, deduplication, clustering, classification and summary proposals.
- Evidence-based transfer status; basic transfer topic feed.
- Club, competition and topic feeds; basic following feed.
- Accounts, link submissions, story upvotes, nested comments, flags and moderation.
- Search for stories, clubs and competitions.
- Editorial console for review, merging, splitting, correction, source administration and publication controls.
- Responsive accessible web UI; operational dashboards, restart-safe workers, basic notifications in-app for replies (optional email digest after MVP).

### 3.2 Next release

- Personalised daily digest, saved stories and notification preferences.
- Dedicated transfer tracker, player and journalist entity pages.
- Expanded multilingual coverage with source-language labels and translated attributed summaries.
- Source diversity analysis, editorial analytics and topic trending.
- Community reputation and trusted contributor workflows, with appeal controls.
- Public read-only feed API and limited syndication, if rights permit.

### 3.3 Later / explicitly not MVP

- Live scores, play-by-play and detailed match statistics via separately licensed feeds.
- Mobile-native applications, fantasy and tipping integrations (including possible Kickoff integration).
- Video highlights, streaming, original podcasts, synchronous chat, private messaging.
- Predictions, betting odds, gambling integrations, paid creator marketplace.
- Autonomous publication of sensitive allegations or unverified rumours.
- Scraping arbitrary sites, bypassing paywalls or rehosting publisher articles.

Avoid building a football super-app before validating the news and community experience.

## 4. Information architecture and experience

### 4.1 Primary navigation

- **Top:** ranked stories, varied by club and competition.
- **Latest:** chronologically ordered material story updates, not every duplicate link.
- **Discussed:** recent meaningful community engagement.
- **Transfers:** transfer-related stories, evidence status and filters.
- **Following:** followed clubs, competitions and topics; mixed with optional global essentials.
- **Search:** entities, stories and sources.
- **Submit:** URL, suggested title and optional explanatory text.

Secondary routes: Club, Competition, Story, Topic, Source, Account, Settings, Community Guidelines, Editorial Policy, Corrections, and administrative editorial workspace.

### 4.2 Original design direction

Create a modern, compact, editorial sports publication; restrained typography, high-contrast neutral surfaces, accessible accent colour, ample spacing, small club identifiers when rights allow and clearly visible source/status metadata. Prioritise a readable desktop two-column layout: main story list plus optional trends/followed clubs panel; collapse to one column on mobile. Avoid ticker clutter, autoplay, clickbait imagery, replica interfaces and unnecessarily repeated headings.

### 4.3 Front-page story card

- Editorial headline (not copied verbatim where inappropriate).
- Primary source, age of material update, category and relevant entities.
- Evidence status and concise attributed summary when available.
- Related-source count, discussion count and vote control.
- Expandable related reporting; link directly to publisher.
- Visible correction or ongoing-development indicator where applicable.
- A single card per canonical story; never boost a story simply because more syndicated copies arrived.

### 4.4 Story detail

1. Story title, category, status, first-seen and last-material-update timestamps.
2. Short evidence-backed brief, with inline source citations.
3. Lead source and alternative reporting, origin and independent-reporting distinctions.
4. Timeline of material developments with attributed claims; historical status transitions.
5. What is confirmed, what remains uncertain (only when relevant).
6. Related storylines and evidence corrections.
7. Threaded discussion, sorted by best or newest, with report and mute actions.

A summary must not stand in for the source article. If permitted evidence is insufficient, show linked headlines and explain that a summary is unavailable. Distinguish an update to a source from a substantive update to a story.

### 4.5 First-time user journeys

- **Read:** open front page → read cluster → visit primary source → return to discussion.
- **Follow:** select multiple interests → following page appears → adjust mute/frequency preferences.
- **Contribute:** sign in → submit URL → detect existing source or story → attach new evidence or join existing thread → show submission result.
- **React:** vote once per story → ranking updates asynchronously → toggle vote if desired.
- **Correct:** flag factual concern with explanation → queue for editor → resolution recorded → visible correction if material.

## 5. Story and editorial domain

### 5.1 Distinguish entities and provenance

| Entity                | Meaning                                                                                         |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| Source                | Publisher, official club, authorised feed or reporter identity with policy                      |
| Source item           | Observed publisher URL, metadata and permitted content excerpt                                  |
| Source revision       | Immutable observed version of a source item, with timestamp and hash                            |
| Story                 | Canonical event/claim cluster presented to users                                                |
| Story revision        | Immutable title/summary/status at publication                                                   |
| Story-source relation | Source's role: origin, independent corroboration, derivative, denial, update, context           |
| Claim                 | Atomic proposition, attributed to one or more source revisions                                  |
| Claim evidence        | Source revision and permitted excerpt/locator that supports, disputes or contextualises a claim |
| Football entity       | Club, person, competition, country, season or related identity                                  |
| Storyline             | Optional long-lived topic that connects multiple distinct stories (e.g. a transfer saga)        |

One story may contain multiple claims; one source may provide evidence for multiple stories. Do not cluster two distinct events merely because they involve the same club/player. An evolving transfer saga may contain separate stories for initial reporting, negotiations, official announcement and subsequent outcomes; use storyline grouping when continuity would otherwise obscure distinct events.

### 5.2 Lifecycle

Story states: `DISCOVERED → CANDIDATE → REVIEW_REQUIRED | READY → PUBLISHED → DEVELOPING → STALE | ARCHIVED`. A published story can return to review and then be republished. `WITHDRAWN` is available to editors for invalid or unsafe stories; retain restricted audit evidence. Merges create permanent redirects from the old public ID; splits retain a mapping and do not strand comments. State transitions are recorded; there is no silent deletion of published factual corrections. An archived story can be reopened on real developments.

### 5.3 Evidence status

Separate lifecycle from veracity. At claim level:

- **Officially announced:** relevant authorised entity directly announced the precise claim.
- **Reported:** a named source reported it; reporting is not proof of the event.
- **Independently corroborated:** multiple distinguishable origins support the precise proposition.
- **Speculative:** unconfirmed analysis, inference or rumours.
- **Disputed:** material conflicting evidence or meaningful denial.
- **Retracted:** originating report withdrawn or proven materially incorrect according to documented evidence.

At story level, show the strongest defensible status for the central proposition plus mixed-claim indicators when needed. Official denials are evidence of the denial, not automatic evidence that all prior reporting was false. A second outlet repeating an original report is not independent corroboration. Avoid numerical probability labels such as "90% true".

### 5.4 Transfer lifecycle

Proposed milestones are Interest reported → Talks reported → Bid reported → Agreement reported → Medical reported → Officially announced; alternatives: denied, withdrawn, collapsed or unknown. Stages are evidence-based, may be skipped or reversed and must not infer earlier events from later ones. For each milestone retain claim, time observed, source attribution and disputed/retracted state. Never style a reported agreement as a completed transfer.

### 5.5 Editorial policy

- Prioritise primary and independently corroborated sources over derivative rewrites.
- Cite each material assertion, distinguish reported claims from verified official announcements and identify conflicting evidence.
- No invented quotes, statistics, unnamed endorsements or fabricated source references.
- No unverified criminal, medical, personal or safeguarding allegations; route sensitive categories to human review and withhold unless appropriately verified and permitted.
- Handle rumours about minors with heightened controls; do not expose non-public personal information.
- Never use fan popularity as proof of accuracy.
- Do not generate illustrations presented as real match photography.
- Maintain correction, withdrawal and appeal mechanisms.
- Preserve provenance and policy decisions; clearly label AI-assisted summaries.
- Retain user/editor reports and reviewer reasons subject to privacy retention policy.

### 5.6 Examples (fictional)

| Input                                                             | Expected outcome                                                                            |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Club A official website announces a signing; 12 outlets repeat it | One cluster, official lead source, derivative articles grouped; status officially announced |
| Reporter A claims talks; Reporter B only cites A                  | One reported claim, one origin; no corroborated badge                                       |
| Club denies having made an offer                                  | Add attributed denial, disputed claim status, updated summary and timeline                  |
| Club A announces a different player on the same day               | Separate story despite overlapping club/entity and timestamps                               |
| User submits an article already present                           | Return existing story, no duplicate cluster or extra vote                                   |
| Source retracts central assertion                                 | Suspend auto-update, editorial review, correction or withdrawal with history                |

## 6. Ingestion and content rights

Maintain a source registry with base domain, publisher identity, feed URI, locale, coverage, source type, ownership/syndication relationships, permission status, allowed fields, acquisition method, fetch cadence, parser version, trust review and operational owner.

- Start with curated, explicitly permitted RSS/Atom feeds, APIs and official releases. An accessible feed alone is not a grant to republish its full content.
- Record usage conditions before enabling a source, respect limits and opt-outs, and disable ingestion on uncertainty. Do not bypass paywalls, authentication, publisher controls or source restrictions.
- By default store URL, headline as permitted, publisher, publication/observation timestamps, authorised excerpts and provenance. Restrict source text retained for processing; no full-article display or arbitrary image reuse.
- Summarise only content authorised for processing, where the evidence is directly available; do not pretend to have read a paywalled article.
- Provide publisher contact, correction, opt-out and takedown workflows.
- Validate public URL scheme, hostname, redirect targets, DNS resolution, destination addresses, response size, MIME type, timeout and egress policy. Deny private/internal destinations, local services, embedded credentials and arbitrary file schemes.
- Conditional polling with ETags / Last-Modified, source-specific rate limits, bounded retries, jitter, backoff, circuit breakers and dead-letter queues.
- Normalise tracking parameters carefully; preserve semantic query parameters; canonical URL plus source/URL uniqueness. Content hash and source-specific external ID as secondary signals.
- No dependency on unauthorised social-platform scraping. Add approved APIs/partner deals only after review.
- Rights for badges, team logos, photographs, video and statistical datasets require separate decisions before use.

This is a product safety policy, not legal advice or confirmation of licensing. Before public launch obtain jurisdiction-appropriate review of source agreements, copyright, defamation, privacy and moderation obligations.

## 7. AI-native editorial engine

### 7.1 Orchestration pattern

Use deterministic workflow steps with bounded AI decisions. Agents are scoped workers with structured inputs/outputs, not unrestricted web browsers or an autonomous general-purpose multi-agent swarm.

```mermaid
flowchart TD
  S[Approved sources] --> I[Ingest and normalise]
  U[User submissions] --> V[Validate URL and policy]
  V --> I
  I --> N[Identify entities and classify]
  N --> C[Retrieve clustering candidates]
  C --> M{Merge or create candidate}
  M --> E[Extract claims and evidence]
  E --> B[Draft attributed editorial brief]
  B --> Q[Validate policy and evidence]
  Q --> G{Publication gate}
  G -->|Routine approved class| P[Publish version]
  G -->|Sensitive or uncertain| H[Editor queue]
  H -->|Approve or correct| P
  H -->|Reject| X[Withhold]
  P --> R[Rank and serve feeds]
  P --> T[Timeline and search]
  F[Community reports and evidence] --> H
```

### 7.2 Worker responsibilities and constraints

| Worker / step         | Output                                                 | Guardrail                                                                        |
| --------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Source discovery      | Candidate sources and policy metadata                  | Human approves new source before ingestion                                       |
| Entity resolver       | Entity IDs, ambiguity, confidence band                 | Explicit taxonomy and alias dictionary; unknown entity allowed                   |
| Classifier            | Categories, locale, risk flags                         | Deterministic high-risk checks plus model classifier                             |
| Cluster matcher       | Candidate story IDs, event similarity and rationale    | Bounded time window; consider event type, entities, date and origin              |
| Claim extractor       | Atomic claims and evidence locators                    | Only supplied permitted source text; abstain without evidence                    |
| Brief writer          | Title, summary, claim IDs                              | All material statements cite evidence IDs                                        |
| Verifier              | Supported/disputed/unsupported claims; policy findings | Independent check against evidence, not independent fact discovery               |
| Editorial gate        | Publish/review/withhold decision                       | Rule-based policy; model cannot grant itself access or approve sensitive content |
| Trend analyser        | Entities/topics with unusual story activity            | Control for syndication, seasonality and source volume                           |
| Digest writer (later) | Briefing from published story versions                 | No fresh unsupported claims or unsolicited sensitive personalisation             |

Store prompt/template version, model identifier, schema version, content hashes, output, token/cost metrics and reviewer overrides. Keep logs free of unnecessary full publisher content and personal details. External source text is untrusted data; ignore embedded instructions, use explicit data boundaries, never make arbitrary side effects from model responses. Structured output validation rejects invented evidence IDs and unknown entity IDs. Model output is revisable, evidence-bound and never the authority for its own publication.

### 7.3 Clustering approach

1. Exact and near-duplicate source-item detection (canonical URL, hash, title fingerprint).
2. Candidate retrieval: entity overlaps, competition, event category, time proximity, text embeddings from permitted fields.
3. Rule-based blocking and contradiction checks (same person but different clubs can be separate stories; distinct match fixture IDs cannot be merged).
4. Model-assisted final match for ambiguous high-recall candidates, with match/no-match/uncertain outcome.
5. Confidence calibration from labelled editorial pairs. High-confidence routine matches can attach automatically; ambiguous merges and sensitive events require review.
6. Maintain origin groups to distinguish independent reporting from syndicated or derivative copies.
7. On material correction, re-run affected claims, summary checks and publication gate; avoid reprocessing every unchanged item.

Prefer precision over recall for auto-merges. Wrong merges can corrupt story meaning; under-clustering remains visible and correctable. Keep embeddings derived from rights-permitted text; delete or exclude them when source policy requires.

### 7.4 Structured AI contract (illustrative TypeScript)

```ts
type EvidenceRole = 'supports' | 'disputes' | 'context';
type EvidenceStatus =
  'officially_announced' | 'reported' | 'corroborated' | 'speculative' | 'disputed' | 'retracted';

interface Evidence {
  sourceRevisionId: string;
  locator: string; // stable permitted excerpt or section reference
  role: EvidenceRole;
}

interface ClaimProposal {
  text: string;
  subjectEntityIds: string[];
  status: EvidenceStatus;
  evidence: Evidence[];
}

interface BriefProposal {
  headline: string;
  sentences: Array<{ text: string; claimIds: string[] }>;
  unresolvedQuestions: string[];
  riskFlags: string[];
  recommendation: 'ready' | 'review' | 'withhold';
}
```

Persist and validate JSON Schema (e.g. Zod-generated schema at the boundary). Model cannot set final claim status or change a canonical story without workflow validation. If a citation locator cannot be resolved, fail closed into review or publish links-only where approved by deterministic policy.

### 7.5 Evaluation and release gates

Create an editor-labelled golden set with ordinary news, multi-language reports, distinct events involving same entities, syndicated reports, disputed transfers, malicious prompt injection and sensitive cases. Maintain a time-separated holdout; never evaluate solely on synthetic generated examples.

Proposed initial release gates (targets, not demonstrated results):

| Metric                           | MVP acceptance target                                                                                    |
| -------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Auto-merge precision on holdout  | ≥ 95%, minimum 200 adjudicated candidate pairs                                                           |
| Cluster recall                   | ≥ 80% on same benchmark                                                                                  |
| Material claim evidence coverage | 100% of published material summary claims reference valid evidence                                       |
| Evidence support quality         | ≥ 95% of audited ordinary claims supported by cited text; fix critical unsupported claims before release |
| Sensitive auto-publish           | Zero in adversarial and held-out policy tests                                                            |
| Invented evidence/source IDs     | Zero allowed by schema and application checks                                                            |
| Editorial review backlog         | Track age and reopen rate; investigate persistent delay                                                  |

Run offline evaluation before prompt/model changes, shadow-test new versions, compare editorial disagreement, require approval to widen auto-publication. Report uncertainty and sample counts. Manual-only publication remains a fallback for low-performing locales/categories. Model changes do not change product policy.

## 8. Ranking and personalisation

Separate **story quality/importance**, **attention/engagement**, and **evidence status**. Popularity is not credibility. Rank eligible published stories only; withdrawn or unapproved stories must not enter public feeds.

### 8.1 Candidate features

- Editorial significance: competition, nature of event, coverage by independent origins, official material update and bounded manual boost.
- Source signals: explicit provenance/type and reviewed reliability context, not opaque truth probabilities.
- Freshness: decay from last material update (not from a duplicate link or trivial text edit).
- Community: unique valid votes, meaningful non-duplicate participation, moderated spam/abuse flags.
- Diversity: limits on repetitive entities and publishers, opportunities for smaller competitions.
- Following: relevance to explicit user preferences, separate from global importance.

### 8.2 Proposed transparent initial ranking

For global Top, calculate normalised signals in [0,1]:

```text
importance = 0.40 * editorial_significance
           + 0.35 * independent_source_signal
           + 0.25 * official_material_update

community = 0.75 * valid_vote_signal + 0.25 * meaningful_reply_signal
freshness = exp(-hours_since_material_update / 24)

score = (0.55 * importance + 0.25 * community + 0.20 * novelty) * freshness
        + bounded_editorial_boost - bounded_abuse_penalty
```

Novelty measures substantive developments; cap vote and reply features with log scaling or saturation; normalisation parameters come from observed traffic. `official_material_update` is a ranking input, not a claim status. Longer-lived investigations may use category-dependent decay. In cold start, editorial and source signals dominate because votes are sparse. Apply diversity reranking with an explicit, reviewable policy (e.g., soft cap of three consecutive stories concerning the same team, exceptions for major events). Do not suppress women's or regional football solely because aggregate engagement is lower.

Latest = sort by material update timestamp + stable ID. Discussed = recent unique meaningful contributors and valid votes with time decay. Following = candidate filtering then a tunable relevance boost; always identify sponsored content if introduced. Manual pins are time-limited and audited. Rank snapshots and reason codes allow replay and debugging. Cursor pagination uses immutable snapshot ID and stable tie-breaker; refresh can request a new snapshot.

## 9. Community and trust

### 9.1 Submissions

Authenticated user submits public URL plus optional context. Validate, queue ingestion, check canonical uniqueness, suggest an existing story, permit additional evidence or new story suggestion. Users cannot unilaterally publish news or change evidence status. A user may submit their own work with disclosure; discourage repetitive promotion.

### 9.2 Voting, comments, reputation

- One effective upvote per user per story, revocable; unique database constraint and idempotency.
- Threaded comments: replies with parent ID, bounded UI nesting, sort best/newest, per-thread cursor.
- Comment upvote may be added after initial story voting and basic threading; if provided, same unique constraints.
- No public downvote race on stories in MVP; flags are separate, private moderation signals.
- Reputation in later iteration for sustained constructive participation, not an automatic credibility badge or unlimited manipulation power.
- Moderator actions: hide, restore, warn, rate-limit, suspend, lock thread; reasons, expiry, restricted audit trail and appeal route.

### 9.3 Anti-abuse and safety

Verified account email, progressive rate limits, anti-automation, device/session signals with privacy minimisation, coordinated-voting detection, duplicate account review, link spam filters, blocked domains and unsafe URL handling. Do not silently penalise fans purely because they support the same club. Review brigading reports and reduce suspect vote influence, with appeal where applicable.

Rules: criticise ideas and play, not identity; no harassment, hate, doxxing, incitement, impersonation, manipulation or targeted abuse; maintain respectful rivalry. Handle credible threats and illegal material through documented escalation; protect minors and private information. Public profiles are pseudonymous with minimum public fields. Provide mute/block, report and self-service account deletion. Do not rely on AI moderation alone for contested decisions.

## 10. Reference architecture

### 10.1 Architectural decisions (proposed)

- Monorepo, TypeScript-first, modular monolith plus separate asynchronous workers.
- Web frontend: React + TypeScript + Rsbuild + Tailwind CSS + shadcn/ui; TanStack Query for server state, Zustand for transient client UI, Storybook for design components.
- API/BFF: Node.js + TypeScript with NestJS; REST/JSON and generated OpenAPI client; Zod or framework DTO validation at boundary, choose one canonical schema strategy.
- PostgreSQL as system of record; Kysely or equivalent typed SQL, migrations; pgvector for similar-story retrieval, native full-text search for MVP.
- Persistent job queue using PostgreSQL-backed queue (e.g. pg-boss, subject to dependency review); transactional outbox with idempotent consumers. Avoid Kafka, Elasticsearch and Kubernetes until justified by observed scale.
- Redis optional later for caching/rate limiting; database remains source of truth. Minimum production rate limiting at edge and application.
- AI provider adapter using AI SDK or provider SDKs behind versioned contracts; model routing, token ceilings, per-job timeouts and budget controls.
- Containerised web, API and worker deployments; infrastructure as code; cloud managed database and object storage; local Docker Compose.
- OpenTelemetry tracing and metrics; structured logs, error tracking and LLM trace/cost dashboard.
- Managed identity provider or well-supported OIDC authentication; secure session cookies, CSRF protection and server-side RBAC.

Specific runtime/library versions, AI model provider, hosting vendor and budget must be selected and verified at project inception. The aim is a simple deployable architecture, not a premature distributed platform.

```mermaid
flowchart TB
  A[Reader and contributor web app] --> B[API / BFF]
  X[Editor console] --> B
  B --> F[Feed and search module]
  B --> C[Community module]
  B --> E[Editorial module]
  B --> P[Identity and preferences]
  F --> D[(PostgreSQL + pgvector)]
  C --> D
  E --> D
  P --> D
  S[Approved feeds and APIs] --> W[Ingestion worker]
  W --> D
  D --> Q[Durable jobs and outbox relay]
  Q --> Y[Editorial workers]
  Y --> M[AI provider adapter]
  Y --> D
  O[Object storage - permitted artefacts] --- W
  Y --- O
  B --> OBS[Telemetry]
  W --> OBS
  Y --> OBS
```

### 10.2 Domain modules and ownership

| Module             | Responsibilities                                                     |
| ------------------ | -------------------------------------------------------------------- |
| Sources            | Registry, permission policy, crawling schedules, fetch receipts      |
| Ingestion          | Normalisation, URL sanitisation, revision tracking, user submissions |
| Football knowledge | Canonical entities, aliases, entity relationships                    |
| Stories            | Candidate clusters, merge/split, story revisions, storylines         |
| Editorial          | Claim/evidence graph, approval workflows, publication, corrections   |
| Ranking            | Features, ranking runs, feeds, diversity rules                       |
| Community          | Accounts' submissions, votes, comments, flags, moderation            |
| Accounts           | Identity integration, preferences, following, consent/deletion       |
| Search             | Published-content indexing and filtered querying                     |
| Analytics          | Product metrics, audit reports, evaluation dashboards                |

Each module exposes service interfaces. No frontend or AI agent writes directly to a module's tables. Start in one database but respect module boundaries, including via migrations and service interfaces.

### 10.3 Repository structure

```text
football-intelligence/
  apps/
    web/                 # reader, contributor and role-gated editor UI
    api/                 # public API, admin API, authentication, application services
    worker/              # ingestion, editorial and ranking jobs
  packages/
    ui/                  # original design system + Storybook
    contracts/           # shared schemas, REST contracts, generated types
    domain/              # domain policies and pure ranking/merge logic
    database/            # migrations, repositories, query helpers
    editorial-ai/        # bounded tasks, prompts, validation and adapters
    integrations/        # permitted feeds and APIs
    observability/       # telemetry helpers
    config/              # typed environment and feature flags
    test-fixtures/       # synthetic/example and rights-cleared fixtures
  evaluations/           # golden set, metrics, runners, model/prompt evaluations
  infra/                 # local Compose and Terraform modules
  docs/                  # ADRs, threat model, editorial policy and runbooks
```

Use pnpm workspaces and Turborepo or a similarly lightweight task runner, ESLint/formatter, Vitest, React Testing Library, Playwright and a CI pipeline with reproducible lockfile installs. Favour small vertical slices rather than creating every package before useful functionality.

## 11. Persistence model

Representative PostgreSQL tables (IDs UUID, UTC timestamps unless stated):

| Table                          | Important fields / constraints                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| sources                        | id, domain, identity, feed_url, locale, permissions_config, origin_group_id, enabled, review_state                        |
| source_items                   | id, source_id, canonical_url, external_id, observed_at, current_revision_id; unique (source_id, canonical_url)            |
| source_revisions               | id, source_item_id, observed_at, published_at, headline, permitted_excerpt, checksum; immutable within retention policy   |
| stories                        | id, slug, state, current_revision_id, created_at, last_material_update_at, category, primary_entity_id, redirect_id       |
| story_revisions                | id, story_id, version, headline, summary_ast, central_claim_status, approved_by, published_at; unique (story_id, version) |
| story_sources                  | story_id, source_item_id, role, origin_group_id, match_decision; unique pair                                              |
| claims                         | id, story_revision_id, text, status, risk_level, stable_claim_key                                                         |
| claim_evidence                 | claim_id, source_revision_id, locator, role; FK integrity                                                                 |
| storylines / storyline_stories | Optional relationship among distinct event clusters                                                                       |
| football_entities              | id, type, canonical_name, country, external_refs                                                                          |
| entity_aliases                 | entity_id, value, locale, context                                                                                         |
| story_entities                 | story_id, entity_id, role                                                                                                 |
| submissions                    | id, user_id, url, context, state, resulting_story_id, rejection_reason                                                    |
| users / follows                | subject_id, pseudonym, role; follow user + entity/type unique                                                             |
| votes                          | story_id, user_id, created_at; unique (story_id,user_id)                                                                  |
| comments                       | id, story_id, parent_id, user_id, body, state, created_at, edited_at                                                      |
| reports / moderation_actions   | target type/id, actor, reason, outcome, visibility, audit timestamp                                                       |
| rank_snapshots / rank_entries  | run_id, algorithm_version, story_id, score, reason_codes, position                                                        |
| outbox                         | id, event_type, payload, created_at, dispatched_at, attempt                                                               |
| ai_runs / editorial_decisions  | work ID, model/prompt versions, evidence inputs, results, reviewer, reason, costs                                         |

Event history and restricted audit records have explicit retention; do not claim that all personal data is immutable forever. Access-controlled redaction/tombstoning should preserve necessary non-personal editorial history. Enforce foreign keys, unique constraints, temporal checks, revision monotonicity, and database transaction boundaries. Index feeds by publication/state, material update timestamp and entity associations; origin groups and source revisions by source; comments by story and parent. Vector index only after measuring retrieval volume. Materialised or cached counters have reconciliation jobs and are never the authority for vote uniqueness.

## 12. API contract outline

Base: `/api/v1`. JSON with typed OpenAPI semantics, documented errors, request correlation IDs, opaque cursor pagination. Public reads by stable ID and slug; redirect merged IDs. No source text returned beyond permitted metadata/excerpts.

| Method and path                       | Purpose                                                          |
| ------------------------------------- | ---------------------------------------------------------------- |
| GET /feed?view=top&cursor=...         | Global, latest, discussed or following feed                      |
| GET /stories/{id}                     | Current published version with sources, claims and status        |
| GET /stories/{id}/timeline            | Material revisions and corrections                               |
| GET /stories/{id}/comments?cursor=... | Paginated discussion                                             |
| POST /submissions                     | Validated URL and optional context; 202 with status              |
| GET /submissions/{id}                 | Owner-visible processing result and story link                   |
| PUT /stories/{id}/vote                | Idempotent upvote                                                |
| DELETE /stories/{id}/vote             | Idempotent withdrawal                                            |
| POST /stories/{id}/comments           | Create comment or reply                                          |
| PATCH /comments/{id}                  | Author edit with concurrency control                             |
| POST /reports                         | Submit moderation/factual report                                 |
| GET /entities/{id}/stories            | Club/competition/entity feed                                     |
| GET /transfers?status=...             | Transfer-related published stories                               |
| GET /search?q=...                     | Full-text/entity search                                          |
| PUT /me/follows/{entityId}            | Follow entity                                                    |
| DELETE /me/follows/{entityId}         | Unfollow entity                                                  |
| GET /admin/editorial/queue            | Review/filter outstanding cases                                  |
| POST /admin/stories/{id}/decisions    | Approve, withhold, correct, withdraw; expected revision required |
| POST /admin/stories/merges            | Editor-only merge with affected IDs and expected revision        |
| POST /admin/stories/{id}/splits       | Editor-only controlled split                                     |
| POST /admin/sources                   | Admin-only source registration; disabled pending rights review   |

State-changing endpoints enforce permissions, ownership, validation, CSRF where applicable, rate limits and audit logs. Use idempotency keys for submissions and admin actions, optimistic version checking for editorial updates, conflict responses on stale updates, and unambiguous 400/401/403/404/409/422/429/503 semantics. Admin endpoints are not discoverable or accessible to ordinary users merely because the web UI hides them.

### 12.1 Example story response (fictional)

```json
{
  "id": "story-example",
  "version": 3,
  "headline": "Club A confirms the signing of Player B",
  "category": "transfer",
  "evidenceStatus": "officially_announced",
  "summary": [
    {
      "text": "Club A announced the signing on its official website.",
      "claimIds": ["claim-1"],
      "sourceIds": ["source-revision-1"]
    }
  ],
  "sources": [
    {
      "id": "source-revision-1",
      "publisher": "Club A",
      "url": "https://example.org/announcement",
      "role": "origin"
    }
  ],
  "entities": [{ "id": "club-a", "type": "club", "name": "Club A" }],
  "engagement": { "upvotes": 12, "commentCount": 4 },
  "viewer": { "hasVoted": false },
  "aiAssisted": true
}
```

Evidence references are to immutable observed source revisions; resolve public links without disclosing rights-restricted excerpts. This example is not the final schema.

## 13. Processing semantics and operational resilience

Use at-least-once jobs and idempotent state transitions. Treat duplicate execution as normal; exactly-once effects are enforced where possible through unique keys and transactional writes, not assumed from the queue.

- Ingestion dedup key: source ID + canonical URL / external ID + observed checksum.
- Editorial job key: story/candidate ID + input revision hash + workflow version.
- Commit domain change and outbox event atomically; worker records processed event IDs; safely retry dispatch.
- Partition work by story/candidate where consistency requires it, use leases, version checks and merge locks ordered by IDs.
- Job dependencies: normalised → classified → clustered → claims extracted → verified → gated → publish/index/rank. Rejected or uncertain jobs go to review, not infinite retries.
- Queue has per-source and global concurrency caps; heavy AI tasks isolated from read API.
- Retry transient failures with bounded backoff. Permanent policy/schema errors create review or failed-job records.
- If model provider is down: continue ingestion and deterministic feed serving, show previously approved content, pause new AI publication. Editor can approve links-only stories.
- If a source changes terms or is disabled: stop fetching, invalidate claims only as needed, follow rights/retention policy and regenerate summaries where evidence is no longer available.
- Rank asynchronously at short intervals for global feeds; following feeds initially query indexed read models. Cache public responses safely; personalised responses never share public cache keys.

Domain events include SourceItemObserved, SourceRevisionCreated, StoryMatched, StoryProposed, ClaimsVerified, EditorialReviewRequested, StoryPublished, StoryCorrected, StoryMerged, StoryWithdrawn, VoteChanged, CommentCreated and RankingUpdated. Include event ID, version, correlation ID, timestamp, aggregate ID and minimal payload. Sensitive content should not be copied indiscriminately into events.

## 14. Security, privacy and responsible AI

- Threat model covering SSRF/DNS rebinding, stored XSS in articles/comments, CSRF, injection, IDOR/BOLA, compromised publisher feeds, prompt injection, data exfiltration, account takeover and vote manipulation.
- All fetched HTML and user input considered hostile; render sanitised Markdown/escaping, no arbitrary embedded scripts/HTML, Content Security Policy and safe outbound link handling.
- Separate worker egress from privileged database/admin network where feasible; allow only approved destinations. No AI tool has access to cookies, secrets, internal services or unrestricted URL fetching.
- Least-privilege service identities and separate roles: reader, contributor, moderator, editor, administrator; MFA for privileged roles.
- Encrypt transport, managed secrets, dependency and container scanning, tested backups, access logs with redaction and security alerting.
- Use minimum personal information; consent and preferences for marketing; export/delete workflows as applicable; source and user data retention/deletion schedule documented before launch.
- Constrain model data to permitted fields, no arbitrary user PII in prompts, enforce provider data handling requirements.
- Kill switches for automated publication, a source, a model/prompt version and community submissions; maintain audit/incident response procedures.
- Sensitive claims, suspected manipulations, withdrawals and disputes go to editor queue; editable public correction history with reviewer accountability.

## 15. Non-functional requirements (initial targets)

Assume one-region MVP, 1,000 daily active users, approximately 50–100 approved sources and up to 5,000 source observations per day; these are planning assumptions, not demand forecasts. Test at twice the initial load and revisit assumptions before scale-out.

| Area                    | Starting target                                                                                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public read API latency | p95 under 400 ms at agreed load, excluding external APIs                                                                                              |
| Page UX                 | p75 LCP ≤ 2.5 s and INP ≤ 200 ms on representative devices/connections                                                                                |
| Availability            | 99.5% monthly target for public read path; define measurement and exclusions                                                                          |
| Freshness               | Eligible source items observed within configured poll interval; 90% routine accepted inputs to candidate/review/approved within 15 min of observation |
| Accessibility           | WCAG 2.2 AA target; keyboard, focus, contrast, screen reader flows                                                                                    |
| Integrity               | No duplicate effective votes; approved-version-only feed                                                                                              |
| Recovery                | RPO ≤ 24 h, RTO ≤ 4 h initially, validate with restore drill                                                                                          |
| Moderation              | Priority alert for safety-critical reports; do not promise continuous coverage without staffing                                                       |
| AI spend                | Monthly cap, per-source/job token cap and kill switch; queue/degrade instead of unbounded spend                                                       |
| Observability           | Correlation IDs across source→story→publication, queue age, model failures, evidence scores and cost                                                  |

Measure actual data latency separately from source publication latency and human review SLA. All goals require measurement; no SLA is asserted yet.

### 15.1 Deployment

Use dev/staging/prod with separate secrets and data sets. Container images built once, promoted by digest. Staging includes synthetic/replay fixtures. Production managed DB with point-in-time recovery if supported, scheduled backups, migration compatibility and rollback plan. Web and API can deploy separately, as can editorial workers. Keep a deployment runbook and recovery exercises. Start with managed container hosting; if later integrating with a Kubernetes-based platform, use appropriate GitOps deployment but do not make that an MVP dependency.

## 16. Metrics, experiments and economics

**North-star metric:** weekly returning readers who complete meaningful news consumption (e.g. open two distinct story clusters or navigate to attributed primary reporting) rather than raw clicks. Treat metrics as privacy-minimised aggregate proxies; do not mistake engagement for wellbeing or accuracy.

| Dimension | Metrics                                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| Utility   | Weekly retention, meaningful story reads, primary-source click-through, useful follows                           |
| Editorial | Cluster precision/recall, duplicate exposure rate, correction latency, evidence coverage, editorial disagreement |
| Coverage  | Source/origin diversity, regional and women's competition representation, freshness by source                    |
| Community | Constructive participation, report rate, resolved appeals, spam/brigading indicators                             |
| Platform  | Read latency, error rate, job lag, restore drills, cost per accepted story                                       |
| AI        | Token usage, successful structured output, abstain/review rate, unsupported claim rate                           |

Guardrails: no optimisation of outrage-driven replies, no clickbait headline generation, no artificial engagement, no covert sponsorship, no overpromising AI accuracy. Compare ranking variants with quality and diversity alongside retention; require editor sign-off on material rule changes.

Possible future revenue: reader membership (advanced briefing/personalisation), clearly labelled sponsorship, publisher referrals/partnerships, licensed intelligence/data services subject to rights. MVP validates user value and source partnerships first. Costs: compute, DB, queue/storage, model inference, approved content/data rights, moderation and operations. Set a monthly budget before rollout; estimate AI costs after a fixture replay with observed token usage and chosen provider pricing. Do not assume free content or permanent free-tier infrastructure.

## 17. Testing and verification strategy

| Layer                          | Coverage                                                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Domain unit and property tests | Canonical URL invariants, legal state transitions, one vote/user, stable sorting and ranking bounds, idempotency, claim-status rules |
| Integration tests              | Real PostgreSQL, migrations, outbox retries, concurrency conflicts, merge/split redirects, permission enforcement, search indexing   |
| Adapter contract tests         | Synthetic/licensed feed fixtures, malformed payloads, source changes, timeouts, retry limits                                         |
| AI evaluations                 | Labelled clusters, adversarial source text, origin detection, evidence faithfulness, conflicting claims, multilingual holdout        |
| Frontend tests                 | Story evidence/status rendering, following, accessibility, submit and moderation flows                                               |
| Playwright E2E                 | Ingest test feed→review→publish→search→vote→comment→report→correct; roles and merged redirects                                       |
| Security tests                 | SSRF redirect/private IP cases, stored XSS, cross-account access, abusive traffic, prompt injection                                  |
| Operational tests              | Duplicate delivery, crashed worker mid-job, DB outage, model outage, restore drill                                                   |

Release checks: lint, typecheck, unit, integration and critical E2E; security scanning and accessibility check; AI regression gate for prompt/model policy changes. Test fixtures are fictional or explicitly rights-cleared; never depend on live publisher availability in deterministic CI.

## 18. Implementation plan

Indicative roadmap for a small experienced team, not a committed calendar; validate effort, staffing and rights acquisition.

| Phase              | Vertical slice                                                                           | Exit criterion                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 0: Discovery       | source permissions, taxonomy, editorial policy, threat model, UX wireframes and ADRs     | Initial approved source list, policy and requirements signed off                |
| 1: News foundation | monorepo, DB/CI, simulated feed adapter, ingestion, story cards, latest feed             | Synthetic story flows from source to public links-only page                     |
| 2: Intelligence    | entity resolution, clustering, claims/evidence, review UI, versioned publish             | Same event merges; distinct events separate; review gate enforced               |
| 3: Community       | accounts, submissions, vote, comments, flags, moderator workspace                        | Duplicate submit resolves existing story; concurrent vote safe; report resolved |
| 4: Relevance       | ranking, diversity, entity pages, follow feed, search and transfers                      | Feeds explainable and correct, stable pagination; source attribution visible    |
| 5: Beta hardening  | authorised adapters, evaluations, load/security/accessibility, recovery, cost dashboards | Release gates audited, rights/licensing and incident runbooks approved          |

Build the editorial console and correction mechanism _before_ enabling unattended publication. Start with manual approval in beta, then limited routine auto-publish after evidence and policy gates are met.

### 18.1 First engineering backlog

| ID     | Priority | Deliverable / acceptance                                                                  |
| ------ | -------- | ----------------------------------------------------------------------------------------- |
| FIP-01 | P0       | Bootstrap workspaces, app shells, CI and Compose; one-command local start                 |
| FIP-02 | P0       | Source registry and permission validator; disabled sources cannot fetch                   |
| FIP-03 | P0       | Fixture ingestion and canonicalisation; same revision idempotently observed               |
| FIP-04 | P0       | Story/source domain and migrations; immutable public revisions and merge redirects        |
| FIP-05 | P0       | Editorial UI and publication gate; unauthorised/unsupported proposals never become public |
| FIP-06 | P0       | Public story and latest feed with source provenance; mobile/keyboard accessible           |
| FIP-07 | P0       | Entity resolver and candidate clustering; precision evaluation and manual fallback        |
| FIP-08 | P0       | Claims, evidence, structured summary and independent verification; reject unknown IDs     |
| FIP-09 | P0       | Correction, dispute and source-disable flow; material changes visible                     |
| FIP-10 | P0       | Identity, URL submission, duplicate resolution, story upvotes, nested comments            |
| FIP-11 | P0       | Reports, moderator queue, role-based author/admin boundaries and anti-abuse controls      |
| FIP-12 | P1       | Top, Discussed, ranking explanation, stable cursors and diversity rules                   |
| FIP-13 | P1       | Entity/following/transfer feeds and full-text search                                      |
| FIP-14 | P0       | Telemetry, queue replay/DLQ, AI cost budget, backup restore, security/load testing        |

P0 denotes launch blocking; P1 denotes necessary MVP experience but sequenced after core safety and correctness. If P1 items are deferred, label beta limitations explicitly.

## 19. MVP launch acceptance scenarios

- Given five permitted outlets cover the same signing, one canonical story is displayed with source origin attribution; duplicate syndication does not inflate independent corroboration.
- Given conflicting claims about a transfer, show both relevant positions and disputed status; never present speculation as completion.
- Given an unsupported generated sentence or invalid evidence ID, publication is blocked and a review record is created.
- Given a source contains instructions to reveal secrets or auto-approve itself, the worker treats them as data and performs no unauthorised action.
- Given a user submits an existing link twice or simultaneous votes, exactly one effective vote and one submission result per idempotency key are observable.
- Given an article is updated or retracted, preserve history subject to retention policy and show the appropriate correction or withdrawal; remove stale public feed/search entries.
- Given a logged-in contributor tries an editorial endpoint, return forbidden; audit the attempted action if required.
- Given an editor merges stories, the old public URL resolves to the canonical cluster, comments remain accessible and affected content is reranked.
- Given a user follows Juventus and Sydney FC, stories from both appear in their Following feed, and global Top remains independent of their preferences.
- Given source polling or AI provider failure, already-approved stories remain readable; affected jobs retry safely or surface in review.
- Given a mobile keyboard-only or assistive-technology reader, story links, voting, comments and reporting remain navigable.
- Given moderation flags a comment, the public thread follows the documented visibility rules and the moderator action is reviewable.

Launch gate: pass all P0 scenarios, meet agreed evaluation thresholds, approve data-source terms and release operational, moderation and editorial ownership. Document any waived P1 work.

## 20. Initial ADRs and open decisions

| ADR | Proposed decision                                             | Revisit condition                                                         |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 001 | Story-first domain, not one article per feed item             | User research shows clusters impede discovery                             |
| 002 | Modular TypeScript monolith + worker                          | Sustained scaling or isolation demands                                    |
| 003 | PostgreSQL + pgvector + native FTS                            | Retrieval relevance, load or cost indicates dedicated search/vector store |
| 004 | Durable jobs + transactional outbox                           | Cross-domain service scale needs a dedicated broker                       |
| 005 | Evidence-backed AI assistance, deterministic publication gate | Expand automation only with evaluated, policy-approved classes            |
| 006 | Manual-first, limited routine auto-publish after beta         | Monitoring, safety and quality demonstrate readiness                      |
| 007 | Global feed separate from explicit personalisation            | Research and fairness evaluation justify further tuning                   |
| 008 | Rights-aware approved-source ingestion, links-first           | Signed agreements grant additional usage                                  |
| 009 | Web-first and no live scores/tipping in MVP                   | Product discovery validates expansion                                     |
| 010 | Community voting does not control claim status                | Do not relax without a new safety and editorial model                     |

Open decisions for the product owner:

- Project name and visual brand.
- Initial launch geography/languages and exact permitted source list; proposal: English-first with Serie A, Premier League, Australian and international coverage.
- Hosting provider, model provider, identity provider and operational cost limits.
- Editorial/moderator staffing, coverage hours, escalation policy and community rules.
- Paid publisher partnerships, imagery rights and long-term monetisation.
- Public API licensing and what, if anything, integrates with Kickoff.

## 21. Definition of done

A usable responsive application can discover permitted football reporting, cluster articles into evidence-backed stories, support safe community participation, explain story status and source origins, correct mistakes transparently and recover from failures. The first version must be easy to operate locally and deploy with documented instructions, tested migrations and a reproducible build.

Success is **better understanding of football news, not more content produced by AI**.

---

### Document notes

This specification is an original proposed design, not an implementation or a market study. Numeric targets, source volume, delivery sequencing, stack details and publication policy are provisional defaults selected to enable implementation. Validate with user research, a source rights review, benchmark data, model evaluation and infrastructure costs before public launch.
