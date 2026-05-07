# Huahua 版本里程碑规则 v1（2026-05-07）

## 1. 目标

这份规则用于统一 `Huahua` 项目的版本打点方式，解决下面几个问题：

- 什么时候只需要普通 commit
- 什么时候必须做 snapshot
- milestone 应该怎么命名
- 发版前后应该保留哪些关键回退点

核心原则只有一句话：

**里程碑不是“改过代码”，而是“形成了一个可运行、可验证、可继续推进的版本点”。**

## 2. 版本分层

项目版本记录分成 3 层：

### 2.1 普通 commit

用于记录日常开发过程中的细小变更。

适用场景：

- 小范围 UI 调整
- 单个 bug 修复
- 文案替换
- 单文件逻辑修改
- 中间过程代码保存

不要求：

- 一定可作为回退版本
- 一定可交给他人继续生产

### 2.2 snapshot

用于记录一个阶段性稳定点。

适用场景：

- 一轮需求完整闭环
- 一组相关修复已完成并验证
- 一个系统已经能稳定运行
- 需要给后续美术、运营、测试继续接力

要求：

- 主流程可运行
- 本轮目标真实完成
- 回退到这个点后仍有意义

### 2.3 release milestone

用于记录发布相关的重要版本点。

适用场景：

- 提审前
- 提审后
- 正式上线前
- 上线问题热修后

要求：

- 具备明确业务语义
- 可作为线上问题回溯基准
- 必须带简洁说明

## 3. 什么情况下必须打 snapshot

满足下面任意一条，就应该打 snapshot：

1. **主线结构发生阶段变化**
   - 例如：20 关扩到 40 关、40 关扩到 100 关
   - 例如：chapter 4/5 runtime 接通

2. **核心体验问题被成组修复**
   - 例如：广告链路修复
   - 例如：花房引导修复
   - 例如：结算卡改版 + 图标统一

3. **数值基线被正式改写**
   - 例如：阳光-体力循环定版
   - 例如：前 20 关资源投放定版

4. **内容生产可以开始接力**
   - 例如：主题定义完成
   - 例如：即梦 brief 定版
   - 例如：占位资源链路已跑通

5. **准备尝试风险较高的改动**
   - 例如：大规模重排关卡
   - 例如：改主循环数值
   - 例如：替换关键资源组织方式

## 4. 什么情况下不要打 snapshot

下面这些情况只需要普通 commit，不需要 snapshot：

- 只改了一个小视觉问题
- 改动还没做完
- 代码能编过，但主流程没验证
- 只是临时试验一个方案
- 只是讨论结论落文档，还没进逻辑

## 5. 里程碑命名规则

统一使用：

```text
snapshot-YYYYMMDD-HHMMSS-主题
```

其中“主题”必须写**业务结果**，不要写模糊动作。

### 5.1 好的命名

- `mainline-1-100-runtime-live`
- `flowerhouse-loop-baseline-v1`
- `wechat-release-fixes-round-1`
- `chapter-4-5-theme-production-ready`
- `economy-reward-balance-v1`

### 5.2 不好的命名

- `fix-bug`
- `update-code`
- `change-ui`
- `adjust-something`
- `test-shader`

## 6. milestone 分类建议

为了让后续 tag 更好读，主题建议优先落在这 5 类之一：

1. **mainline**
   - 关卡结构、章节 rollout、难度节奏

2. **flowerhouse**
   - 花房、插画点亮、主题、阳光循环

3. **economy**
   - 体力、金币、奖励、广告收益、商业化数值

4. **release**
   - 微信小游戏上线问题、兼容修复、提审版本

5. **content**
   - 美术生产接入、主题资产、图标统一、表现资源切换

## 7. 提交与 snapshot 的使用规则

建议按下面方式使用：

### 日常开发中

- 小改动直接普通 commit
- 一轮工作还没闭环，不要急着 snapshot

### 完成一个完整任务后

- 先验证
- 再普通 commit 整理代码
- 确认这个点值得回退时，再做 snapshot

### 有较高风险改动前

- 先 snapshot
- 再开始大改

这是为了避免回退时只能回到太远的旧版本。

## 8. 发版前必须具备的 milestone

每次微信小游戏发版前，至少要保留下面 4 个 milestone：

1. **最近一个稳定主干版本**
   - 例：`mainline-1-100-runtime-live`

2. **最近一个数值基线版本**
   - 例：`flowerhouse-loop-baseline-v1`

3. **最近一个发版修复版本**
   - 例：`wechat-release-fixes-round-1`

4. **当前提审版本**
   - 例：`wechat-review-build-2026-05-xx`

这样做的作用是：

- 可以回退玩法结构
- 可以回退数值
- 可以回退上线修复
- 可以精准定位本次提审内容

## 9. 发版后的里程碑规则

上线后建议新增两类 snapshot：

### 9.1 热修快照

适用于：

- 广告不出
- 引导卡死
- 结算异常
- 奖励发放错误

命名建议：

- `release-hotfix-ads-round-1`
- `release-hotfix-guide-freeze-round-1`

### 9.2 数据回收快照

适用于：

- 埋点接通
- 数值调优一轮完成
- 关键漏斗问题修正

命名建议：

- `economy-tuning-based-on-live-data-v1`
- `funnel-fix-after-week1-data`

## 10. 当前项目建议采用的强制打点节点

从现在开始，下面这些节点建议设为强制 snapshot：

1. 主线章节扩容完成
2. 花房数值循环重定版
3. 广告/商业化链路改动完成
4. 微信提审前
5. 提审被拒后完成整改
6. 正式上线前
7. 上线后一轮热修完成

## 11. 当前项目建议的实际命名模板

后面直接按这组模板用就行：

```text
mainline-xx-runtime-live
mainline-pacing-rebalance-vx
flowerhouse-loop-baseline-vx
flowerhouse-theme-production-ready
economy-balance-vx
wechat-release-fixes-round-x
wechat-review-build-YYYYMMDD
release-hotfix-xxx-round-x
```

## 12. 本项目当前已形成的一个有效里程碑示例

本轮已经有一个合格的 milestone：

- `snapshot-20260507-155709-chapter-4-5-runtime-100-and-theme-brief`

它符合 milestone 标准，因为它同时满足：

- chapter 4/5 runtime 已接通
- 100 关可验证
- 模板池已补齐到可运行
- 主题 brief 已可交给即梦继续生产

## 13. 执行口径

后续执行时，按下面这套简单判断：

### 只需要普通 commit

- 改动小
- 没闭环
- 不需要回退

### 需要 snapshot

- 已闭环
- 可运行
- 值得保留

### 必须 snapshot

- 要发版
- 要大改
- 要交接给下一环节

一句话收口：

**普通 commit 记录过程，snapshot 记录阶段成果，release milestone 记录业务版本。**
