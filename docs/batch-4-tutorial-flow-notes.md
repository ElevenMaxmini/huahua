# Batch 4 Tutorial Flow Notes

Date: 2026-04-20

## Prototype Sources

- `E:/GameFactory/Huahua/js/tutorial-levels.js`
- `E:/GameFactory/Huahua/js/main.js`
  - `loadTutorialLevel(index)`
  - `openMainLevelAfterTutorial(source)`
  - `getTutorialTargetSetV2(levelIndex, key)`
  - `getTutorialStepConfigV2()`
  - `advanceTutorialFlowIfNeeded()`
  - `toggleBlocked(row, col, forcedValue)`
  - `placeCow(row, col)`
  - tutorial branch in `checkWin()`

## Migrated Behavior

- Tutorial remains independent from formal level difficulty and routing.
- Fresh progression enters tutorial level 1 first.
- Tutorial level 1 routes to tutorial level 2 after the board is solved.
- Tutorial level 2 shows a completion overlay before entering formal level 1.
- Tutorial placement cells use tutorial double-tap timing.
- Tutorial block steps immediately mark `X` on click or drag, matching prototype semantics.
- Tutorial preset flowers do not release sunshine.
- Tutorial guide highlight cells are driven by the same target sets as the prototype.

## Tutorial Step Map

- Tutorial 1:
  - `place-first`
  - `same-color-tip`
  - `block-adjacent`
  - `block-line`
  - `place-second`
  - `free-solve-tip`
  - `free-play`
- Tutorial 2:
  - `swipe-intro`
  - `line-after-swipe`
  - `place-after-swipe`
  - `free-play`

## Validation Points

- `npm run typecheck`
- Cocos MCP current scene remains `Level.scene`.
- In Creator preview, verify:
  - double-tapping the highlighted flower cell advances tutorial 1
  - confirming the rule text advances into `X` marking
  - all required adjacent/line cells marked `X` advances the guide
  - completing tutorial 1 loads tutorial 2 instead of formal level 1
  - tutorial 2 drag-mark step can complete
  - tutorial completion overlay tap enters formal level 1

## Known Follow-up

- Current tutorial confirmation uses a tap-anywhere acknowledgement because the Cocos scene still has no dedicated tutorial primary button node.
- Next UI batch should migrate the prototype tutorial bubble and primary button layout instead of relying only on existing labels.
