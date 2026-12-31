import { wktToGeoJSON } from '@terraformer/wkt';

/**
 * Whether a metadata value is a bounding box, e.g. {east=45.0, south=34.5, north=72.0, west=-25.0}
 * @param value
 */
export function isBoundingBoxValue(value: string): boolean {
  return /^\s*{.*}\s*$/.test(value);
}

/**
 * Whether a metadata value is a WKT point, e.g. POINT(21.0122 52.2297)
 * @param value
 */
export function isWktPointValue(value: string): boolean {
  return /^\s*point\b/i.test(value);
}

/**
 * Parse a GeoJSON point from a metadata value containing a WKT string
 * @param value
 * @private
 */
export function parseGeoJsonFromMetadataValue(value): any {
  const point = undefined;
  value = value.replace(/\+/g, '');
  try {
    return wktToGeoJSON(value.toUpperCase());
  } catch (e) {
    console.warn(`Could not parse point from WKT string: ${value}, error: ${(e as Error).message}`);
  }
  return point;
}
