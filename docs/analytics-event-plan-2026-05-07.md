# Analytics Event Plan - 2026-05-07

## Transport

Runtime analytics uses `trackAnalyticsEvent` and `trackAnalyticsPageView` from:

`assets/scripts/presentation/domain/platform/Analytics.ts`

The wrapper currently sends events through `PlatformServices.trackPlatformEvent`, which maps to WeChat `wx.reportEvent` when available. No third-party SDK is introduced.

All events include:

- `session_id`
- `session_age_ms`

Page views also emit:

- `analytics_page_view`
- `analytics_page_leave`
- `duration_ms` on leave

## Retention And Duration

- `home_*` page views track shell-page stay time.
- `level_main`, `level_challenge`, and `level_tutorial` page views track level stay time.
- `level_attempt_start` and `level_attempt_end` support attempt funnels and loss analysis.
- `level_attempt_end.outcome` includes `clear`, `fail`, and `abandon`.
- Retry and return taps are tracked as separate click events to avoid double-counting one failed attempt.

## Commercialization

- `commercial_offer_show`: flowerhouse rewarded offer exposure.
- `stamina_recover_show`: stamina recovery rewarded entry exposure.
- `ad_reward_result`: rewarded-video result across stamina recovery, flowerhouse rewards, win coin multiplier, and fail revive.

Key fields:

- `placement_id`
- `offer_kind`
- `source`
- `success`
- reward fields such as `reward_stamina`, `reward_sunshine`, `reward_coins`

## Level Funnel

- `level_start_click`: user tries to start a main level.
- `level_start_blocked`: start blocked, currently used for stamina shortage.
- `level_start_success`: main level opens successfully.
- `level_settlement`: main-level settlement resource output and before/after balances.
- `level_next_start`: user continues to the next level from settlement.
- `level_next_blocked`: next-level flow blocked, currently used for stamina shortage.
- `level_retry_click`: user retries from a failure overlay.
- `level_return_click`: user leaves a result overlay back to the shell page.
- `level_tool_use`: hint and reveal usage.

## Challenge Funnel

- `challenge_start_success`: challenge route enters level scene.
- `challenge_start_blocked`: no available challenge route.
- Challenge results are captured through `level_attempt_end` with challenge IDs and result fields.

## Flowerhouse Funnel

- `flowerhouse_light_node`: one garden/theme-card node is lit.
- `flowerhouse_visit_summary`: one flowerhouse visit summary when leaving the garden page.
- `commercial_offer_show` and `ad_reward_result` cover flowerhouse rewarded assists and reward doubling.

Key fields:

- `visit_source`
- `duration_ms`
- `light_count`
- `sunshine_spent`
- `stamina_reward`
- `coins_reward`
- `ad_show_count`
- `ad_claim_count`

## Resource Balance

- `resource_balance_snapshot`: point-in-time snapshot after key resource mutations.

Recommended reading dimensions:

- `source_scene`
- `source_action`
- `stamina`
- `coins`
- `sunshine`
- `level_index`

## Notes

- The event layer is intentionally thin. It does not change gameplay, rewards, ad behavior, WeChat subpackage loading, or progression state.
- Event params are normalized to WeChat-safe `string | number` values. Booleans are sent as `1` or `0`.
- Long string params are truncated to 96 characters.
- `level_settlement`, `flowerhouse_visit_summary`, and `resource_balance_snapshot` were added to support tuning-table backfill and should be treated as baseline economy telemetry.
