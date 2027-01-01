import {installInk} from './paint-r2.module.js';
import {installGrade} from "./road-field.module.js";
import {alignPlaza} from "./rc-plaza-data.js";
// 実際の線路の形。距離程 s (m) から、位置・高さ・向きを求める。
// 座標は x = 東、y = 上、z = 南。高さは標高 (m) をもとにする。
import { hermite } from "./curve.js?v=90";
import { Places } from "./places.js?v=90";
import { shopData } from "./shops.js?v=90";
import { Terrain } from "./terrain.js?v=90";

export class Route {
  constructor(data) { Object.assign(this, data); }

  /** 距離程 s の位置。線路の端より先は、まっすぐ延ばす。h はレールの高さ、g は足元の地面の高さ、deck は地面からレールまでの高さ。 */
  at(s) {
    const last = this.x.length - 1;
    const i = Math.min(last - 1, Math.max(0, Math.floor(s / this.step)));
    const t = s / this.step - i;
    const mix = (list) => list[i] + (list[i + 1] - list[i]) * t;
    const level = (list) => (t >= 0 && t <= 1 ? mix(list) : list[t < 0 ? 0 : last]);
    const deck = level(this.h), g = level(this.g);
    /** 点の上を通る曲線。端より先は、まっすぐ。 */
    const bow = (list) => (t < 0 || t > 1 ? mix(list) : hermite(list[i], list[i + 1], (list[i + 1] - (list[i - 1] ?? 2 * list[i] - list[i + 1])) / 2, ((list[i + 2] ?? 2 * list[i + 1] - list[i]) - list[i]) / 2, t));
    return { x: bow(this.x), z: bow(this.z), h: deck + g, g, deck };
  }

  /** (x, z) にいちばん近い線路の距離程。 */
  nearest(x, z) {
    let best = Infinity, at = 0;
    for (let i = 0; i < this.x.length; i++) {
      const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2;
      if (d < best) { best = d; at = i; }
    }
    return Math.min(this.end, at * this.step);
  }

  /** 距離程 s での進む向き。0 が +z、左へ曲がると増える。 */
  angle(s) {
    const a = this.at(s - this.step), b = this.at(s + this.step);
    return Math.atan2(b.x - a.x, b.z - a.z);
  }
}

export async function loadRoute() {
  const open = async (name) => {
    const response = await fetch(new URL(`data/${name}?v=19`, import.meta.url));
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return response;
  };
  const read = async (name) => (await open(name)).json();
  const unzip = async (name) => {
    // Eight cacheable pieces of one gzip stream. Decompress in file order.
    const stream = name === "field.bin"
      ? new Blob(await Promise.all(Array.from({length:8}, async (_,i) =>
          (await open("field-"+i+".bin")).arrayBuffer()))).stream()
      : (await open(name)).body;
    return new Response(stream.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  };
  const [heights, route, buildings, roads, props, lines, traffic, water, head, overpasses, roofs, places, shops, rcGrade, rcNet, rcInkData] = await Promise.all([unzip("terrain.bin"), ...["route.json", "buildings.json", "roads.json", "props.json", "lines.json", "traffic.json", "water.json", "terrain.json", "overpasses.json", "roofs.json", "places.json"].map(read), shopData(),open("grades.bin").then(r=>r.arrayBuffer()),unzip("field.bin"),unzip("ink.bin")]);
  installInk(rcInkData);
  const terrain = new Terrain(head, heights);
  terrain.useRaw=false;installGrade(terrain,rcGrade,rcNet);
  terrain.rcStops=traffic.rcStops;
  const axis = new Route({ ...route, g: head.g });
  alignPlaza(axis,buildings,roads,traffic);
  const elevated=new Set([10466, 10806, 16425, 16484, 16486, 16487, 16508]);
  roads.roads=roads.roads.filter((_,i)=>!elevated.has(i));
  return { route: axis, buildings, roads, props, lines: terrain.raise(lines), traffic, water, terrain, overpasses, roofs, places: new Places(places), shops };
}
