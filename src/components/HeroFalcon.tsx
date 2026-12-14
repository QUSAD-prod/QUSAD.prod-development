/** A matching astern silhouette while the primary renderer starts, or if WebGL is off. */
export function HeroFalcon() {
  return (
    <svg viewBox="0 0 280 112" className="hero__falcon" fill="none" focusable="false" aria-hidden="true">
      <defs>
        <linearGradient id="rear-titanium" x1="0" x2="0" y1="0" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#727f95" />
          <stop offset=".52" stopColor="#4a5971" />
          <stop offset=".71" stopColor="#242e43" />
          <stop offset="1" stopColor="#101827" />
        </linearGradient>
        <linearGradient id="rear-ion" x1="28" x2="252" y1="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#35567d" />
          <stop offset=".16" stopColor="#60b6f0" />
          <stop offset=".46" stopColor="#bfe7ff" />
          <stop offset=".77" stopColor="#88d5ff" />
          <stop offset="1" stopColor="#35567d" />
        </linearGradient>
      </defs>
      <path d="M5 55 18 42l44-9 24-7 25 2 15-7 31 1 11 7 28 1 20 7 12-10 29-3 15 7 3 19
        -19 13-27 4-18 17-64 8-47 1-63-11L7 67z" fill="url(#rear-titanium)" stroke="#566681" strokeWidth="1.5" />
      <path d="M248 28h12l11 6v10l-18 3-10-10z" fill="#192943" stroke="#69849a" strokeWidth=".8" />
      <path d="M18 45q120-20 238 1l-9 26q-110 25-218-1z" fill="#25304a" />
      <path d="M22 51q116-16 229 1l-5 14q-109 24-216 0z" fill="url(#rear-ion)" />
      <path d="M30 57q103-12 213 1m-210 6q110 19 207 0" stroke="#bbebfb" strokeWidth="1.5" opacity=".8" />
      <path d="m43 76 35 6m124-1 35-7M93 84l26 4h40l28-4" stroke="#738eaa" strokeWidth="1.3" opacity=".8" />
    </svg>
  );
}
