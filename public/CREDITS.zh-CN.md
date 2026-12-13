# 地图来源与署名

## 其他地图

[逐图核对记录和来源](https://github.com/dingyuxin0904/tarkov-field-map/blob/main/MAP-REVIEW.md)列出了各地图参考的社区图纸。新增墙体、门、楼梯和通道为局部示意，实际门锁状态和通行条件请以游戏为准。森林与灯塔新增的五个楼层仅涵盖部分建筑。中心区、海关、立交桥、储备站的可选在线详图由 Tarkov.dev 提供。

海关、中心区、立交桥、实验室、灯塔、储备站、海岸线、塔科夫街区、码头和森林的矢量底图来自 [Shebuka 与 Tarkov.dev SVG Maps 贡献者](https://github.com/the-hideout/tarkov-dev-svg-maps/tree/5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178)。项目调整了文件名、空白字符、显示比例、配色、线宽和楼层透明度。矢量图及其改编沿用 [CC BY-NC-SA 4.0](./MAP-LICENSE.md) 许可和[原项目使用条件](https://github.com/the-hideout/tarkov-dev-svg-maps/blob/5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178/README.md)。

2026 年 12 月 13 日整理的地图范围、朝向、楼层高度、图块地址和地标参考了 [Tarkov.dev 地图配置](https://github.com/the-hideout/tarkov-dev/blob/a2e6f5a1505ed725ca55620ce41c363d6f4ecded/src/data/maps.json)。配置适用[英文署名页中的 MIT 许可](./CREDITS.md)。撤离、转移、门锁和可能的物资位置来自 [Tarkov.dev 公开数据](https://json.tarkov.dev/regular/maps)。名称采用公开中英文文本和项目补译。

在线底图由 [Tarkov.dev](https://tarkov.dev/) 提供。配置中破冰船署名 [TarkovBOT.eu](https://tarkovbot.eu/)，实验室和迷宫署名 Tarkov.dev，海关和储备站署名 Shebuka。在线图块的权利归相应作者所有。浏览器直接请求当前视野的图块，服务方可见所访问的地图、楼层、缩放和图块范围。截图、文件名、个人标记和解析出的坐标均留在本机。

- 相邻的同名撤离点合并显示，有独立阵营坐标时按筛选结果定位。已排除中心区数据中三个属于其他地图的越界撤离点。部分有效触发区位于图纸边界之外。参照[实验室 Wiki](https://escapefromtarkov.fandom.com/wiki/The_Lab) 仅显示 PMC 撤离。
- [码头剧情撤离](https://escapefromtarkov.fandom.com/wiki/Terminal)缺少公开的登船触发坐标，标记指向通往栈桥的入口。破冰船的 16 层甲板按约 185 米见方的范围估算。实验室和海关三楼在图块加载失败时使用较早的本地示意图，可能缺少部分通道。
- 海岸线高层判定限定在疗养院范围内，并校正了街区 Scav 检查站和破冰船直升机坪的楼层。坡道、山地和重叠楼层仍可能出现误差。新增地图在原图上叠加局部墙体和通道示意，尚未逐门实测。补绘图层沿用 [CC BY-NC-SA 4.0 许可](./MAP-LICENSE.md)。物资和容器按工厂所述规则整理，实际刷新、可用撤离点与通行条件以当局游戏为准。

## 工厂平面图

工厂底图由 Shebuka 和 Tarkov.dev SVG Maps 社区贡献者绘制。本项目使用原始 SVG，在显示时缩放底图，并按所选楼层调整图层的可见性和透明度。[原始地图及使用版本](https://github.com/the-hideout/tarkov-dev-svg-maps/blob/5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178/Factory.svg)

底图采用知识共享「署名－非商业性使用－相同方式共享 4.0 国际」许可。原作者的使用条件也包含对作弊软件的限制。[许可说明](https://creativecommons.org/licenses/by-nc-sa/4.0/) · [随附许可原文](./MAP-LICENSE.md) · [原项目使用条件](https://github.com/the-hideout/tarkov-dev-svg-maps/blob/5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178/README.md)

网页会调整楼层配色、边界轮廓和墙线粗细，便于辨认门洞和通道。调整后的地图沿用 CC BY-NC-SA 4.0 许可。

2026 年 12 月 13 日，我们对照[日文塔科夫 Wiki](https://wikiwiki.jp/eft/FACTORY) 收录的 [RE3MR 工厂二维地图 v1.7C](https://reemr.se/factory/)，按原始 SVG 的坐标补绘了四层的部分墙线、地面边界、立柱、门洞、翻越口和下落口。补绘图层与调整后的底图共同署名 RE3MR、Shebuka 及原 SVG 项目贡献者，沿用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 许可。项目未收录参考图原图。图形为示意，无法表示实时门锁状态、开门方向或所有障碍物。

## 工厂点位

2026 年 12 月 13 日整理的点位来自 [Tarkov.dev 地图数据](https://json.tarkov.dev/regular/maps)及[物品名称](https://json.tarkov.dev/regular/items_en)。坐标保留两位小数，资源点按高度估算楼层。已排除底图范围外的资源点和仅包含宣传海报的散落物资记录。每个散落物资点最多列出三件示例，同一柜体内的抽屉合并显示。

撤离与转移条件参考了[工厂 Wiki](https://escapefromtarkov.fandom.com/wiki/Factory)和 [Tarkov.help 撤离指南](https://tarkov.help/en/map/factory/extractions)。标记代表入口或大致触发位置。庭院大门的触发区中心超出底图，因此标记放在底图边缘。不同资料对 0 号门钥匙要求的记录有差异。可用出口、钥匙要求和物资刷新以游戏内实际情况为准。

本次采用 [Wiki 撤离表](https://wikiwiki.jp/eft/FACTORY)列出的 8 个地点，结合 [Tarkov.dev](https://json.tarkov.dev/regular/maps) 校对 4 处锁门和 3 号门的两个触发区中心。全部视图沿用 Scav 的中心点，PMC 筛选使用同一门厅内的 PMC 中心点。

- 走私者小道需要暗号为 Ark 的纸条。Wiki 列出双方，白天数据只列出 PMC，因此 Scav 后带问号。
- 白天数据列出了 2 号门，Wiki 撤离表和 RE3MR 地图都未将其列为撤离点，网页仅作为地标展示。
- 本次查阅的 Wiki 和 RE3MR 地图均未标注 0 号门需要钥匙。请核对当局撤离列表和门锁状态。

[前端依赖许可全文](./CREDITS.md)

## 坐标与地标

地图边界、旋转角度、楼层高度范围和部分地标坐标来自 Tarkov.dev 的地图配置。这些配置数据采用 MIT 许可，版权归 Oskar Risberg（2019）所有。[地图配置及使用版本](https://github.com/the-hideout/tarkov-dev/blob/cb95cc7b7da8562944d79e4d06b2a7744dbe0128/src/data/maps.json) · [英文署名与 MIT 许可全文](./CREDITS.md)

《逃离塔科夫》是 Battlestate Games 的商标。塔科夫战术地图由社区独立开发。
