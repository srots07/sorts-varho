/** Public address and contact of the website, set where it is hosted. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";
