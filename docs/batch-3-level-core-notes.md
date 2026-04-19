# Batch 3 Level Core Notes

Updated: 2026-04-20

## Prototype Anchors Read

- `E:/GameFactory/Huahua/js/main.js`
  - `buildInitialBoardState(level)`
  - `resetLevelState(keepLives)`
  - `toggleBlocked(row, col, forcedValue)`
  - `placeCow(row, col)`
  - `checkWin()`
  - `showFailOverlay()`
  - `restartLevel()`
  - `getDoubleTapWindowMs()`
  - `getSingleTapDelayMs()`
  - `queueSunRelease(row, col, delayMs)`
  - `queueInitialSunReleases(level)`
  - touch handling around `wx.onTouchStart / Move / End`

## Core Rules Carried Into Cocos

1. Single tap marks `X`.
2. Double tap attempts to place a flower.
3. Non-solution cells resolve the single-tap `X` faster than solution cells.
4. Wrong flower attempts consume one life and convert the cell to `X`.
5. Mainline preset flowers release sunshine into the bottle on load.
6. Finding a flower releases sunshine into the bottle.
7. Solving the board enters a next-step overlay state.
8. Losing all lives enters a restart overlay state.

## Validation Performed

- `npm run typecheck`
- temporary logic harness executed against compiled `LevelSceneRoot`
  - fresh profile routes to tutorial board
  - skipped tutorial routes to main board
  - mainline preset flower increments bottle sunshine
  - wrong flower attempts reduce lives
  - three wrong attempts trigger fail overlay copy
  - completing the remaining flowers triggers win overlay copy

## Remaining Gap Before Full Manual Signoff

This batch has logic-level validation, but not editor-side manual play verification inside Cocos preview yet.

That means Batch 3 is code-complete enough to continue, while the final tactile tuning still needs preview confirmation.
