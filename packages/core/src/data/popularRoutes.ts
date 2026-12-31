export interface PopularRoute {
  slug: string;
  from: string;
  to: string;
  km: number;
  hours: number;
  days: number;
  approxBudget: number;
}

export const POPULAR_ROUTES: PopularRoute[] = [
  { slug: "hyderabad-to-araku-valley", from: "Hyderabad", to: "Araku Valley", km: 660, hours: 12, days: 4, approxBudget: 12000 },
  { slug: "hyderabad-to-srisailam", from: "Hyderabad", to: "Srisailam", km: 215, hours: 5, days: 2, approxBudget: 5500 },
  { slug: "bengaluru-to-coorg", from: "Bengaluru", to: "Coorg", km: 265, hours: 6, days: 3, approxBudget: 9500 },
  { slug: "delhi-to-manali", from: "Delhi", to: "Manali", km: 540, hours: 11, days: 5, approxBudget: 15000 },
  { slug: "mumbai-to-lonavala", from: "Mumbai", to: "Lonavala", km: 85, hours: 2, days: 2, approxBudget: 6000 },
  { slug: "pune-to-mahabaleshwar", from: "Pune", to: "Mahabaleshwar", km: 120, hours: 3, days: 2, approxBudget: 6500 },
  { slug: "chennai-to-pondicherry", from: "Chennai", to: "Pondicherry", km: 155, hours: 3.5, days: 2, approxBudget: 7000 },
];
