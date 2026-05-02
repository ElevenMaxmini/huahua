# Resource And Commercial System Plan V1

Date: 2026-05-01
Scope: current Cocos implementation, theme card flow, flowerhouse lighting, trial rewards, and IAA placement planning.

## 1. Product Role

The product should keep one clear daily loop:

1. Mainline levels consume stamina and produce coins, sunshine, and progress.
2. Coins are spent in the theme codex draw flow to obtain theme cards.
3. Theme cards enter the activation queue, then become available in the flowerhouse.
4. Sunshine is spent in the flowerhouse to reveal the active illustration.
5. Completed illustrations return stamina and push the player back to mainline play.
6. Trials provide optional challenge goals and unlock atmosphere effects for completed illustrations.

This keeps the mainline as the stable content driver, the codex as the long-term collection target, the flowerhouse as the emotional reward page, and trials as the repeatable side loop.

## 2. Key Resources

| Resource | Current Code Field | Main Source | Main Sink | Product Role |
| --- | --- | --- | --- | --- |
| Stamina | `stamina` | Daily reset, daily tasks, rewarded ad, completed illustration | Mainline entry | Controls daily session length and gives ads a clear value. |
| Lives | runtime `lives` | Level start, rewarded revive | Mistakes in a level | Controls single-level pressure without blocking long-term progress. |
| Coins | `coins` | Mainline settlement, daily tasks, rewarded coin multiplier | Theme card draw | Primary soft currency and main draw sink. |
| Sunshine | `totalSunshine`, `lifetimeSunshine` | Mainline settlement, daily tasks, milestone rewards | Flowerhouse lighting, garden upgrade | Emotional progress currency for illustration reveal. |
| Theme Card | `discoveredThemeCardIds`, `purchasedThemeCardIds` | Theme draw | Activation queue, flowerhouse lighting | Core long-term collection object. |
| Activation Time | `themeUnlockQueue.unlockReadyAt` | Queue entry | Time wait, rewarded acceleration | Creates anticipation and a clean ad acceleration point. |
| Atmosphere Effect | `unlockedAtmosphereEffectIds` | Trial star chests | Flowerhouse decoration slots | Trial-exclusive visual reward. |

## 3. System Outputs

| System | Player Action | Output | Next Destination |
| --- | --- | --- | --- |
| Mainline | Clear a level | Coins, sunshine, unlocked level count, daily task progress | Codex draw, flowerhouse lighting, next level |
| Daily Tasks | Complete daily goals | Coins, sunshine, stamina | Extends mainline session and supports flowerhouse progress |
| Theme Codex | View collection and targets | Collection clarity, draw entry, activation status | Theme draw page, flowerhouse |
| Theme Draw | Spend coins to draw | New unowned theme card | Card box, activation queue planning |
| Activation Queue | Assign drawn cards | Active or queued card | Time wait, rewarded acceleration |
| Flowerhouse | Spend sunshine | Illustration reveal progress, completed card reward | Stamina return, replay/showcase |
| Trials | Clear timed challenge levels | Stars | Trial chests |
| Trial Chests | Claim star milestones | Atmosphere effects | Flowerhouse decoration slots |
| Leaderboard/Social | Compare or share | Social motivation | Return to mainline or showcase |

## 4. Main Resource Loops

### Mainline Loop

`stamina -> level play -> coins + sunshine -> codex draw / flowerhouse lighting -> completed illustration -> stamina`

Design intent:
- Mainline should always feel productive because every clear creates at least one useful resource.
- The stamina reward on completed illustrations is important because it turns flowerhouse progress into more play time.
- The current stamina ad should appear when the player is blocked, not as an always-on resource faucet.

### Collection Loop

`coins -> draw theme card -> choose activation queue slot -> wait / accelerate -> unlock card -> light in flowerhouse`

Design intent:
- Coins need a stable sink, so the draw cost should remain the primary coin spend.
- V1 intentionally does not return duplicate cards. Draws only choose from unowned cards that have entered the pool.
- When no new card is available, the draw CTA closes and routes the player back to mainline progress or flowerhouse viewing.
- Queue slots create planning space without forcing players to manage too much at once.
- The first queue slot starts open; later slots can unlock with mainline progress.

### Trial Loop

`completed chapter -> trial group -> timed clears -> stars -> effect chests -> flowerhouse atmosphere slots`

Design intent:
- Trials should not block mainline progress.
- Trials should produce decorative/emotional value, not mandatory power.
- The reward should be visible in the flowerhouse, otherwise trials feel disconnected.

## 5. Commercial Placement Plan

| Placement ID | Current Status | Trigger | Reward | Rule |
| --- | --- | --- | --- | --- |
| `stamina-recover` | Implemented | Stamina is below mainline cost, or player taps stamina entry | +6 stamina | Strongest daily ad point. Must show an explanation card before ad. |
| `win-rewarded-coins` | Implemented | Mainline win settlement | 3x coins | Helps players reach the next card draw. Should not multiply sunshine. |
| `fail-revive-life` | Implemented | Mainline fail state | +1 life | Only for mainline. Challenge/trial should protect star value instead of allowing free score recovery. |
| `theme-unlock-accelerate` | Implemented and now registered | Active theme card is waiting in queue | -5 minutes activation time | Only show when there is an active countdown. |
| `share-entry` | Registered | Showcase, completed illustration, social page | No economic reward for now | Use as social spread, not as the main resource path. |

Ad placement principle:
- Ads should solve a visible shortage: stamina, coins, lives, or time.
- Ads should not appear in pure browsing states such as viewing the codex collection or flowerhouse art.
- A rewarded ad must always have a clear pre-ad explanation and a failure message when not completed.

## 6. Recommended Daily Ad Mix

Target: average 8 rewarded ads per active player per day.

| Source | Suggested Count | Why |
| --- | --- | --- |
| Stamina recovery | 2-3 | Extends the mainline session and is easy to understand. |
| Win coin multiplier | 2-3 | Feeds the theme card draw sink. |
| Theme activation acceleration | 1-2 | Works when the player has a card waiting. |
| Fail revive | 0-1 | Natural but should not be overused because it can feel punitive. |
| Share/social | 0-1 | Optional, should not be required for progress. |

The mix should be tuned through remote config later. The current local defaults only define reward values and enable states.

## 7. Current Gaps

1. Duplicate card flow is intentionally disabled for V1.
   `themeFragments` remains in the save state only for compatibility, but it should not appear in player-facing UI. The draw pool only contains unowned theme cards. When the pool is empty, the product should guide the player to mainline levels or the flowerhouse instead of exposing a recycle resource.

2. Trial page needs stronger product positioning.
   The reward data already supports atmosphere effects, but the page should clearly communicate "earn stars to unlock illustration effects".

3. Challenge/trial ads need a separate rule.
   Current revive ads are disabled for challenge routes. That is reasonable. If trial ads are added later, they should be acceleration or extra attempt ads, not score correction ads.

4. Share has no reward.
   This is acceptable for now. Economic share rewards should wait until the social loop is clearer.

5. Commercial config should remain the single source for placement availability and reward values.
   New ad placements should be registered there before UI calls them.

## 8. Next Implementation Order

1. Rework the trial page into a clear "effect unlock" system.
2. Add a compact effect reward preview to flowerhouse decoration slots.
3. Add analytics events around ad impressions, completions, cancels, and resource spend.
4. Tune daily resource values after a 30-40 minute flow simulation.
