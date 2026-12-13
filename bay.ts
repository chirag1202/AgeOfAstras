// Cross-street coordinates are shared by navigation, paving, people and vehicles.
// A gentler northern curve keeps the legacy Worli junction and the bhel cart fixed.
export function bay(z: number) {
  if (z <= 90 || z >= 338) return 0;
  return z < 184
    ? -7 * Math.sin(((z - 90) * Math.PI) / 94) ** 2
    : -31 * Math.sin(((z - 184) * Math.PI) / 154) ** 2;
}
export function bearing(z: number) {
  return Math.atan((bay(z + 0.1) - bay(z - 0.1)) * 5);
}
export function roadX(z: number, offset: number) {
  return bay(z) + offset / Math.cos(bearing(z));
}
export function seaEdge(z: number) {
  return roadX(z, -14.6);
}
