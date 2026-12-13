# 地图来源与署名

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
