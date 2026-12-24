/** Pictures and shortcuts shown on the trip planner before a trip is planned. */
import { adventuresFor } from "./adventures";
import { findDestination } from "./destinations";

/** [label, activity name in adventures.ts, picture] */
export const ACTIVITY_CARDS: [string, string, string][] = [
  ["Paragliding", "Paragliding", "card-adventure.jpg"],
  ["Trekking", "Trekking", "act-trekking.jpg"],
  ["Camping", "Camping", "act-camping.jpg"],
  ["River Rafting", "River Rafting", "act-rafting.jpg"],
  ["Zipline", "Ziplining", "act-zipline.jpg"],
  ["Rock Climbing", "Rock Climbing", "act-climbing.jpg"],
];

/** Label -> [what to look for in a sight's name or kind, picture] */
export const SIGHT_CARDS: Record<string, [RegExp, string]> = {
  Waterfalls: [/\bfalls?\b|waterfall/i, "dest-shillong.jpg"],
  Lakes: [/\blake|\bdam\b|reservoir|boat/i, "dest-kodaikanal.jpg"],
  Viewpoints: [/view|peak|\bpoint\b|\btop\b|\bnose\b|\brock\b|seat/i, "dest-netarhat.jpg"],
  "Tea & Gardens": [/\btea\b|garden|\bpark\b/i, "dest-ooty.jpg"],
  Wildlife: [/wildlife|national park|sanctuary|\bzoo\b|elephant|tiger|\bbird/i, "dest-kaziranga.jpg"],
  "Historical Sites": [/heritage|fort|palace|monument|museum|temple|church|basilica|ruins|monastery|observatory|castle/i, "dest-khajuraho.jpg"],
};
export const matchesSight = (label: string, place: { name: string; kind: string }) => SIGHT_CARDS[label]?.[0].test(`${place.name} ${place.kind}`) ?? true;

/** False only when we know the landscape there does not suit the activity. */
export const suits = (activity: string, to: string) => {
  const d = findDestination(to);
  return !d || adventuresFor(d.terrain).some((a) => a.name === activity);
};
