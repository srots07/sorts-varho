import type { DistrictWarnings, OfficialAlert, TripData } from "../api";

export interface DepartureWindowInput {
  startDate: string;
  weather?: TripData["weather"] | null;
  warnings?: DistrictWarnings | null;
  alerts?: OfficialAlert[] | null;
}

export interface DepartureWindowResult {
  status: "clear" | "caution";
  severity?: "red" | "orange";
  reason?: string;
  suggestedDate?: string;
}

const SEVERE = new Set(["red", "orange"]);

export function assessDepartureWindow(input: DepartureWindowInput): DepartureWindowResult {
  const { startDate, weather, warnings, alerts } = input;
  const severeDays = new Map<string, { severity: "red" | "orange"; reason: string }>();

  for (const w of warnings?.days ?? []) {
    if (SEVERE.has(w.colour)) {
      const sev = w.colour as "red" | "orange";
      const prev = severeDays.get(w.date);
      if (!prev || sev === "red") {
        severeDays.set(w.date, { severity: sev, reason: w.text });
      }
    }
  }

  const severeAlert = (alerts ?? []).find((a) => SEVERE.has(a.colour));
  const startWarning = severeDays.get(startDate);

  if (!startWarning && !severeAlert) {
    return { status: "clear" };
  }

  const severity: "red" | "orange" =
    startWarning?.severity === "red" || severeAlert?.colour === "red" ? "red" : "orange";
  const reason = startWarning?.reason ?? severeAlert?.type ?? severeAlert?.text ?? "Severe weather alert";

  const clearDay = (weather ?? [])
    .filter((d) => d.date > startDate)
    .sort((a, b) => a.date.localeCompare(b.date))
    .find((d) => !severeDays.has(d.date));

  return {
    status: "caution",
    severity,
    reason,
    suggestedDate: clearDay?.date,
  };
}
