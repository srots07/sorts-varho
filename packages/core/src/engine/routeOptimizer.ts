export interface StopCoord {
  lat: number;
  lng: number;
}

function haversineKm(a: StopCoord, b: StopCoord): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function totalKm(stops: StopCoord[], order: number[]): number {
  let sum = 0;
  for (let i = 1; i < order.length; i++) {
    sum += haversineKm(stops[order[i - 1]], stops[order[i]]);
  }
  return sum;
}

export function optimizeStopOrder(stops: StopCoord[]): { order: number[]; savedKm: number } {
  const n = stops.length;
  if (n <= 2) {
    return { order: stops.map((_, i) => i), savedKm: 0 };
  }

  const originalOrder = stops.map((_, i) => i);
  const originalKm = totalKm(stops, originalOrder);

  // Nearest-neighbor starting at 0
  const visited = new Set<number>([0]);
  const order = [0];
  while (order.length < n) {
    const last = stops[order[order.length - 1]];
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < n; i++) {
      if (!visited.has(i)) {
        const d = haversineKm(last, stops[i]);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
    }
    visited.add(best);
    order.push(best);
  }

  // 2-opt pass
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 1; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        const candidate = [...order.slice(0, i), ...order.slice(i, j + 1).reverse(), ...order.slice(j + 1)];
        if (totalKm(stops, candidate) + 0.01 < totalKm(stops, order)) {
          order.splice(0, n, ...candidate);
          improved = true;
        }
      }
    }
  }

  const savedKm = Math.max(0, Math.round(originalKm - totalKm(stops, order)));
  return { order, savedKm };
}
