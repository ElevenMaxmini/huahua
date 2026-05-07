# 4x4 / 5x5 模板补充说明 v1（2026-05-07）

## 1. 这次补模板的原因

前面的核心问题不是关卡数量不够，而是：

- `4x4` 基础母版太少
- `5x5` 前段也开始依赖旧模板变换
- 玩家容易感知到“只是旋转一下又来一关”

所以这次补模板的目标很明确：

1. 让前 20 关先吃到更多“真新模板”
2. 降低首段原型味
3. 给后续 `4x4 / 5x5` 池继续扩充留出结构

## 2. 本次新增模板

### 4x4

新增：

- `simpleC`
- `simpleD`
- `normalC`
- `normalD`

作用：

- `simpleC / simpleD` 用来丰富前 5 关建立段
- `normalC / normalD` 用来丰富第 6~10 关的 4x4 收束段

### 5x5

新增：

- `hardC`
- `hardD`

作用：

- 让第 11~20 关进入 `5x5` 时，不是只在 `hardA / hardB` 两个母版之间打转

## 3. 本次调整原则

### 3.1 优先补母版，不优先补变换

这次不是继续往库里塞更多 `flip / rotate / transpose`，而是先补轮廓明显不同的新底板。

### 3.2 小盘优先做“形状差异”

`4x4 / 5x5` 棋盘太小，玩家很容易看出重复。

所以这次更强调：

- 分区轮廓不同
- 视觉重心不同
- 开局抓手位置不同

而不是只追求“数学上可解”。

### 3.3 前段先吃真新模板，后段再少量复用

现在库顺序调整成：

- 前几关优先用 `none` 的新模板
- 后面再少量使用 `flip / rotate / transpose`

这样玩家最先接触到的部分，更像“新关卡”，不是“旧关卡翻面”。

## 4. 库顺序变化

### 4x4-gentle

现在优先顺序：

1. `simpleA`
2. `simpleB`
3. `simpleC`
4. `simpleD`
5. `simpleA flipH`
6. `simpleC flipV`

### 4x4-standard

现在优先顺序：

1. `normalA`
2. `normalB`
3. `normalC`
4. `normalD`
5. `normalA flipH`

### 4x4-dense

现在优先顺序：

1. `normalC flipV`
2. `normalD rotate180`
3. `normalA transpose`

### 5x5-gentle

现在优先顺序：

1. `hardA`
2. `hardB`
3. `hardC`
4. `hardD`
5. `hardA flipH`
6. `hardC flipV`
7. `hardB transpose`

### 5x5-standard

现在优先顺序：

1. `hardA transpose`
2. `hardB rotate180`
3. `hardC flipH`
4. `hardD flipV`
5. `hardB flipV`
6. `hardC rotate180`
7. `hardD transpose`

## 5. 这次补充解决了什么

主要解决了两件事：

1. 前 10 关 `4x4` 不再几乎全靠旧母版变换
2. 第 11~20 关进入 `5x5` 后，新增了新的家族轮廓

## 6. 还没有解决什么

这次补充还没有解决：

1. `4x4` 母版总量距离理想值仍然不够
2. `5x5` 仍然偏少，只是比之前健康
3. 没有做自动求解器层面的“唯一路径/推理层级”验证

也就是说，这次是先解决“内容观感”和“前段重复感”，不是一次性把关卡生产体系完全做满。

## 7. 下一步建议

下一步建议按这个顺序继续：

1. 先人工复盘前 20 关，确认体感重复是否明显下降
2. 再补 `5x5` 的 `gentle / standard` 母版到更接近主力池规模
3. 再开始规划 `6x6` 的真正主力模板生产规范
