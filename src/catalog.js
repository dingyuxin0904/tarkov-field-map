import { language } from "./language.js";

export const catalog = [
  ["factory", "Factory", "工厂", "Factory"],
  ["ground-zero", "Ground Zero", "中心区", "Landmark"],
  ["customs", "Customs", "海关", "Warehouse"],
  ["woods", "Woods", "森林", "Trees"],
  ["interchange", "Interchange", "立交桥", "ShoppingCart"],
  ["shoreline", "Shoreline", "海岸线", "Waves"],
  ["reserve", "Reserve", "储备站", "RadioTower"],
  ["lighthouse", "Lighthouse", "灯塔", "TowerControl"],
  ["streets-of-tarkov", "Streets of Tarkov", "塔科夫街区", "Building2"],
  ["the-lab", "The Lab", "实验室", "FlaskConical"],
  ["the-labyrinth", "The Labyrinth", "迷宫", "Waypoints"],
  ["terminal", "Terminal", "码头", "Ship"],
  ["icebreaker", "Icebreaker", "破冰船", "Snowflake"],
].map(([key, en, zh, icon]) => ({ key, en, zh, icon }));

export function mapName(entry) {
  return language.value === "en" ? entry.en : entry.zh;
}
