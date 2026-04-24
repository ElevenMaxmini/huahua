Original prompt: 继续这个线程的任务，修正花房页版式并基于真实页面截图验证。

- 2026-04-24: 确认之前用于评估花房页的 `output/codex-captures/garden-theme2-preview.png` 不是可信基线。原因是 `tools/capture-garden-theme2.js` 会强制覆写进度状态。
- 2026-04-24: 当前处理花房页时，必须使用真实运行页截图，不再使用伪造进度截图评估。
- 2026-04-24: 新增 `tools/capture-garden-current.js`，只临时切到 `garden` 页并在截图后恢复原状态，用于获取当前真实花房页截图。
- 2026-04-24: 发现花房页存在结构性留白问题，原因不是纯视觉，而是 `HomeSceneRoot.ts` 中 `garden` 分支的高度预算公式把内容区强行封顶，导致底部出现大块空白。
- 2026-04-24: 发现当前预览环境可能存在运行时 bundle / 热更新不同步问题。源码与 `temp/programming/packer-driver/targets/preview` 已反映新布局，但 Playwright 取到的运行时节点位置仍像旧布局，当前截图不应直接作为最终判断依据。
- 2026-04-24: 用户提供了新的真实花房截图基线，确认 `窗边花阅室` 当前应该只有 2 个装饰位，不是 3 个。
- 2026-04-24: 已将 `ProgressionSystems.ts` 中主题 `terrace-house` 的槽位定义从 3 个改为 2 个，移除 `chapter-02-slot-03`。
- 2026-04-24: 已将 `TerraceHouseThemeMetadata.ts` 中 `slotIds` 与 `chapter-02-slot-03` 元数据同步移除，避免插画层仍按第三槽位绘制。
- 2026-04-24: 已将 `HomeSceneRoot.ts` 中花房装饰卡对第 3 个装饰位的固定运行时 label 占位移除，避免残留三行结构继续撑高卡片。
- 2026-04-24: `npm run typecheck` 已通过。

TODO
- 查清 `http://127.0.0.1:7456` 当前实际加载的预览 bundle 与源码是否一致，解决真实预览与源码不一致的问题。
- 在预览链路可信后，重新截取真实花房页，确认底部空白和装饰卡高度是否已随 2 槽位定义收敛。
- 继续按用户提供的新截图基线调整花房页：插画区更大、底部留白更少、装饰卡与主线卡的内部对齐和信息层级统一。

- 2026-04-24: Rebuilt the flowerhouse bottom cards in HomeSceneRoot.ts with explicit layout zones: level card = top info row + bottom CTA, support card = two horizontal decoration slots.
- 2026-04-24: Synced the running preview chunk on port 7456 to the latest layout logic after confirming the preview bundle had stopped following source changes.
- 2026-04-24: Verified the live preview with a fresh `tools/capture-garden-current.js` screenshot. The current runtime now shows the 2-slot atmosphere layout (`画架旁` / `花房前`) instead of the old decoration inventory flow.
- 2026-04-24: Kept scheme 2 as the active path in source: codex/inventory entry pages resolve back to `garden`, `buildFlowerInventorySummary()` returns `null`, and flowerhouse slot taps cycle curated atmosphere effects instead of opening flower inventory.
- TODO: Do one more visual pass on the bottom cards if the user wants tighter text sizing/spacing after reviewing the new screenshot.

- 2026-04-24: Removed the leaderboard refresh status overlay card from HomeSceneRoot.ts. Refresh still runs, but the page no longer blocks the ranking list with a modal-style toast.
- 2026-04-24: Tuned flowerhouse atmosphere effects in `HomeSceneRoot.ts` to read stronger on the artwork layer: larger cluster span, denser particles, stronger `sparkle` visibility, and higher in-art alpha/size.
- 2026-04-24: Moved `dawn-yard` slot `chapter-01-slot-02` in `DawnYardThemeMetadata.ts` from the previous left cluster to a more separated right-lower position (`57.4 / 68.8`) so theme 1 slot 2 no longer crowds slot 1.
- 2026-04-24: Found another real preview desync case: `temp/programming/packer-driver/targets/preview` still served the old `32.4 / 67.2` slot coordinates after source edits. Fixed by calling Cocos MCP `project_refresh_assets` + `sceneAdvanced_soft_reload_scene`, then re-verified against the updated preview chunk.
- 2026-04-24: Real preview verification passed for flowerhouse theme 1 via Playwright captures:
  `output/codex-captures/garden-theme1-effects-preview.png`
  `output/codex-captures/garden-theme1-effects-frame-a.png`
  `output/codex-captures/garden-theme1-effects-frame-b.png`
  Static check confirms slot 2 is now visually separated from slot 1; frame A/B check confirms the atmosphere effects are moving in runtime instead of reading as static dots.
