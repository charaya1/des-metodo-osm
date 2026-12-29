#!/usr/bin/env node
// Extrae la red vial de OpenStreetMap dentro de un rectángulo (bbox) con UNA consulta a Overpass
// y la guarda como GeoJSON. Sin dependencias: Node 18 o superior.
// Datos: © colaboradores de OpenStreetMap, ODbL 1.0 (https://www.openstreetmap.org/copyright).
//
// Uso: node extraer-vias.mjs <minLon> <minLat> <maxLon> <maxLat> <salida.geojson>
import { writeFileSync } from "node:fs";

const OVERPASS_URL = process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter";
const USER_AGENT = "overpass-extract-script/1.0";
const TIMEOUT_MS = 180_000;

// Valores de `highway` que se conservan; los demás no se descargan.
export const HIGHWAYS = [
  "motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link",
  "secondary", "secondary_link", "tertiary", "tertiary_link",
  "residential", "unclassified", "living_street", "service",
  "pedestrian", "footway", "path", "steps", "cycleway", "track",
];

export function construirConsulta([minLon, minLat, maxLon, maxLat], timeoutS = 180) {
  // Overpass usa (sur, oeste, norte, este).
  return `[out:json][timeout:${timeoutS}];way["highway"~"^(${HIGHWAYS.join("|")})$"](${minLat},${minLon},${maxLat},${maxLon});out geom;`;
}

export function aGeoJson(r, { fecha, bbox, consulta }) {
  const features = r.elements
    .filter((e) => e.type === "way" && e.tags?.highway && (e.geometry?.length ?? 0) >= 2)
    .map((e) => ({
      type: "Feature",
      id: `way/${e.id}`,
      properties: { highway: e.tags.highway, ...(e.tags.name ? { name: e.tags.name } : {}) },
      geometry: { type: "LineString", coordinates: e.geometry.map((p) => [p.lon, p.lat]) },
    }));
  return {
    type: "FeatureCollection",
    extraccion: {
      fecha,
      osm_base: r.osm3s?.timestamp_osm_base,
      fuente: "OpenStreetMap vía Overpass API",
      licencia: "ODbL 1.0, © colaboradores de OpenStreetMap",
      bbox,
      consulta,
    },
    features,
  };
}

async function main() {
  const [a, b, c, d, salida] = process.argv.slice(2);
  const bbox = [a, b, c, d].map(Number);
  if (bbox.some((n) => !Number.isFinite(n)) || !salida) {
    console.error("Uso: node extraer-vias.mjs <minLon> <minLat> <maxLon> <maxLat> <salida.geojson>");
    process.exit(2);
  }
  const consulta = construirConsulta(bbox);
  const res = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: { "User-Agent": USER_AGENT, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: consulta }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Overpass respondió ${res.status}`);
  if (!res.headers.get("content-type")?.includes("json")) throw new Error("Overpass no devolvió JSON; no se escribió el archivo.");
  const json = await res.json();
  if (typeof json.remark === "string") throw new Error(`Overpass informó un problema: ${json.remark}. No se escribió el archivo.`);
  if (!Array.isArray(json.elements) || json.elements.length === 0) throw new Error("Overpass devolvió cero elementos; no se escribió el archivo.");
  const fecha = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
  const geojson = aGeoJson(json, { fecha, bbox, consulta });
  writeFileSync(salida, JSON.stringify(geojson));
  console.log(`${geojson.features.length} vías, fecha ${fecha} (base OSM ${geojson.extraccion.osm_base}) -> ${salida}`);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("extraer-vias.mjs")) {
  main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
