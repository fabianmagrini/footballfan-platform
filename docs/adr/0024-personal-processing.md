# 0024 • Align Personal jobs to observation windows

Cloud Run charges a minute per job start. Keep the three existing identities, secrets and queues separate. Poll at the original half-hour interval. Move delivery four minutes after polling, allow another drain fifteen minutes later and rank twice per hour. Private schedules remain paused. Preserve the shared single-job lock, 120-second timeout, retries, source rights and editorial review.

Two 50-row ranking batches maintain 200 ranking events per hour. Rank changes may take 30 minutes to appear. Delivery capacity rises from 180 to 360 per hour to absorb bursts without combining job privileges. At 90 rows per invocation, larger bursts, retries or delayed starts can miss the freshness objective. Qualify real load before activation. Revert the schedule, batch policy, projection and mock expectations together if the queue grows. See [costs](../runbooks/COSTS.md).
