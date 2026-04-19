# Batch 1 Runtime Baseline Notes

Updated: 2026-04-20

## Prototype Anchors Read

- `E:/GameFactory/Huahua/js/main.js`
  - `loadTutorialLevel(index)`
  - `openMainLevelAfterTutorial(source)`
  - `shouldAutoOpenTutorial()`
  - `getLevel()`
  - `getDoubleTapWindowMs()`
  - `getSingleTapDelayMs()`
- `E:/GameFactory/Huahua/js/tutorial-levels.js`
  - `tutorial-01`
  - `tutorial-02`
- `E:/GameFactory/Huahua/js/levels.js`
  - chapter 1 first formal level source pattern
- `E:/GameFactory/Huahua/config/chapters.js`
  - `chapter-01`

## Batch 1 Contract

This batch only restores the minimum runtime chain:

- scene roots compile
- missing board layers compile
- scene custom script references resolve again
- first formal level board can render as a baseline sanity check

It does not yet claim:

- prototype-complete entry routing
- playable input loop
- tutorial state progression
- settlement / fail / reward flow

Those are deferred to Batch 2 through Batch 4 in the migration plan.
