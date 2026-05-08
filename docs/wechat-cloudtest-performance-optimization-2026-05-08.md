# 微信小游戏云测性能优化记录（2026-05-08）

## 云测结论

报告文件：

- `C:/Users/11/Downloads/1778152826_wxd5bc393310773a40_testcloud_result.xlsx`

本轮云测核心指标：

- 启动耗时均值：`4790ms`
- FPS 均值：`56.0`
- 内存均值：`741.3MB`
- CPU 均值：`21.7%`
- 启动性能评分：`47`
- 运行性能评分：`79`
- 网络性能评分：`100`
- 兼容性评分：`100`

设备侧表现：

- 10 台设备全部建议优化。
- 主要问题是启动性能未达建议值。
- 部分设备同时提示运行性能未达建议值。
- 网络和兼容性没有失败项。

## 判断

这次性能问题优先级不是网络，也不是明显 JS 异常。

主要压力来自：

1. 启动阶段代码包下载和资源加载成本偏高。
2. 花房资源预热一次性拉取整套主题图层，容易推高内存和切场景负担。
3. 首页花房图层需要等整套分层资源完成后才进入完整渲染，首屏容错不够轻。

## 已做优化

### 1. 收缩花房入口预热

修改文件：

- `assets/scripts/presentation/level/LevelSceneRoot.ts`

原逻辑：

- 第 4 关后开始后台预热花房入口资源。
- 预热时会把当前花房主题的整套 `artResources` 全部加入加载队列。
- 如果主题有十几张分层图，进入花房前就会提前加载整套资源。

新逻辑：

- 优先只预热当前可展示的主题卡图。
- 如果没有主题卡图，再只预热 `houseComplete` 或 `portraitComplete` 中的一张主图。
- 不再在关卡页提前加载整套花房分层图。

预期收益：

- 降低关卡结束到花房的资源峰值。
- 降低后台预热对低端机内存的压力。
- 减少不必要的 bundle spriteFrame 加载。

### 2. 花房主图先到先显示

修改文件：

- `assets/scripts/presentation/home/HomeSceneTypes.ts`
- `assets/scripts/presentation/home/HomeSceneRoot.ts`

原逻辑：

- 注册主题需要等 `framesReady` 为 true。
- `framesReady` 只有整套主题资源全部加载完成后才会变成 true。
- 任意一个分层图未完成，花房大图就会进入等待/隐藏状态。

新逻辑：

- 新增 `heroFrameReady`。
- `houseComplete` 或 `portraitComplete` 任意一个主图加载成功后，就允许先显示花房主视觉。
- 分层图后续继续加载，完成后再进入完整分层表现。

预期收益：

- 降低首屏等待感。
- 避免因为非首屏必要图层阻塞花房主视觉。
- 对第 5 关进花房的体感等待更友好。

### 3. 主题卡独立资源接入

修改文件：

- `assets/scripts/presentation/home/ThemeCardAssetRegistry.ts`
- `assets/bundles/garden/theme-cards/theme-card-manifest.json`
- `assets/bundles/garden/theme-cards/*.png`

新增主题卡：

- `wind-bell-hill-classic`
- `wind-bell-hill-breeze`
- `wind-bell-hill-chime`
- `luminous-harbor-classic`
- `luminous-harbor-tide`
- `luminous-harbor-festival`

说明：

- 这 6 张目前是过渡资源。
- 目的不是替代即梦正式美术，而是先让第 4、5 章主题卡脱离旧主题卡占位。
- 后续即梦正式图可以直接替换同名 PNG。

## 同步修复

本轮验证中再次确认：

- `5x5-gentle` 模板池已补足。
- 当前源码可生成 `100` 个主线 runtime 关卡。
- 最后一关为 `CH05-L020 / 10x10-dense`。

如果微信开发者工具仍报：

```text
Bucket 5x5-gentle needs at least 8 plans, only 7 configured.
```

说明当前工具里运行的是旧构建产物或旧缓存，需要重新构建微信小游戏版本，并清理开发者工具缓存后再测。

## 验证

已执行：

```bash
npm run typecheck
```

结果：

- 通过。

已执行 runtime 校验：

- `getMainLevelCount() = 100`
- `buildMainlineCampaignBucketEntries('live').length = 100`
- 最后一关：`CH05-L020`
- 最后 bucket：`10x10-dense`

## 下一轮云测观察点

重新构建微信小游戏包后，重点看：

1. 启动耗时均值是否低于 `4790ms`。
2. 低端机 `华为畅享10 Plus` 的总耗时是否明显下降。
3. 内存均值是否低于 `741MB`。
4. 内存峰值是否低于本轮最高的 `1151MB`。
5. iPhone 12 mini 的 FPS 是否从 `49` 回升。

如果下一轮启动耗时仍高，下一步优先拆：

- 首包代码体积
- bundle 分包配置
- 首页首次渲染节点数量
- 未使用资源是否仍进入主包
