# Batch 2 Entry Flow Notes

Updated: 2026-04-20

## Prototype Anchors Read

- `E:/GameFactory/Huahua/js/main.js`
  - `shouldAutoOpenTutorial()`
  - `loadTutorialLevel(index)`
  - `openMainLevelAfterTutorial(source)`
  - `checkWin()` tutorial completion branch
  - `gardenGuideLevel5Shown` check around chapter 1 level 5
- `E:/GameFactory/Huahua/config/chapters.js`
  - `chapter-01`

## Entry Rules Locked For Cocos

1. New player does not enter Home first.
2. Level stack is the real entry surface.
3. If tutorial is not completed and not skipped, Level scene boots tutorial routing.
4. If tutorial is completed or skipped, Level scene boots formal level routing.
5. `gardenGuideLevel5Shown` remains a dedicated progression flag for later settlement branching.

## Batch 2 Scope Boundary

This batch only aligns routing truth and progression state shape.

It still does not implement:

- tutorial interaction steps
- tutorial completion modal
- formal level win / fail branching
- save / load persistence
