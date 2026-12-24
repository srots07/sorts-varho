import { APPLE_MARK, GOOGLE_MARK, SKYLINE } from "@vahro/core/data/loginContent";

export const Icon = ({ path, size = 20 }: { path: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
);
export const Google = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">{GOOGLE_MARK.map(([d, fill]) => <path key={fill} d={d} fill={fill} />)}</svg>
);
export const Apple = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d={APPLE_MARK} fill="#000" /></svg>
);
export const Skyline = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 600 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <path d={SKYLINE} fill="#0f6b63" />
    <path d={SKYLINE} fill="#0f6b63" opacity=".18" transform="translate(0 168) scale(1 -1)" />
  </svg>
);
