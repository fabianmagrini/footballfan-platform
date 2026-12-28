# Launch acceptance

## RC-09a • Identity and browser isolation

Build with pnpm build and set TEST_DATABASE_URL to a disposable PostgreSQL 17 database. Run pnpm test:community, pnpm test:community:browser and pnpm test:editorial serially. Keep 3001 and 4173 free. Each browser receives an isolated schema and ephemeral signing keys. Chromium, Firefox and WebKit cover authenticated submission, voting, moderation, approval, correction, withdrawal and live reader updates. A community-only token fails editorial audience verification with 401. A verified editorial-audience contributor receives 403 even with MFA. Keep the separate audience boundary intact.

## RC-09b • Keyboard and accessibility

The mobile authenticated suites use a 320 CSS pixel viewport. Tab to the discussion, vote, submit a comment, expand the report, type private details and submit. Reverse-tab to sign out. Check visible focus, focus retention after voting, reflow and axe WCAG A/AA violations through 2.2 in contributor, moderator and editorial states. Do not attach authenticated DOM or tokens to reports. Use pnpm test:e2e for the public route matrix. Before launch manually check screen reader announcements, zoom and focus order with VoiceOver and NVDA. Record browser, device, build and findings privately.

## RC-09c • Merge and dispute handling

Apply migration 007 with pnpm db:migrate to the intended database before using this build. It extends the audit vocabulary and stores immutable links to the survivor revision. Provision the editor role with access to story_merges and rights to move comments and consolidate votes in addition to its existing grants. The reader needs SELECT on story_merges. Validate restricted roles in staging.

In Editorial review, inspect both stories, their sources and any correction history. Choose Merge duplicate on the redundant story, then the canonical live story and source role. Enter the private reason and confirm. Verify the survivor's evidence, discussion and both histories. A matching headline is only a hint. Use Already linked for a subset of existing evidence. An additional single reported source needs an explicit relationship. Check the original headlines before attributing a denial. If rights or evidence are missing, keep the input private. Resolve conflicts through editorial and moderation review. Never edit the audit tables to force a merge.

Only formerly published URLs redirect. Verify the old URL, a fresh Discussed feed and a previously open tab. Withdrawal or rights revocation must prevent reading the survivor through any alias. Rehearse backup and recovery before using permanent merges.

## RC-09d • Launch scenario matrix

Install the frozen lockfile and the three Playwright engines with `pnpm --filter @footballfan/web exec playwright install chromium firefox webkit --only-shell`. With the disposable TEST_DATABASE_URL set, run `pnpm check` then `pnpm test:acceptance`. The latter builds and runs the database, ingestion, AI, community, authenticated browser and public reader suites in sequence. CI runs these same checks as individual steps. Use the [specification](../../football-intelligence-platform-spec.md#19-mvp-launch-acceptance-scenarios) order when reviewing evidence.

| Scenario                   | Evidence and expected result                                                                                                                                                            |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Syndication             | test:ingestion exercises five permitted fictional outlets. Four repeats retain derivative attribution on one reported story. Domain candidate tests reject ambiguous matches.           |
| 2. Conflicting accounts    | test:ingestion attaches a sixth outlet's denial. Missing rights roll back the merge. App.test.tsx checks both cited positions and absence of a confirmation badge.                      |
| 3. Invalid proposal        | test:db verifies an invented citation yields a stored assessment, no output and no public story. Manual approval remains a separate review of the underlying source.                    |
| 4. Hostile input           | test:ingestion delivers instruction-like text to private review, withholds the proposal and checks that no editorial decision occurred.                                                 |
| 5. Duplicate actions       | test:community races equivalent URLs and ten vote requests. Key reuse with different input conflicts.                                                                                   |
| 6. Corrections and removal | test:editorial checks independent clients and recovery after a missed update. test:ingestion verifies revocation. Withdrawal returns 404. Search is deferred with P1.                   |
| 7. Contributor permissions | test:community and test:db check audience, role and denial of editorial writes.                                                                                                         |
| 8. Merge                   | test:db checks concurrency, audit, preserved replies, vote consolidation, Discussed ordering and removal. test:community:browser follows a former URL after an editor merges it.        |
| 9. Following               | FE-11 implements Following. test:community covers account isolation and Top independence. test:e2e covers guest preferences. Catalogue and account scope still need product acceptance. |
| 10. Failure isolation      | test:ingestion keeps published content readable during polling retries. test:db records adapter timeouts for review.                                                                    |
| 11. Accessible mobile use  | test:e2e and both authenticated suites exercise keyboard navigation, narrow layouts and automated checks. Human assistive technology review is outstanding.                             |
| 12. Moderation             | test:community proves ownership, stale decision handling, hidden parent visibility, reversals and immutable action history. Browser checks verify private reasons stay private.         |

Record the commit, workflow URL and results for each engine. Repeat checks with the release candidate in staging. Keep RC-10 adjudicated precision, recall and evidence quality, operational sign-off and manual accessibility verification open until independently evidenced. Passing synthetic scenarios alone does not authorise launch.
