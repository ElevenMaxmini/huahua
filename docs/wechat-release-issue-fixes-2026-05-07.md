# WeChat Release Issue Fixes - 2026-05-07

## Issues

1. The rewarded ad for "3x coins" on level settlement did not open the ad panel in the WeChat mini game build.
2. After level 5 sends the player to the flowerhouse, the sun bottle guide could stall behind the guide mask. The first tap could be consumed by the guide state, and later taps on the sun bottle might no longer release sunshine.

## Fixes

### Rewarded Video

- `runRewardedPlacement` now attempts `ad.show()` first.
- If `show()` fails, it retries with `ad.load()` followed by `ad.show()`.
- In a real WeChat ad environment, ad failure now returns `success: false` instead of falling back to a mock reward.
- Non-WeChat environments still use the existing local mock fallback for editor/debug flows.

### Flowerhouse Sun Bottle Guide

- The guide text is no longer empty: `点击瓶子释放阳光`.
- The guide is synchronized after overlay/layout refresh so the sun bottle anchor is available.
- Tapping the highlighted sun bottle area while the guide mask is active now directly executes the sun bottle release flow.
- Closing the guide no longer calls the generic `dismissOverlay()`, avoiding immediate guide re-sync loops.

## Regression Checklist

- In WeChat mini game build, clear a main level and tap "观看视频领3倍金币".
- Confirm the rewarded ad opens. If no ad is available, confirm no extra reward is granted.
- Clear level 5, tap "去花房".
- Confirm the flowerhouse guide appears with visible text and highlight.
- Tap the highlighted sun bottle once.
- Confirm sunshine release starts and the guide disappears.
- Tap the sun bottle again after the first release.
- Confirm normal sun bottle behavior still works.
