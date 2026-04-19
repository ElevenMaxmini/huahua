# Huahua Prototype-Aligned Migration Plan v1

Updated: 2026-04-20

## 1. Goal

This plan defines how the Cocos migration will proceed from the current reset baseline.

The migration rule is fixed:

1. Prototype behavior is the source of truth.
2. Prototype code and config must be read before implementing each system.
3. Cocos code must not invent new flow, copy, unlock timing, or page structure without a prototype source.

This applies to:

- entry flow
- tutorial flow
- level gameplay
- level settlement
- home flow
- garden growth flow
- challenge flow
- codex / collection flow
- economy, rewards, and unlocks

## 2. Prototype Sources To Use

The migration must read these sources directly.

### 2.1 Core runtime source

- `E:/GameFactory/Huahua/js/main.js`

Key prototype anchors already confirmed from source:

- tutorial entry and handoff:
  - `loadTutorialLevel(...)`
  - `openMainLevelAfterTutorial(...)`
- level win / fail / next-step branching:
  - `checkWin()`
  - `showFailOverlay()`
- challenge:
  - `startChallengeLevel(...)`
  - `finishChallengeLevel(...)`
  - `renderChallengePage(...)`
- home:
  - `renderHomePage(...)`
- garden:
  - `renderGardenPage(...)`
  - `renderGardenShowcasePage(...)`
- codex:
  - `renderCodexPage(...)`
- tutorial state machine:
  - `setTutorialStep(...)`
  - `advanceTutorialStepIfNeeded(...)`
  - `getTutorialStepConfigV2(...)`
- board input timing:
  - `getDoubleTapWindowMs()`
  - `getSingleTapDelayMs()`
  - board tap handling around level input flow

### 2.2 Prototype gameplay/config sources

- `E:/GameFactory/Huahua/js/tutorial-levels.js`
- `E:/GameFactory/Huahua/js/levels.js`
- `E:/GameFactory/Huahua/config/chapters.js`
- `E:/GameFactory/Huahua/config/challenge-groups.js`
- `E:/GameFactory/Huahua/config/codex-sample.js`

These define:

- tutorial levels
- mainline level templates and chapter distribution
- chapter and garden node structure
- challenge group rules and reward chests
- codex entry groups and unlock conditions

### 2.3 Existing migration docs to inherit

- `E:/GameFactory/Huahua/docs/cocos-creator-migration-blueprint-v1.md`
- `E:/GameFactory/Huahua/docs/level-page-prototype-source-map-v1.md`
- `E:/GameFactory/Huahua/docs/level-flow-migration-spec-v1.md`
- `E:/GameFactory/Huahua/docs/system-flow-and-copy-map-v1.md`
- `E:/GameFactory/Huahua/huahua-cocos/docs/migration-baseline.md`
- `E:/GameFactory/Huahua/huahua-cocos/docs/version-backup-rules.md`

These documents are secondary to the prototype runtime code. If they conflict with `js/main.js` behavior, the runtime code wins until product rules are explicitly changed.

## 3. Current Cocos Baseline Status

Current baseline: `snapshot-20260420-010251-baseline-reset-after-spec`

### 3.1 What still exists

- scene shells:
  - `assets/scenes/Home.scene`
  - `assets/scenes/Level.scene`
- board domain base:
  - `assets/scripts/domain/board/BoardCell.ts`
  - `assets/scripts/domain/board/BoardModel.ts`
  - `assets/scripts/domain/board/BoardRules.ts`
- board presentation base:
  - `assets/scripts/presentation/board/BoardGridLayer.ts`
  - `assets/scripts/presentation/board/BoardLayout.ts`
  - `assets/scripts/presentation/board/BoardParticleLayer.ts`
  - `assets/scripts/presentation/board/BoardView.ts`
- app/update base:
  - `assets/scripts/app/AppRoot.ts`
  - `assets/scripts/app/SceneFlow.ts`
  - `assets/scripts/systems/update/*`
- bundle skeleton:
  - `assets/bundles/core`
  - `assets/bundles/ui-common`
  - `assets/bundles/board-core`
  - `assets/bundles/tutorial`
  - `assets/bundles/chapter-01`

### 3.2 What is currently missing or broken

- `temp/tsconfig.cocos.json` is absent, so typecheck cannot run from shell right now.
- scenes still contain custom-script references whose source scripts were removed during reset.
- the following logical areas are missing actual implementation files:
  - progression
  - tutorial
  - level definitions
  - chapter definitions
  - input timing resolver
  - level scene root
  - home scene root
  - board flower / guide / mark layers

### 3.3 Practical conclusion

The current Cocos branch is a valid rebuild baseline, but not a playable or compilable version.

So migration must start by restoring the minimum runtime chain first, not by polishing UI first.

## 4. Fixed Migration Rules

These rules are mandatory for every batch.

### 4.1 No speculative implementation

Before writing a module, read the prototype source for that module.

Minimum requirement per module:

1. Identify the prototype function(s) and config file(s).
2. Extract the behavior contract.
3. Only then implement the Cocos version.

### 4.2 Separate source mapping from implementation

Each batch must produce:

1. source alignment notes
2. code implementation
3. verification result

No batch is considered done if it only has implementation without explicit prototype mapping.

### 4.3 No mixed rewrites across systems

Do not rewrite these at the same time in one batch:

- tutorial state machine
- board input timing
- level progression
- scene layout
- garden/challenge/codex entry flow

Each high-risk area must be isolated so it can be tested and snapshotted separately.

## 5. Migration Rhythm

The migration will follow this fixed rhythm:

1. Read prototype sources for one bounded area.
2. Document behavior contract.
3. Implement the minimum Cocos slice for that area.
4. Run its checkpoint verification.
5. Create a snapshot tag.
6. Only then move to the next area.

This is intentionally slower than parallel speculative coding, but it is safer and reversible.

## 6. Batch Plan

### Batch 0: Source Freeze And Mapping

Purpose:

- lock the prototype sources used for migration
- define exact migration order
- stop drift from screenshot-driven implementation

Prototype sources:

- `js/main.js`
- `js/tutorial-levels.js`
- `js/levels.js`
- `config/chapters.js`
- `config/challenge-groups.js`
- `config/codex-sample.js`

Deliverables:

- this migration plan
- per-batch prototype source references

Checkpoint:

- each upcoming batch has explicit prototype source anchors

Snapshot label:

- `stable-prototype-mapping-v1`

### Batch 1: Rebuild The Minimum Runtime Baseline

Purpose:

- make the Cocos project compile again
- remove missing-script scene state
- restore the minimum script chain needed to open scenes safely

Scope:

- `LaunchFlow`
- `ProgressionState`
- `LevelDefinition`
- `ChapterDefinition`
- `TapIntentResolver`
- `TutorialFlow`
- placeholder `LevelSceneRoot`
- placeholder `HomeSceneRoot`
- placeholder `BoardFlowerLayer`
- placeholder `BoardGuideLayer`
- placeholder `BoardMarkLayer`

Prototype alignment sources:

- `js/main.js`
- `js/tutorial-levels.js`
- `js/levels.js`
- `config/chapters.js`

Checkpoint:

1. Open Cocos once and regenerate `temp/tsconfig.cocos.json`.
2. `npm run typecheck` passes.
3. `Home.scene` and `Level.scene` have no missing custom script.
4. Project opens `Level` and `Home` without black screen or missing root component.

Snapshot label:

- `skeleton-runtime-restored`

### Batch 2: Entry Flow And Progression Truth

Purpose:

- align entry flow with prototype before deeper UI work

Prototype behavior to copy:

- new player enters tutorial first
- tutorial level 1 -> tutorial level 2 -> formal mainline
- player does not default into Home first
- level 5 garden guide branching must be preserved as prototype behavior

Scope:

- `LaunchFlow`
- `ProgressionState`
- `SceneFlow`
- level/chapter indexing contract
- tutorial completion / skip flags
- `gardenGuideLevel5Shown`

Prototype alignment sources:

- `loadTutorialLevel(...)`
- `openMainLevelAfterTutorial(...)`
- `checkWin()`
- `config/chapters.js`

Checkpoint:

1. Fresh profile enters tutorial, not home.
2. Skipping tutorial enters formal level flow.
3. Completing tutorial enters formal level flow.
4. Progress state can represent chapter, level, tutorial, and garden guide flags.

Snapshot label:

- `entry-flow-aligned`

### Batch 3: Level Core Loop

Purpose:

- restore the actual playable level core loop first

Prototype behavior to copy:

- single tap marks `X`
- double tap places flower
- non-solution cells resolve `X` faster
- solution cells keep double-tap window
- wrong flower costs life and marks the cell
- final win waits for reveal/settlement flow

Scope:

- board input resolution
- board marks
- flower placement
- lives / mistake flow
- sunshine release from found flowers
- sun bottle count sync
- level fail and restart

Prototype alignment sources:

- board input handling in `js/main.js`
- `getDoubleTapWindowMs()`
- `getSingleTapDelayMs()`
- `checkWin()`
- `restartLevel()`

Checkpoint:

1. Level scene is actually playable.
2. Single tap reliably marks `X`.
3. Double tap reliably places flower.
4. Wrong flower reduces life and follows prototype handling.
5. Finding a flower releases sunshine into the bottle.
6. Restart flow works.

Snapshot label:

- `level-core-playable`

### Batch 4: Tutorial Flow

Purpose:

- restore the exact two-step tutorial chain with guided states

Prototype behavior to copy:

- tutorial has exactly 2 levels
- tutorial step states are explicit
- tutorial level 1 ends by loading tutorial level 2
- tutorial level 2 ends with completion overlay then enters mainline
- tutorial-specific interaction windows stay separate from formal levels

Scope:

- `TutorialFlow`
- tutorial step config
- guide highlights
- tutorial copy
- tutorial completion modal

Prototype alignment sources:

- `loadTutorialLevel(...)`
- `setTutorialStep(...)`
- `advanceTutorialStepIfNeeded(...)`
- `getTutorialStepConfigV2(...)`
- tutorial completion branch in `checkWin()`
- `js/tutorial-levels.js`

Checkpoint:

1. Tutorial 1 can be fully completed.
2. It transitions to Tutorial 2, not mainline directly.
3. Tutorial 2 can be fully completed.
4. Final completion overlay appears.
5. Entering formal level after tutorial works.
6. Tutorial input feel matches prototype semantics.

Snapshot label:

- `tutorial-flow-playable`

### Batch 5: Level Page Layout And Settlement UI

Purpose:

- restore prototype-aligned level layout and settlement branching after the core loop is stable

Prototype behavior to copy:

- layout order from `getLayout()`
- top HUD / rule strip / remain badge / board card / bottle / task card / tools
- win overlay branching:
  - next level
  - next chapter
  - loop back
  - go garden

Scope:

- `LevelSceneRoot`
- level page layout tokens
- settlement overlay
- fail overlay
- ad / reward placeholders only as prototype-compatible UX slots

Prototype alignment sources:

- `getLayout()`
- level page render functions in `js/main.js`
- win/fail overlay branch in `checkWin()` and `showFailOverlay()`

Checkpoint:

1. Level page hierarchy matches prototype order.
2. Settlement overlay branches match prototype decisions.
3. Level 5 garden-guide branch is wired.
4. No UI branch contradicts prototype flow.

Snapshot label:

- `level-layout-and-settlement-aligned`

### Batch 6: Home And Garden

Purpose:

- migrate the home-to-garden growth loop after level and progression are stable

Prototype behavior to copy:

- Home is a hub after progression, not the first page
- home hero, resource pills, codex/rank entry
- garden page uses actual flowerhouse progression
- sun bottle on garden page lights the next garden node
- flower slots and garden showcase flow

Scope:

- `HomeSceneRoot`
- garden progression domain
- garden node unlocks
- flower slots
- garden showcase flow

Prototype alignment sources:

- `renderHomePage(...)`
- `renderGardenPage(...)`
- `renderGardenShowcasePage(...)`
- `config/chapters.js`

Checkpoint:

1. Home page reflects prototype hierarchy and entry actions.
2. Garden page consumes actual sunshine.
3. Garden node progression follows chapter config.
4. Flower slot unlocks match chapter config.
5. Showcase page opens and returns correctly.

Snapshot label:

- `home-garden-loop-aligned`

### Batch 7: Challenge System

Purpose:

- migrate the timed challenge loop and reward route

Prototype behavior to copy:

- challenge unlock by chapter completion
- timed star scoring
- lamp/reveal star cap penalties
- chest route and challenge result overlay

Scope:

- challenge domain
- challenge scene/page
- star result storage
- chest route summary

Prototype alignment sources:

- `startChallengeLevel(...)`
- `finishChallengeLevel(...)`
- `renderChallengePage(...)`
- `config/challenge-groups.js`

Checkpoint:

1. Challenge unlock condition matches config.
2. Timed star calculation matches prototype.
3. Result overlay matches prototype branches.
4. Chest progress updates after win.

Snapshot label:

- `challenge-loop-aligned`

### Batch 8: Codex And Collection

Purpose:

- migrate the codex flow after challenge rewards and garden assets are live

Prototype behavior to copy:

- flower tab
- garden tab
- seed pouch / gift box visibility
- codex unlock and complete conditions

Scope:

- codex domain
- codex page
- unlock/complete status projection

Prototype alignment sources:

- `renderCodexPage(...)`
- `config/codex-sample.js`

Checkpoint:

1. Flower codex unlocks from actual ownership state.
2. Garden codex unlocks from chapter/garden state.
3. Challenge and codex links work both ways.

Snapshot label:

- `codex-loop-aligned`

### Batch 9: Platform, Data, And Performance Cleanup

Purpose:

- close the migration into a stable product branch

Scope:

- save/load consistency
- WeChat bridge wiring
- bundle loading
- open data domain hooks
- update scheduler lane usage
- typecheck / build / package sanity

Prototype alignment sources:

- `js/main.js` save/load behavior
- existing config usage
- Cocos migration blueprint

Checkpoint:

1. save/load survives restart
2. no missing script
3. no compile error
4. no scene-entry black screen
5. update lanes are bounded to active systems
6. initial package/bundle split is still sane

Snapshot label:

- `stable-core-migration-v1`

## 7. Batch Gate Rules

A batch is not allowed to start unless:

1. the previous batch checkpoint passed
2. a snapshot was created
3. the next batch prototype sources are explicitly identified

## 8. Detection Matrix

Every batch must record results in this form:

- prototype source read: yes/no
- implementation files changed
- scene(s) affected
- typecheck result
- manual play path tested
- mismatch found vs prototype
- snapshot tag created

## 9. Immediate Next Step

The next actual implementation batch should be:

- Batch 1: Rebuild The Minimum Runtime Baseline

Reason:

- current Cocos state is not compilable
- scenes still reference removed scripts
- without restoring the runtime chain, all later UI or system work will sit on broken scene state

## 10. What Must Not Happen Next

Until Batch 1 through Batch 4 are complete, do not:

- re-polish level UI details
- tweak layout by screenshots only
- add new Home/Garden/Challenge/Codex presentation code first
- rewrite prototype rules based on intuition

The correct order is:

1. restore runtime chain
2. align entry flow
3. restore level core loop
4. restore tutorial
5. then continue into page/system migration
