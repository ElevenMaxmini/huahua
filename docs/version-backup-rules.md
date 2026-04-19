# Huahua Cocos 关键版本备份规则

更新时间：2026-04-20

## 1. 目标

这套规则只服务一件事：让 `huahua-cocos` 在重迁移过程中始终有可回退的“关键版本点”，避免再次出现玩法、教程、输入和布局混改后无法回到稳定状态的问题。

## 2. 备份载体

关键版本备份统一使用两层：

1. `git commit`
2. `annotated tag`

不再只依赖口头说明、文件时间戳或临时目录备份。

## 3. 必须打快照的时机

以下节点一律要打快照，不能跳过：

1. 完成一次大清理或回退后，形成新的重建基线时。
2. 某个场景骨架首次达到“能打开、能运行、不报错”时。
3. 某个页面布局首次达到“结构稳定，可继续精修”时。
4. 教程流程首次达到“能完整走通”时。
5. 正式关卡首次达到“能完整游玩并结算”时。
6. 准备重写高风险模块前。
说明：高风险模块包括输入判定、教程状态机、关卡推进、棋盘坐标映射、场景层级重组。
7. 用户确认“当前版本可接受，可以继续往下做”后。

## 4. 命名规则

快照标签使用英文短语，格式尽量稳定：

- `baseline-reset-after-spec`
- `skeleton-level-scene-runnable`
- `layout-level-page-stable`
- `tutorial-flow-playable`
- `mainline-first-playable`
- `pre-input-refactor`
- `stable-level-ui-v1`

要求：

1. 名称只描述当前里程碑，不写模糊词。
2. 一个快照只表达一个阶段结果。
3. 重构前快照统一使用 `pre-` 前缀。
4. 用户验收通过的快照统一使用 `stable-` 前缀。

## 5. 执行方式

项目内统一使用：

```powershell
npm run snapshot -- -Label "baseline-reset-after-spec"
```

如果需要补充说明：

```powershell
npm run snapshot -- -Label "pre-input-refactor" -Message "before rebuilding board input flow"
```

脚本会自动执行：

1. `git add -A`
2. 创建快照提交
3. 创建同名时间戳标签

## 6. 本项目的建议节奏

本轮重迁移建议至少保留这些快照：

1. `baseline-reset-after-spec`
2. `skeleton-level-scene-runnable`
3. `layout-level-page-stable`
4. `tutorial-flow-playable`
5. `mainline-first-playable`
6. `stable-level-core-loop-v1`

## 7. 额外规则

1. 同一天内如果连续处理同一个高风险模块，进入下一轮重写前也要先打快照。
2. 没有快照，不进入下一轮大改。
3. 用户明确说“先这样，继续下一个模块”时，默认视为应创建稳定快照。
