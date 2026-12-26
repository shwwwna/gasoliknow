import theme from "../data/map-theme.json";
import { toGeoJson } from "./map.js";

/** The branded Mapbox style in a page theme's colours, with the route in it. "@name" in the JSON is a palette colour. */
export function mapStyle(name, line) {
  const palette = theme.palettes[name];
  const style = JSON.parse(JSON.stringify(theme.style), (_, v) => (typeof v === "string" && v[0] === "@" ? palette[v.slice(1)] : v));
  style.sources.route.data = toGeoJson(line);
  return style;
}
