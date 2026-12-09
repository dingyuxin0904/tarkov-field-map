import { ref } from "vue";

const preferenceKey = "tarkov-field-map.language";
const chinese = {
  "Tarkov Field Map": "塔科夫战术地图",
  "Escape from Tarkov": "逃离塔科夫",
  "Factory": "工厂",
  "Industrial complex · 4 levels": "工业园区 · 共四层",
  "Language": "界面语言",
  "Map details": "地图详情",
  "Floor plan": "楼层平面图",
  "Select floor": "选择楼层",
  "B1": "地下",
  "G": "一层",
  "L2": "二层",
  "L3": "三层",
  "Tunnels": "地下隧道",
  "Ground floor": "一层",
  "Second floor": "二层",
  "Third floor": "三层",
  "Landmarks": "地标",
  "Office Building": "办公楼",
  "Med Tent": "医疗帐篷",
  "Silos": "筒仓",
  "Forklifts": "叉车区",
  "Boilers": "锅炉区",
  "Pit": "地坑",
  "Underground Stash": "地下藏匿点",
  "Locker Rooms": "更衣室",
  "Servers": "服务器机房",
  "Main Office": "主办公室",
  "Rafters": "屋架走道",
  "Interactive Factory floor plan": "工厂互动平面图",
  "Factory floor plan": "工厂平面图",
  "Map controls": "地图操作",
  "Zoom in": "放大",
  "Zoom out": "缩小",
  "Fit map": "显示全图",
  "Place pin": "添加标记",
  "Undo pin": "撤销标记",
  "Pin": "标记",
  "Map credits": "地图来源与署名",
  "Loading floor plan…": "正在加载平面图…",
  "Floor plan could not load. Reload to try again.": "平面图加载失败，请刷新页面重试。",
  "Drag to pan · Scroll to zoom": "拖动平移 · 滚轮缩放",
  "Click the plan to place a pin. Esc cancels.": "点击地图添加标记，按 Esc 取消。",
  "Choose a point within the Factory plan.": "请选择工厂地图范围内的位置。",
  "Pins will last for this session only.": "浏览器暂时无法保存标记，关闭页面后标记会消失。",
  "Review capture": "查看截图位置",
  "Review a capture": "查看截图位置",
  "Last capture": "最近一次截图",
  "No capture selected": "尚未选择截图",
  "Locate capture": "定位截图",
  "Sample": "示例",
  "Capture at": "截图时间",
  "Close dialog": "关闭对话框",
  "Choose a saved Factory screenshot after a raid, or paste its filename. Only the filename is used, on this device.":
    "对局结束后，选择一张工厂地图的游戏截图，或粘贴原始文件名。文件名仅在本机解析。",
  "Screenshot filename": "截图文件名",
  "Choose PNG…": "选择 PNG 截图…",
  "Use sample": "使用示例",
  "Show on Factory map": "在工厂地图上显示",
  "This filename has no recognized raid coordinates.": "文件名中未识别到对局坐标，请使用游戏截图的原始文件名。",
  "The capture date or time is invalid.": "截图文件名中的日期或时间无效。",
  "The capture coordinates are invalid.": "截图文件名中的坐标无效。",
  "These coordinates fall outside the Factory map.": "这组坐标超出了工厂地图的范围。",
};

function initialLanguage() {
  try {
    if (localStorage.getItem(preferenceKey) === "en") return "en";
  } catch { /* The switch still works when storage is unavailable. */ }
  return "zh-CN";
}

export const language = ref(initialLanguage());

export function setLanguage(value) {
  if (value !== "zh-CN" && value !== "en") return;
  language.value = value;
  try {
    localStorage.setItem(preferenceKey, value);
  } catch { /* Keep the selection for this visit. */ }
}

export function t(source) {
  return language.value === "zh-CN" && Object.hasOwn(chinese, source) ? chinese[source] : source;
}
