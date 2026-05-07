# Shader Rollback Code Check - 2026-05-07

## Context

After testing a holographic shader effect on theme cards and the flowerhouse sunflower back, the project was restored to the non-shader version using the local backup:

`backups/pre-holographic-shader-20260507-081031/pre-shader`

## Conclusions

- The live project has been restored to the non-shader version for the touched code files.
- `assets/scripts/presentation/home/HomeSceneRoot.ts` and `types/cc.d.ts` match the `pre-shader` backup by file hash.
- No shader-related identifiers remain in those code files, including `holographic`, `Holo`, `theme-card-holographic`, `hologramParams`, and `GardenPuzzleSunflowerHoloRoot`.
- `assets/resources/effects` and `assets/resources/effects.meta` were removed from the live project.
- `npm run typecheck` passed after the rollback.

## Garden Bundle Note

The `garden` asset bundle migration is intentional for the WeChat mini game subpackage build. Missing legacy resources under the new bundle path are expected because those assets belong to an obsolete garden plan and were intentionally removed.

Do not revert the bundle migration as part of shader cleanup.

## Cleanup Decisions

- `tools/cocos-mcp-stdio-proxy.log` is a local runtime/debug log, not MCP configuration.
- The log file is still kept locally for debugging, but it has been removed from Git tracking with `git rm --cached`.
- `.gitignore` now ignores `tools/cocos-mcp-stdio-proxy.log` so future log growth does not pollute commits.

## Refactor Decision

No business-code refactor is recommended right now.

The garden bundle loading code is slightly verbose in its local typing, but it is working and is tied to the WeChat mini game subpackage path. A type-only cleanup can be considered later if bundle loading is expanded, but it should not be changed just for cosmetic cleanup.
