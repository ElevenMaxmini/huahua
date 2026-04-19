# Batch 5 Level Layout First Pass Notes

Date: 2026-04-20

## Prototype Sources

- `E:/GameFactory/Huahua/js/main.js`
  - `drawBackground()`
  - `getTutorialLayout()`
  - `getTutorialLayoutV2()`
  - `getLayout()`
  - `renderTutorialPageV2(layout)`
  - `renderBoardCard(layout)`

## Current Problem

After the runtime path fix, the level logic executes correctly, but `Level.scene` still carries the reset skeleton visual state:

- dark camera clear color
- white Arial placeholder labels
- old English skeleton strings in serialized scene fallback
- no runtime page background
- HUD nodes stacked as placeholders rather than a polished Level page

## First-Pass Runtime Fix

- `LevelSceneRoot` now applies a runtime layout pass after scene references are cached.
- Camera clear color is changed to a warm off-white.
- `BgRoot` draws a simple warm paper-like background with soft decorative circles.
- Header, board, message, bottle, and toolbar nodes are repositioned using a 720x1280 vertical canvas assumption.
- Labels are restyled to prototype-like warm brown text with clearer font sizes and hierarchy.
- Rule prompt and remaining flower text now sit on card/chip backgrounds instead of floating directly on the page.
- Bottom message, sunshine, and life/tool text now sit on separate lightweight panels, reducing the scattered skeleton feel.

## Boundary

This is not the final 1:1 UI migration. It is a runtime stabilization pass so the preview no longer looks like a black skeleton while Batch 5 continues.

Next Batch 5 work should replace placeholder labels with actual card/button/icon nodes and migrate the prototype tutorial bubble/primary button structure.
