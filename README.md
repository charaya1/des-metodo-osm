# Método de extracción de la red vial de OpenStreetMap

Este repositorio publica **el método** con que la plataforma de gestión de emergencias obtiene la red vial de OpenStreetMap (OSM) para sus demostraciones, como exige la licencia ODbL 1.0, §4.6, cuando se usa en público una base de datos derivada.

> Datos: © colaboradores de OpenStreetMap, disponibles bajo la [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Más información en https://www.openstreetmap.org/copyright.

## Qué hace
1. Envía **una sola consulta** a la [Overpass API](https://overpass-api.de/) con los caminos (`way` con etiqueta `highway`) de un rectángulo.
2. Conserva solo estos tipos de `highway`: motorway, motorway_link, trunk, trunk_link, primary, primary_link, secondary, secondary_link, tertiary, tertiary_link, residential, unclassified, living_street, service, pedestrian, footway, path, steps, cycleway y track.
3. Guarda cada camino como una línea GeoJSON con su `highway` y, si lo tiene, su `name`. No agrega ni corrige datos.
4. Anota en el archivo la fecha de extracción, la fecha de la base de OSM, la fuente, la licencia, el rectángulo y la consulta exacta.

La consulta tiene esta forma (el rectángulo va como sur, oeste, norte, este):

```
[out:json][timeout:180];way["highway"~"^(motorway|...|track)$"](S,O,N,E);out geom;
```

## Cómo usarlo
Requiere Node 18 o superior; no tiene dependencias.

```bash
node extraer-vias.mjs <minLon> <minLat> <maxLon> <maxLat> <salida.geojson>
```

Rectángulos usados:

| Zona | minLon | minLat | maxLon | maxLat | Cómo se obtuvo |
|---|---|---|---|---|---|
| Comuna de Marchigüe (O'Higgins), con un margen de unos 5 km | -71.93403 | -34.57323 | -71.39948 | -34.16084 | Envolvente del límite comunal de la Cartografía del Censo 2024 del INE (capa `Comunal_CPV24`, CUT 06204) más 0,045° de latitud y 0,055° de longitud |
| Zona piloto Valparaíso y Viña del Mar | -71.74244 | -33.21291 | -71.38309 | -32.94531 | Envolvente del polígono de la zona piloto |

Ejemplo:

```bash
node extraer-vias.mjs -71.93403 -34.57323 -71.39948 -34.16084 vias-marchigue.geojson
```

## Qué no incluye
- La construcción del grafo para calcular rutas en la simulación se documentará aquí cuando exista.
- Los datos extraídos no se versionan en este repositorio; cualquiera puede regenerarlos con el script.

## Licencia
- Los datos que produce este script son de OpenStreetMap y se rigen por la ODbL 1.0.
- El código de este repositorio se publica bajo la licencia MIT (ver `LICENSE`).
