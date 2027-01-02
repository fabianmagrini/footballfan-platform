# FootballFan · Direction D

Use A’s editorial hierarchy, B’s club shortcuts and C’s evidence labels. The [comparison](footballfan-concepts.html) remains an offline design reference.

## LOCAL-06 and LOCAL-07

The demo pins the server entry and both build directories at startup. An interrupted or replaced build returns 503 with restart instructions. Stop the old process before restarting. Use pnpm dev:demo for localhost HTTP. Where a browser rejects Secure cookies on HTTP use a trusted local certificate for localhost with FF_DEMO_CERT and FF_DEMO_KEY set to absolute PEM file paths outside the repository. Open https://localhost:3000/demo. No production cookie settings change. Never bypass certificate checks for real accounts.

HTTP reproduction with Playwright WebKit returned 200 at login, no cookies, then reader 401. Chromium and Firefox returned 201. All three returned 201 and loaded the feed over local HTTPS. Use HTTP/1.1 to preserve the literal Host gate. Hosted Safari remains unqualified.

## UX-01 through UX-07

Identity status reports separate participation, moderation and editorial capabilities. Each operation still requires its original server checks. A moderator or editor needs a new code for scoped access. Read-only members keep public discussion. An uncertain contribution retains its form and receipt key. A successful contribution followed by a failed refresh is acknowledged separately.

The staff timer uses the database ticket deadline. Visibility changes recalculate remaining time. Only the final minute and expiry are announced. A rejected code may be incorrect or reused. Request a fresh ticket after expiry. In the demo restart setup and sign in again with the same role. The replacement ticket supersedes the previous ticket. Keep operator recovery for ambiguous security changes.

## UX-08 through UX-16

Direction D uses a green masthead, serif lead, original ground illustration and compact evidence labels. Use a wrapping navigation bar to retain all five destinations with increased text size. A fixed bottom bar would compete with discussion controls. Top highlights the first ranked story. Top uses the existing domain ranking formula anchored to the newest visible material date. The initial significance signal favours competitions. Official updates and independent evidence also contribute. Raw votes and replies do not affect Top. Latest sorts by material time. Discussed keeps its abuse-aware order.

Use explicit entities for team coverage. A text match alone never subscribes a reader to a story. The local fixture adds both cup finalists, the cup and named transfer subjects. Re-seeding untouched single-entity fixtures creates a new revision and preserves earlier versions. Keep separate browser and account lists. Copy choices individually. Review unavailable choices before removal. All dates in story history use UTC.

## UX-17 through UX-21

Use comment counts to jump to Community. The signed-in participation exchange opens the current discussion. A reply quotes only visible parent text. Account security and site exit are in the footer. Closing a member account requires an active community proof and confirmation. Sign out of participation to continue reading.

Moderators compare reported and current text before choosing a content action. Account restrictions and appeals are separate. Editorial groups pending and live stories, previews public correction text and keeps private reasons in searchable audit history. Withdrawal removes a story from all public surfaces.

The first complete feed establishes a browser baseline. Later feeds compare revision and material time, retaining unread changes until opened. Only current results supply titles. Partial feeds never prune the baseline. Browser state is shared on this device. Storage denial disables the summary.

## UX-22 and UX-23 · Post-launch qualification

The owner deferred physical-device and assistive technology testing and the independent fan session until after launch. Both are low priority. Keep the automated regression checks active before and after launch.

Run pnpm test:e2e for Chromium, Firefox and WebKit. The fan suite attaches desktop and mobile captures, checks lead position, typography and masthead colour, jumps to discussion and checks enlarged search. Verify real iOS Safari with VoiceOver and Android Chrome with TalkBack separately. Record OS, browser version, input method, zoom, network, focus return, announcement quality and failures. Recheck with a delayed or dropped response.

Give an unfamiliar fan five minutes with fictional data, without hints. Ask them to identify confirmed and disputed news, follow Coast United, find the final change, explain why the loan is uncertain and reach discussion. Record completed tasks out of five, correct confidence explanations, missed updates, wrong turns and elapsed time. Never record secrets or identifying details. No participant results yet.

### Current verification

The isolated seed test checks both finalists, mute and major-only filtering. The Better Auth disposable PostgreSQL suite checks expiry, replacement and replay rejection. Playwright exercises a keyboard-operated comment retry after a lost response and an editor approval, correction, withdrawal and history cycle. The reader renders the competition panel only when an official competition story includes two clubs and a publishable summary. Initials are typographic identifiers. No external team artwork is loaded.

### Local repeatability

- Run node --test apps/web/scripts/build-guard.test.mjs for restart and denial. Run pnpm test:local with the application stopped to exercise the five roles and moderator expiry. Use the [local guide](../runbooks/LOCAL_DEVELOPMENT.md) for TLS.
- Run pnpm --filter @footballfan/web test for the server deadline, hidden-tab return, failed confirmation, rate limit, preference matching, visit baseline and write receipts. Use pnpm --filter @footballfan/web storybook:build for badge states and the narrow team identifier.
- With a disposable TEST_DATABASE_URL run pnpm --filter @footballfan/api test src/auth for ticket replacement, replay denial and session rotation. Run pnpm test:community:browser for permissions, preference reconciliation and moderation. Run pnpm test:editorial for decision previews, corrections and withdrawal. Never point tests at the interactive database.
- Run pnpm test:e2e for the reader. Test widths include 320, 360, 390, 430, 768 and 1440 CSS pixels. Browser automation does not verify physical touch, screen-reader announcements or human comprehension.

### Direction D verification record

The local review used isolated build output, alternate loopback ports and disposable PostgreSQL 17 data so the interactive demo could keep running. The workspace check completed 28 tasks, including cached results. The separate database suite passed 101 API and 21 worker tests. Storybook and the handbook checks passed.

Across Playwright Chromium, Firefox and WebKit, 102 reader and accessibility journeys, 24 community and identity journeys and three editorial workflows passed. Chromium and WebKit also completed the five-role offline sign-in journey. A simulated tab return expired the moderator setup in Chromium. The replacement key differed, confirmation worked and replay was denied. Replacing the server entry timestamp caused a 503. An independent restart served an interactive reader. A separate copy of the old demo seed passed both finalist checks after upgrade.

A scripted walkthrough located official and disputed labels, followed Coast United, found the final in Following, opened uncertainty on the loan story and reached the discussion. This verifies the route through the software. Human comprehension, wrong turns, five-minute completion, physical device use and assistive technology observations are outstanding.
