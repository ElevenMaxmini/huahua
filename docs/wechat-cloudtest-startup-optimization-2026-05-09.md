# WeChat Cloud Test Startup Optimization Notes - 2026-05-09

## Context

Cloud test report:

- `C:/Users/11/Downloads/1778310223_wxd5bc393310773a40_testcloud_result.xlsx`

Build inspected:

- `E:/GameFactory/Huahua/huahua-cocos/build/wechatgame-seperatedengine`

Branch:

- `codex/growth-slimming`

## Cloud Test Baseline

Summary sheet:

- Startup average: `4520ms`
- FPS average: `55.0`
- Memory average: `725.9MB`
- CPU average: `22.4%`
- Device count: `10`
- Suggested optimization devices: `10`
- Startup performance score: `46`
- Runtime performance score: `83`
- Network performance score: `100`
- Compatibility score: `99`

Startup detail highlights:

- iPhone 11: total `7397ms`, code package download `4386ms`, code injection `525ms`, first render `167ms`
- vivo Y50: total `6832ms`, code package download `2715ms`, code injection `543ms`, first render `249ms`
- OPPO A97: total `5682ms`, code package download `3006ms`, code injection `522ms`, first render `216ms`
- HUAWEI Mate 60 Pro+: total `1299ms`, code package download `0ms`, code injection `284ms`, first render `86ms`

Current judgment:

- The low startup score is mainly driven by package download time and startup loading volume.
- Network performance itself is clean in this report: no failed download, no excessive URL, no uncached-download issue.
- Runtime FPS is acceptable overall; startup remains the next comparison target.

## Build Package Findings

Before post-build preload optimization, `src/settings.json` had:

```json
"preloadBundles": [{"bundle":"resources"},{"bundle":"main"}]
```

The build has four WeChat subpackages:

- `subpackages/garden`: `2,754,578` bytes
- `subpackages/main`: `735,049` bytes
- `subpackages/resources`: `244,727` bytes
- `subpackages/internal`: `173,242` bytes

Main package size excluding `subpackages/`:

- `1,303,853` bytes, about `1.243 MiB`

Startup package estimate before optimization:

- Main package + `main` preload + `resources` preload = `2,283,629` bytes, about `2.178 MiB`

Startup package estimate after optimization:

- Main package + `main` preload = `2,038,902` bytes, about `1.944 MiB`

## Action Taken

Executed:

```powershell
cd E:\GameFactory\Huahua\huahua-cocos
npm run optimize:wechat-preload -- wechatgame-seperatedengine
```

Result:

```text
build\wechatgame-seperatedengine\src\settings.json: updated preloadBundles ["resources","main"] -> ["main"]
```

Confirmed final `preloadBundles`:

```json
{"bundle":"main"}
```

This is a build-output-only change under `build/wechatgame-seperatedengine/src/settings.json`. It does not change source gameplay code.

## Suspicious First-Package Files

### `cocos-js/physics-2d-box2d.js`

Size:

- `373,584` bytes

Current finding:

- Project engine settings have `physics-2d` disabled.
- Source and scene search did not find usage of `RigidBody2D`, `Collider2D`, `PhysicsSystem2D`, `BoxCollider2D`, `CircleCollider2D`, or related 2D physics APIs.
- Current build output still has `cocos-js/cc.js` directly depending on `./physics-2d-box2d.js` and `./physics-2d-framework.js`.

Conclusion:

- Gameplay does not appear to need it.
- Do not delete it directly from the current build, because `cc.js` still imports it.
- Next optimization should test Cocos build options or engine module erasure so `cc.js` stops importing it.

### `cocos-js/assets/spine-*.wasm`

Size:

- `205,175` bytes

Current finding:

- Project engine settings have `spine` disabled.
- Source and scene search did not find Spine component/API usage.
- The specific generated wasm filename did not show a clear direct reference in build JS/settings.

Conclusion:

- It appears unnecessary for current gameplay.
- It is a safer post-build cleanup candidate than `physics-2d-box2d.js`, but should only be removed in an A/B build and verified in WeChat Developer Tools with cache cleared.

## Upload Checklist For This Round

Before uploading the next cloud test build:

```powershell
cd E:\GameFactory\Huahua\huahua-cocos
npm run typecheck
npm run validate:levels
npm run optimize:wechat-preload -- wechatgame-seperatedengine
```

Then open in WeChat Developer Tools:

```text
E:\GameFactory\Huahua\huahua-cocos\build\wechatgame-seperatedengine
```

Manual checks:

- Clear cache and compile once.
- Confirm the game enters normally.
- Confirm console has no missing file errors.
- Confirm `src/settings.json` still has only `main` in `preloadBundles`.

## Next Cloud Test Comparison Points

When the new cloud test result is available, compare against this baseline:

- Startup average: target lower than `4520ms`
- Startup performance score: target higher than `46`
- Code package download time: primary target for reduction
- iPhone 11 total startup: compare against `7397ms`
- vivo Y50 total startup: compare against `6832ms`
- OPPO A97 total startup: compare against `5682ms`
- Memory average: compare against `725.9MB`
- Compatibility: confirm no new black screen/JSError

If startup remains low after preload optimization, next candidates:

1. A/B build with `experimentalEraseModules: true`.
2. Investigate why separated-engine `cc.js` still imports disabled 2D physics modules.
3. A/B post-build cleanup of unreferenced `spine` wasm assets.
4. Re-check whether the launch scene should be `Level.scene` or `Home.scene` for the reviewed version.
