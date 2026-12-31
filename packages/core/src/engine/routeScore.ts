import type { AirQuality, DistrictWarnings, OfficialAlert, TripData } from "../api";

export interface RouteScoreInput {
  weather?: TripData["weather"] | null;
  warnings?: DistrictWarnings | null;
  alerts?: OfficialAlert[] | null;
  air?: AirQuality | null;
}

export type RouteScoreLabel = "Good to Go" | "Proceed with Caution" | "Consider Waiting";

export interface RouteScoreResult {
  score: number;
  label: RouteScoreLabel;
  factors: string[];
}

export function calculateRouteScore(input: RouteScoreInput): RouteScoreResult {
  let score = 100;
  const factors: string[] = [];

  const maxRain = Math.max(0, ...(input.weather ?? []).map((w) => w.rain ?? 0));
  if (maxRain >= 40) {
    score -= 25;
    factors.push(`Heavy rain (${Math.round(maxRain)} mm)`);
  } else if (maxRain >= 15) {
    score -= 10;
    factors.push(`Moderate rain (${Math.round(maxRain)} mm)`);
  }

  const warningColours = (input.warnings?.days ?? []).map((d) => d.colour);
  if (warningColours.includes("red")) {
    score -= 40;
    factors.push("IMD red warning");
  } else if (warningColours.includes("orange")) {
    score -= 25;
    factors.push("IMD orange warning");
  } else if (warningColours.includes("yellow")) {
    score -= 10;
    factors.push("IMD yellow warning");
  }

  const alertColours = (input.alerts ?? []).map((a) => a.colour);
  if (alertColours.includes("red")) {
    score -= 35;
    factors.push("SACHET red alert");
  } else if (alertColours.includes("orange")) {
    score -= 20;
    factors.push("SACHET orange alert");
  }

  const aqi = input.air?.aqi;
  if (typeof aqi === "number") {
    if (aqi > 300) {
      score -= 20;
      factors.push(`Severe AQI (${aqi})`);
    } else if (aqi > 200) {
      score -= 10;
      factors.push(`Poor AQI (${aqi})`);
    }
  }

  score = Math.max(0, Math.min(100, score));
  const label: RouteScoreLabel =
    score >= 80 ? "Good to Go" : score >= 50 ? "Proceed with Caution" : "Consider Waiting";

  return { score, label, factors };
}
