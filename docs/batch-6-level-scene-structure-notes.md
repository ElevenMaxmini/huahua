# Batch 6: Level Scene Structure Notes

This batch focuses on reducing coupling inside the level scene migration code without changing gameplay rules.

## Current module boundaries

- `assets/scripts/presentation/level/LevelSceneRoot.ts`
  - Scene orchestration
  - Runtime layout application to nodes
  - Route loading
  - Board/gameplay flow
  - HUD refresh dispatch
- `assets/scripts/presentation/level/LevelInputController.ts`
  - Touch state machine
  - Single tap / double tap / drag marking coordination
  - Tutorial-aware interaction gating
- `assets/scripts/presentation/level/LevelRuntimeLayout.ts`
  - Tutorial and formal page runtime layout calculation
- `assets/scripts/presentation/level/LevelTouchUtils.ts`
  - Canvas-local touch conversion
  - Rect hit testing in canvas space
- `assets/scripts/presentation/level/LevelHudText.ts`
  - Tutorial HUD copy
  - Main HUD copy
  - Overlay copy
- `assets/scripts/presentation/level/LevelTypes.ts`
  - Shared level presentation types
- `assets/scripts/presentation/level/LevelChromeRenderer.ts`
  - Background chrome
  - Tutorial header chrome
  - Formal HUD cards/tool rows
  - Fallback HUD panels
- `assets/scripts/presentation/level/LevelGlyphRenderer.ts`
  - Flower glyph
  - Hint glyph
  - Erase glyph
  - Coordinate glyph
  - Mini sunshine glyph

## Edit rules

- If the change affects tap feel, drag marking, or tutorial interaction timing, edit `LevelInputController.ts` first.
- If the change affects formal/tutorial spacing, screen adaptation, or hit boxes, edit `LevelRuntimeLayout.ts` first.
- If the change affects label copy only, edit `LevelHudText.ts`.
- If the change affects bottle card, task card, toolbar card, or decorative chrome, edit `LevelChromeRenderer.ts`.
- If the change affects icon shape only, edit `LevelGlyphRenderer.ts`.
- Avoid adding new drawing logic back into `LevelSceneRoot.ts`.

## Regression checklist

- `npm run typecheck`
- Tutorial skip button still responds.
- Tutorial confirm button still responds.
- Double tap still places flower in tutorial and formal level flow.
- Drag marking still creates `X` marks continuously.
- Win/fail/tutorial-complete overlay text still updates.
- Formal HUD still renders bottle/task/tools after layout refresh.

## Known follow-up

- New `.ts` files were added under `assets/scripts/presentation/level/`.
- Cocos Creator should generate matching `.meta` files automatically after the editor refreshes the asset database.
