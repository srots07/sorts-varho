import { slugOf } from "@vahro/core/data/explore";

export const guideHref = (name: string) => `/explore/${slugOf(name)}`;
export const planHref = (name: string) => `/?for=${encodeURIComponent(name)}`;
