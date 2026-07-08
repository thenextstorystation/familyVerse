/**
 * Generated placeholder "photographs" for seeded memories — warm illustrated
 * scenes so the gallery feels alive before real photos are uploaded.
 * file format: "seed:<scene>:<n>"
 */

const SCENES: Record<string, (n: number) => string> = {
  hills: (n) => `
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffe9c9"/><stop offset="100%" stop-color="#ffd4a8"/>
    </linearGradient></defs>
    <rect width="800" height="600" fill="url(#sky)"/>
    <circle cx="${170 + n * 40}" cy="150" r="58" fill="#ffb13d" opacity="0.9"/>
    <path d="M0 340 Q 200 ${210 + n * 12} 420 330 T 800 300 V600 H0 Z" fill="#7fae72" opacity="0.75"/>
    <path d="M0 420 Q 260 ${300 + n * 8} 520 410 T 800 390 V600 H0 Z" fill="#4f8a63"/>
    <path d="M0 510 Q 300 430 800 490 V600 H0 Z" fill="#2f6b4f"/>
    <ellipse cx="380" cy="240" rx="130" ry="34" fill="#ffffff" opacity="0.55"/>
    <ellipse cx="580" cy="200" rx="90" ry="26" fill="#ffffff" opacity="0.45"/>`,
  tea: (n) => `
    <rect width="800" height="600" fill="#dff1f7"/>
    <circle cx="650" cy="120" r="48" fill="#fff3d6"/>
    ${Array.from({ length: 7 }, (_, i) => `
      <path d="M0 ${210 + i * 58} Q 400 ${180 + i * 58 + (i % 2 ? 26 : -8)} 800 ${215 + i * 58} V ${268 + i * 58} Q 400 ${238 + i * 58 + (i % 2 ? 26 : -8)} 0 ${268 + i * 58} Z"
        fill="${i % 2 ? "#5c9e6b" : "#4a8a5c"}"/>`).join("")}
    <circle cx="${240 + n * 30}" cy="330" r="14" fill="#ff6b57"/>
    <rect x="${230 + n * 30}" y="342" width="20" height="26" rx="8" fill="#e8503c"/>`,
  campfire: () => `
    <rect width="800" height="600" fill="#2c2440"/>
    <circle cx="400" cy="620" r="420" fill="#4a3050" opacity="0.8"/>
    <circle cx="400" cy="600" r="300" fill="#6b3e52" opacity="0.7"/>
    ${Array.from({ length: 18 }, (_, i) => `<circle cx="${(i * 137) % 800}" cy="${40 + ((i * 83) % 180)}" r="${2 + (i % 3)}" fill="#fff8ec" opacity="0.8"/>`).join("")}
    <ellipse cx="400" cy="520" rx="220" ry="36" fill="#1d1830"/>
    <path d="M370 470 Q 400 380 430 470 Q 415 500 385 500 Z" fill="#ffb13d"/>
    <path d="M385 475 Q 400 420 415 475 Q 408 492 392 492 Z" fill="#ff6b57"/>
    <rect x="340" y="490" width="120" height="14" rx="7" fill="#5a3a22"/>
    <circle cx="300" cy="470" r="22" fill="#3a2a1c"/><circle cx="500" cy="470" r="22" fill="#3a2a1c"/>`,
  house: () => `
    <rect width="800" height="600" fill="#dff1f7"/>
    <rect y="430" width="800" height="170" fill="#8fbc7a"/>
    <rect x="180" y="250" width="440" height="190" fill="#fdefd8" stroke="#c47b3a" stroke-width="5"/>
    <path d="M150 260 L400 130 L650 260 Z" fill="#b5543b"/>
    <path d="M175 250 L400 140 L625 250 Z" fill="#d96a4a"/>
    <rect x="360" y="330" width="80" height="110" fill="#7a4a28" rx="4"/>
    <rect x="230" y="300" width="70" height="64" fill="#bfe3ee" stroke="#c47b3a" stroke-width="4"/>
    <rect x="500" y="300" width="70" height="64" fill="#bfe3ee" stroke="#c47b3a" stroke-width="4"/>
    <circle cx="120" cy="380" r="60" fill="#4f8a63"/><rect x="112" y="400" width="16" height="60" fill="#5a3a22"/>
    <circle cx="690" cy="370" r="70" fill="#4f8a63"/><rect x="682" y="400" width="16" height="66" fill="#5a3a22"/>`,
  mango: () => `
    <rect width="800" height="600" fill="#fff3d6"/>
    <rect x="370" y="330" width="60" height="270" rx="18" fill="#7a4a28"/>
    <circle cx="400" cy="240" r="180" fill="#4f8a63"/>
    <circle cx="280" cy="290" r="110" fill="#5c9e6b"/>
    <circle cx="520" cy="290" r="110" fill="#5c9e6b"/>
    ${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${270 + (i * 61) % 300}" cy="${200 + (i * 47) % 160}" rx="14" ry="19" fill="#ffb13d" stroke="#e79415" stroke-width="2"/>`).join("")}
    <ellipse cx="400" cy="580" rx="240" ry="24" fill="#e8d5ae"/>`,
};

export function renderSeedScene(file: string): string | null {
  const m = /^seed:([a-z]+):(\d+)$/.exec(file);
  if (!m) return null;
  const scene = SCENES[m[1]];
  if (!scene) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">${scene(Number(m[2]))}</svg>`;
}
