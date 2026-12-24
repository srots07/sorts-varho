/** Sign-in helpers shared by the website and the app. */

export type Provider = "google" | "apple" | "phone";

/**
 * Whether a sign-in method is switched on in the Supabase project. Checking first avoids
 * sending the user to a raw error page. Unknown (network trouble) counts as on, so the
 * real error from Supabase is shown instead of a guess.
 */
export async function providerEnabled(url: string, anonKey: string, provider: Provider): Promise<boolean> {
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: anonKey } });
    if (!res.ok) return true;
    const settings = (await res.json()) as { external?: Partial<Record<Provider, boolean>> };
    return settings.external?.[provider] !== false;
  } catch {
    return true;
  }
}

/** "98765 43210" or "+91 9876543210" → "+919876543210"; null if it is not an Indian mobile number. */
export function indianMobile(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "").replace(/^(\+91|91(?=\d{10}$)|0)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

export const notEnabled = (name: string) => `${name} login is not turned on yet. Enable it in Supabase → Authentication → Providers.`;
