// TilawaSpace story illustrations: flat, layered vector scenes in one house style (1200×800).
// Rules: no faces anywhere. Prophets and companions are a robed figure whose head is light (نور);
// other people are faceless silhouettes. Every picture carries the TilawaSpace watermark.

const W = 1200, H = 800, HZ = 560; // canvas and horizon

let uid = 0;
const id = (p) => `${p}${++uid}`;

/* ---------------- skies ---------------- */
const SKIES = {
  day: ["#6fbfe0", "#bfe6f5", "#eaf7fb"],
  dawn: ["#2f2c6e", "#c27a9a", "#ffd2a6"],
  sunset: ["#4d2a5c", "#d8683a", "#ffc46b"],
  night: ["#08122e", "#1a2c5e", "#2e4680"],
  storm: ["#1f2c3a", "#3f5468", "#7d8f9e"],
  desertday: ["#e9a85a", "#f6d49a", "#fbecc8"],
  cave: ["#1b1410", "#2c2018", "#3a2a1e"],
  indoor: ["#f4dfc0", "#f8e8cf", "#fbf1e0"],
  sea: ["#0b2a4a", "#0f4c75", "#1d6d96"], // underwater
};

function sky(kind) {
  const c = SKIES[kind] ?? SKIES.day;
  const g = id("sky");
  let s = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".6" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${g})"/>`;
  if (kind === "night") s += stars(70, 0.95);
  if (kind === "dawn") s += stars(25, 0.5);
  if (kind === "indoor") {
    // a room: wall arches and a floor
    s += `<g opacity=".35" fill="#e6c79a">${[160, 600, 1040].map((x) => `<path d="M${x - 110} 520V250a110 110 0 0 1 220 0v270z"/>`).join("")}</g>`;
    s += `<rect y="520" width="${W}" height="280" fill="#d9b88a"/><rect y="520" width="${W}" height="10" fill="#c9a476"/>`;
    s += `<g opacity=".25" stroke="#a9845a" stroke-width="3">${Array.from({ length: 9 }, (_, i) => `<line x1="${i * 150}" y1="530" x2="${i * 150 - 120}" y2="800"/>`).join("")}</g>`;
  }
  if (kind === "cave") {
    const r = id("cv");
    s += `<defs><radialGradient id="${r}" cx=".5" cy=".42" r=".55"><stop offset="0" stop-color="#f3d38a" stop-opacity=".55"/><stop offset=".5" stop-color="#7a5a35" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${r})"/>`;
    s += `<path d="M0 0h${W}v${H}H0z M150 800C150 380 360 160 600 160s450 220 450 640z" fill="#140e0a" fill-rule="evenodd" opacity=".85"/>`;
  }
  if (kind === "sea") s += bubbles();
  return s;
}

function stars(n, op) {
  let s = `<g fill="#fff">`;
  for (let i = 0; i < n; i++) {
    const x = (i * 197 + 53) % W, y = (i * 89 + 17) % 430, r = 1 + ((i * 7) % 3) * 0.7;
    s += `<circle cx="${x}" cy="${y}" r="${r}" opacity="${(op * (0.4 + ((i * 13) % 6) / 10)).toFixed(2)}"/>`;
  }
  return s + `</g>`;
}
function bubbles() {
  let s = `<g fill="none" stroke="#bfe6ff" stroke-opacity=".35" stroke-width="3">`;
  for (let i = 0; i < 18; i++) s += `<circle cx="${(i * 173 + 40) % W}" cy="${(i * 131 + 60) % 700}" r="${6 + (i % 4) * 4}"/>`;
  return s + `</g>`;
}

/* ---------------- grounds ---------------- */
function ground(kind) {
  switch (kind) {
    case "sea": return seaWaves(HZ);
    case "deepsea": return `<rect y="660" width="${W}" height="140" fill="#0a2238"/><path d="M0 700 Q300 650 600 690 T1200 680V800H0z" fill="#123a5a"/>` + seaweed();
    case "desert": return `<path d="M0 ${HZ + 20} Q250 ${HZ - 40} 520 ${HZ + 10} T1200 ${HZ - 10}V800H0z" fill="#e8b874"/><path d="M0 ${HZ + 90} Q330 ${HZ + 20} 700 ${HZ + 80} T1200 ${HZ + 60}V800H0z" fill="#d9a35c"/><path d="M0 ${HZ + 170} Q400 ${HZ + 110} 1200 ${HZ + 160}V800H0z" fill="#c98f4a"/>`;
    case "mountains": return `<path d="M0 ${HZ}L160 300 330 ${HZ - 40} 520 260 720 ${HZ - 30} 900 320 1080 ${HZ - 60} 1200 380V800H0z" fill="#8a6a52"/><path d="M0 ${HZ + 40}L240 400 470 ${HZ + 30} 700 380 960 ${HZ + 20} 1200 420V800H0z" fill="#6e5240"/><rect y="${HZ + 120}" width="${W}" height="${H}" fill="#5c4434"/>`;
    case "hills": return `<path d="M0 ${HZ} Q300 ${HZ - 80} 620 ${HZ - 10} T1200 ${HZ - 30}V800H0z" fill="#8cc28a"/><path d="M0 ${HZ + 80} Q420 ${HZ + 10} 820 ${HZ + 70} T1200 ${HZ + 50}V800H0z" fill="#6fae6e"/><path d="M0 ${HZ + 170} Q500 ${HZ + 120} 1200 ${HZ + 160}V800H0z" fill="#5a9a5c"/>`;
    case "garden": return ground("hills") + [[110, 620, 1.1], [1060, 640, 1.2], [930, 600, 0.8]].map(([x, y, s]) => tree(x, y, s)).join("");
    case "city": return `<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="#d8b98a"/>` + town(HZ + 6, 1) + `<rect y="${HZ + 120}" width="${W}" height="${H}" fill="#c9a676"/>`;
    case "valley": return `<path d="M0 ${HZ - 140}L220 ${HZ - 260} 420 ${HZ - 120}V800H0z" fill="#9a7552"/><path d="M1200 ${HZ - 160}L960 ${HZ - 280} 760 ${HZ - 120}V800H1200z" fill="#8a6848"/><path d="M0 ${HZ + 40} Q600 ${HZ - 20} 1200 ${HZ + 40}V800H0z" fill="#d9a35c"/>`;
    case "room": return "";
    case "none": return "";
    default: return "";
  }
}

function seaWaves(y) {
  const layer = (yy, c, a) => `<path d="M0 ${yy} ${Array.from({ length: 13 }, (_, i) => `Q${i * 100 + 50} ${yy - a} ${(i + 1) * 100} ${yy}`).join(" ")} V800H0z" fill="${c}"/>`;
  return layer(y, "#2f86b6", 18) + layer(y + 60, "#2272a0", 22) + layer(y + 130, "#185d86", 26) + layer(y + 200, "#114a6c", 30);
}
function seaweed() {
  return `<g fill="#1f7a5a" opacity=".85">${[80, 260, 940, 1110].map((x) => `<path d="M${x} 800C${x - 30} 720 ${x + 30} 680 ${x} 600C${x + 40} 660 ${x + 10} 740 ${x + 20} 800z"/>`).join("")}</g>`;
}

/* ---------------- props (anchor: bottom centre, scale s) ---------------- */
const T = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;

function sun(x, y, s = 1) { const g = id("sn"); return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffe38a"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${150 * s}" fill="url(#${g})"/><circle cx="${x}" cy="${y}" r="${58 * s}" fill="#fff4bf"/>`; }
function moon(x, y, s = 1) { const g = id("mn"); return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="#fffbe6" stop-opacity=".5"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${130 * s}" fill="url(#${g})"/><path d="M${x} ${y - 55 * s}a${55 * s} ${55 * s} 0 1 0 ${48 * s} ${82 * s}a${44 * s} ${44 * s} 0 1 1 ${-48 * s} ${-82 * s}z" fill="#fdf3c8"/>`; }
function cloud(x, y, s = 1, c = "#ffffff", o = 0.9) { return T(x, y, s, `<g fill="${c}" opacity="${o}"><ellipse cx="0" cy="0" rx="110" ry="34"/><circle cx="-40" cy="-22" r="40"/><circle cx="20" cy="-34" r="50"/><circle cx="70" cy="-12" r="32"/></g>`); }
function rain(o = 0.5) { let s = `<g stroke="#cfe3f3" stroke-width="3" stroke-linecap="round" opacity="${o}">`; for (let i = 0; i < 90; i++) { const x = (i * 137) % W, y = (i * 61) % 700; s += `<line x1="${x}" y1="${y}" x2="${x - 14}" y2="${y + 38}"/>`; } return s + `</g>`; }
function rays(x, y, s = 1, c = "#fff1b8", o = 0.35) { let r = `<g opacity="${o}" fill="${c}">`; for (let i = 0; i < 12; i++) r += `<path d="M${x} ${y}L${x + Math.cos(i * 0.52) * 900 * s} ${y + Math.sin(i * 0.52) * 900 * s}L${x + Math.cos(i * 0.52 + 0.12) * 900 * s} ${y + Math.sin(i * 0.52 + 0.12) * 900 * s}z"/>`; return r + `</g>`; }
function sparkle(x, y, s = 1, c = "#fff6c8") { return T(x, y, s, `<path d="M0 -26L6 -6 26 0 6 6 0 26 -6 6 -26 0 -6 -6z" fill="${c}"/>`); }
function sparkles(n = 10, c = "#fff6c8") { let s = ""; for (let i = 0; i < n; i++) s += sparkle((i * 211 + 90) % W, (i * 97 + 60) % 420, 0.4 + (i % 3) * 0.25, c); return `<g opacity=".8">${s}</g>`; }

function tree(x, y, s = 1) { return T(x, y, s, `<rect x="-14" y="-150" width="28" height="150" rx="10" fill="#7a5134"/><circle cx="0" cy="-200" r="90" fill="#4f9a55"/><circle cx="-60" cy="-160" r="60" fill="#5aa860"/><circle cx="62" cy="-162" r="62" fill="#468c4c"/><circle cx="10" cy="-250" r="55" fill="#62b468"/>`); }
function bigTree(x, y, s = 1) { return T(x, y, s, `<path d="M-30 0C-24-90-40-160-10-230h24C40-160 26-90 34 0z" fill="#6a4128"/><g fill="#3f8a4a"><circle cx="0" cy="-300" r="130"/><circle cx="-120" cy="-240" r="90"/><circle cx="125" cy="-245" r="95"/></g><g fill="#58a85c"><circle cx="-40" cy="-330" r="80"/><circle cx="80" cy="-300" r="70"/></g><g fill="#e04b4b">${[[-90, -260], [40, -330], [110, -230], [-20, -220], [-130, -200]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="11"/>`).join("")}</g>`); }
function palm(x, y, s = 1) { return T(x, y, s, `<path d="M-8 0C-4-80 6-160 24-230l14 4C20-150 14-80 12 0z" fill="#8a5a36"/><g fill="#3f8f52"><path d="M30-228C-30-260-90-240-130-200C-80-220-30-218 30-222z"/><path d="M30-228C80-275 150-270 190-230C140-245 90-238 32-222z"/><path d="M30-228C10-290-40-320-90-320C-40-300 0-270 28-226z"/><path d="M32-228C70-300 130-320 170-300C120-298 80-270 34-224z"/><path d="M30-226C40-170 20-130 -10-110C10-150 18-190 28-226z"/></g><g fill="#7a4a1e"><circle cx="22" cy="-214" r="9"/><circle cx="38" cy="-212" r="9"/></g>`); }
function plant(x, y, s = 1) { return T(x, y, s, `<path d="M0 0V-70" stroke="#3f8a4a" stroke-width="8"/><path d="M0-40C-40-60-60-90-50-110C-20-100 0-70 0-40z" fill="#5aa860"/><path d="M0-60C40-80 60-110 50-130C20-120 0-90 0-60z" fill="#4f9a55"/>`); }
function gourd(x, y, s = 1) { return T(x, y, s, `<path d="M-200 0C-120-40-40-150 40-160C120-170 180-90 220 0z" fill="#3f8a4a"/><g fill="#62b468">${[-140, -60, 30, 120].map((a, i) => `<ellipse cx="${a}" cy="${-50 - (i % 2) * 40}" rx="55" ry="34" transform="rotate(${-20 + i * 12} ${a} ${-50 - (i % 2) * 40})"/>`).join("")}</g><g fill="#d6c46a"><ellipse cx="-30" cy="-20" rx="30" ry="22"/><ellipse cx="90" cy="-18" rx="26" ry="20"/></g>`); }
function wheat(x, y, s = 1) { let b = `<g stroke="#c99a3a" stroke-width="5" fill="#e2b54e">`; for (let i = -3; i <= 3; i++) b += `<path d="M${i * 18} 0Q${i * 22} -60 ${i * 26} -120" fill="none"/><ellipse cx="${i * 26}" cy="-130" rx="9" ry="20"/>`; return T(x, y, s, b + `</g>`); }

function ark(x, y, s = 1) { return T(x, y, s, `<path d="M-300-40h600l-70 110h-460z" fill="#7a4a26"/><path d="M-300-40h600l-10 22h-580z" fill="#9a6236"/><g stroke="#5e381c" stroke-width="4">${[-200, -100, 0, 100, 200].map((a) => `<line x1="${a}" y1="-18" x2="${a * 0.88}" y2="70"/>`).join("")}</g><rect x="-200" y="-150" width="400" height="110" rx="10" fill="#a8703f"/><path d="M-230-150L0-230 230-150z" fill="#8a5530"/><g fill="#f2d38a">${[-140, -60, 20, 100].map((a) => `<rect x="${a}" y="-120" width="44" height="40" rx="8"/>`).join("")}</g>`); }
function boat(x, y, s = 1) { return T(x, y, s, `<path d="M-160-10h320l-50 60h-220z" fill="#8a5530"/><line x1="0" y1="-10" x2="0" y2="-230" stroke="#6a4128" stroke-width="10"/><path d="M8-220L130-40H8z" fill="#f4ead2"/><path d="M-8-200L-110-50H-8z" fill="#e8dcc0"/>`); }
function whale(x, y, s = 1) { return T(x, y, s, `<path d="M-280 0C-260-120-60-170 120-120C220-90 260-40 270-10C300-40 340-70 380-60C350-30 330 0 340 40C300 20 270 10 250 20C160 90-200 100-280 0z" fill="#2f5f86"/><path d="M-260 10C-180 70 120 80 230 30C140 90-180 100-260 10z" fill="#bcd6e6"/><circle cx="-170" cy="-30" r="9" fill="#0c2236"/>`); }
function fish(x, y, s = 1, c = "#f0a43a") { return T(x, y, s, `<path d="M-40 0C-20-24 20-24 40 0C20 24-20 24-40 0z M40 0L64-18V18z" fill="${c}"/><circle cx="-22" cy="-4" r="4" fill="#222"/>`); }
function camel(x, y, s = 1, c = "#c98f4a") { return T(x, y, s, `<g fill="${c}"><path d="M-170-120C-176-160-150-180-110-182C-90-250 10-260 40-190C70-186 100-170 118-150L150-200C160-240 196-262 222-248C238-240 240-226 232-214L214-222C200-200 186-160 160-110C150-92 130-80 100-78H-140C-160-80-168-100-170-120z"/><rect x="-140" y="-90" width="20" height="90" rx="8"/><rect x="-100" y="-90" width="20" height="90" rx="8"/><rect x="50" y="-90" width="20" height="90" rx="8"/><rect x="90" y="-90" width="20" height="90" rx="8"/><path d="M-170-120C-190-110-196-80-186-60" stroke="${c}" stroke-width="10" fill="none"/></g><circle cx="214" cy="-238" r="4" fill="#3a2410"/>`); }
function ant(x, y, s = 1) { return T(x, y, s, `<g fill="#3a2418"><ellipse cx="-46" cy="-28" rx="30" ry="22"/><ellipse cx="0" cy="-30" rx="18" ry="14"/><circle cx="34" cy="-36" r="18"/></g><g stroke="#3a2418" stroke-width="5" fill="none" stroke-linecap="round"><path d="M-10-24L-34 0M0-22L0 2M10-24L30 0M46-50L64-74M40-52L50-80"/></g>`); }
function ants(x, y, s = 1) { return [-260, -160, -60, 40, 140].map((d, i) => ant(x + d * s, y - (i % 2) * 10, 0.55 * s)).join(""); }
function bird(x, y, s = 1, c = "#3a3a4a") { return T(x, y, s, `<path d="M-40 0Q-20-26 0-6Q20-26 40 0Q20-14 0 4Q-20-14-40 0z" fill="${c}"/>`); }
function birds(x, y, s = 1) { return [[0, 0], [70, -30], [140, 10], [-70, -24]].map(([a, b]) => bird(x + a * s, y + b * s, 0.8 * s)).join(""); }
function dove(x, y, s = 1) { return T(x, y, s, `<path d="M-60 0C-40-40 0-50 40-30L90-60C80-20 60 0 40 10C10 30-40 30-60 0z" fill="#fbfbf6"/><path d="M-20-20C0-80 40-110 90-100C60-80 30-50 10-20z" fill="#eeeee6"/><circle cx="50" cy="-28" r="4" fill="#333"/><path d="M70-30l16 4-16 6z" fill="#e0a43a"/>`); }
function hoopoe(x, y, s = 1) { return T(x, y, s, `<ellipse cx="0" cy="-40" rx="56" ry="34" fill="#d9925a"/><circle cx="50" cy="-70" r="26" fill="#d9925a"/><path d="M40-92L30-140 50-100 60-146 66-100 84-136 74-92z" fill="#e0a06a"/><path d="M72-70L130-64 72-62z" fill="#3a2a1e"/><g fill="#2a2a2a"><path d="M-40-50h70v10h-70z"/><path d="M-50-34h70v10h-70z"/></g><circle cx="58" cy="-74" r="4" fill="#111"/>`); }
function sheep(x, y, s = 1) { return T(x, y, s, `<g fill="#f2efe6"><circle cx="-30" cy="-60" r="34"/><circle cx="10" cy="-70" r="38"/><circle cx="45" cy="-58" r="30"/></g><ellipse cx="-70" cy="-66" rx="20" ry="24" fill="#4a3a30"/><g fill="#4a3a30"><rect x="-30" y="-36" width="10" height="36"/><rect x="30" y="-36" width="10" height="36"/></g>`); }
function cow(x, y, s = 1, fat = true) { const c = fat ? "#c9875a" : "#8a7a6a"; const r = fat ? 1 : 0.62; return T(x, y, s, `<ellipse cx="0" cy="-90" rx="${110 * r}" ry="${60 * r}" fill="${c}"/><ellipse cx="${118 * r + 10}" cy="-110" rx="34" ry="28" fill="${c}"/><g fill="${c}">${[-70, -30, 30, 70].map((a) => `<rect x="${a * r - 8}" y="-60" width="16" height="60"/>`).join("")}</g>`); }
function cat(x, y, s = 1) { return T(x, y, s, `<path d="M-50 0C-60-60-30-100 10-100C50-100 60-60 50 0z" fill="#8a7a6e"/><circle cx="10" cy="-120" r="34" fill="#8a7a6e"/><path d="M-14-146L-6-170 6-150z M26-150L36-170 40-144z" fill="#8a7a6e"/><path d="M50-10C90-20 100-60 80-80" stroke="#8a7a6e" stroke-width="10" fill="none"/>`); }
function dog(x, y, s = 1) { return T(x, y, s, `<ellipse cx="0" cy="-60" rx="80" ry="34" fill="#b08a5a"/><circle cx="90" cy="-90" r="30" fill="#b08a5a"/><path d="M96-116C120-110 126-80 112-70z" fill="#8a6a40"/><g fill="#b08a5a">${[-60, -30, 30, 60].map((a) => `<rect x="${a - 7}" y="-40" width="14" height="40"/>`).join("")}</g><path d="M-80-70C-110-90-120-110-110-120" stroke="#b08a5a" stroke-width="10" fill="none"/><path d="M110-74q10 10 0 20" stroke="#e05a6a" stroke-width="8" fill="none"/>`); }

function kaaba(x, y, s = 1) { return T(x, y, s, `<path d="M-170 0V-250L0-300 170-250V0z" fill="#141414"/><path d="M-170-250L0-300 170-250 0-228z" fill="#2a2a2a"/><path d="M-170-188L0-216 170-188V-160L0-188-170-160z" fill="#c9a24a"/><rect x="60" y="-110" width="50" height="110" fill="#c9a24a"/>`); }
function bricks(x, y, s = 1) { let b = ""; for (let r = 0; r < 4; r++) for (let c = 0; c < 6 - r; c++) b += `<rect x="${-150 + c * 52 + r * 26}" y="${-40 - r * 40}" width="48" height="36" rx="4" fill="${r % 2 ? "#b88a5a" : "#a8784a"}"/>`; return T(x, y, s, b); }
function well(x, y, s = 1) { return T(x, y, s, `<ellipse cx="0" cy="-10" rx="110" ry="30" fill="#5a4a3a"/><path d="M-110-10V-90h220V-10" fill="#9a8466"/><ellipse cx="0" cy="-90" rx="110" ry="28" fill="#b49a78"/><ellipse cx="0" cy="-90" rx="80" ry="18" fill="#2a1e14"/><path d="M-100-90V-220M100-90V-220M-110-220H110" stroke="#6a4a2e" stroke-width="12"/>`); }
function water(x, y, s = 1) { return T(x, y, s, `<path d="M0-120C30-70 50-40 50-10A50 50 0 0 1-50-10C-50-40-30-70 0-120z" fill="#5fb6e8"/><path d="M-20-30A24 24 0 0 0 0-4" stroke="#e6f6ff" stroke-width="8" fill="none"/>`); }
function spring(x, y, s = 1) { return T(x, y, s, `<ellipse cx="0" cy="0" rx="150" ry="30" fill="#5fb6e8"/><path d="M-20 0C-30-90 30-90 20 0z M-60 0C-90-60-40-80-30 0z M60 0C90-60 40-80 30 0z" fill="#8fd0f2"/>`); }
function fire(x, y, s = 1) { return T(x, y, s, `<path d="M-180 0C-200-120-100-160-110-260C-40-200-20-150-30-90C0-170 40-220 20-320C110-240 140-160 110-80C150-120 170-170 160-220C230-140 220-60 180 0z" fill="#e8542a"/><path d="M-120 0C-130-80-60-110-70-180C-20-140 0-100-10-50C20-110 50-140 40-210C100-150 110-80 90-30C120-60 130-100 130-130C170-80 160-20 130 0z" fill="#f59b2f"/><path d="M-60 0C-60-50-20-70-30-110C10-80 20-50 10-20C40-60 60-80 60-110C90-60 80-20 60 0z" fill="#ffd45a"/>`); }
function coolFire(x, y, s = 1) { return T(x, y, s, `<path d="M-180 0C-200-120-100-160-110-260C-40-200-20-150-30-90C0-170 40-220 20-320C110-240 140-160 110-80C150-120 170-170 160-220C230-140 220-60 180 0z" fill="#9fd8c2" opacity=".75"/><path d="M-120 0C-130-80-60-110-70-180C-20-140 0-100-10-50C20-110 50-140 40-210C100-150 110-80 90-30C120-60 130-100 130-130C170-80 160-20 130 0z" fill="#d8f2e6" opacity=".85"/>`) + [[-120, -140], [120, -160], [0, -260], [-60, -60], [80, -50]].map(([a, b]) => sparkle(x + a * s, y + b * s, 0.7 * s, "#ffffff")).join(""); }
function idols(x, y, s = 1) { return T(x, y, s, [[-200, 0.8], [-70, 1.1], [80, 0.9], [210, 0.7]].map(([a, k]) => `<g transform="translate(${a} 0) scale(${k})"><rect x="-34" y="-160" width="68" height="160" rx="18" fill="#8a8478"/><circle cx="0" cy="-180" r="34" fill="#9a9488"/><rect x="-50" y="-12" width="100" height="16" fill="#6a665e"/></g>`).join("")); }
function brokenIdols(x, y, s = 1) { return T(x, y, s, `<g fill="#8a8478"><path d="M-260 0l20-60 50 10 10 50z"/><path d="M-170 0l30-40 40 20-10 20z"/><circle cx="-60" cy="-14" r="18" fill="#9a9488"/><path d="M20 0l10-90 50 0 6 90z"/><path d="M120 0l26-30 40 6 4 24z"/></g><g transform="translate(70 -90)"><rect x="-40" y="-170" width="80" height="170" rx="20" fill="#8a8478"/><circle cx="0" cy="-196" r="40" fill="#9a9488"/></g><path d="M-20-40l140-180" stroke="#6a4a2e" stroke-width="14" stroke-linecap="round"/><rect x="104" y="-248" width="60" height="34" rx="6" fill="#8a8a8a" transform="rotate(-40 134 -231)"/>`); }
function palace(x, y, s = 1) { return T(x, y, s, `<rect x="-240" y="-260" width="480" height="260" fill="#c9a676"/><g fill="#b08e5e">${[-240, -80, 80].map((a) => `<rect x="${a}" y="-330" width="160" height="70"/>`).join("")}</g><g fill="#8a6a44">${[-180, -100, -20, 60, 140].map((a) => `<path d="M${a} 0v-120a40 40 0 0 1 80 0V0z"/>`).join("")}</g><g fill="#a88a5a">${Array.from({ length: 12 }, (_, i) => `<rect x="${-240 + i * 40}" y="-350" width="26" height="22"/>`).join("")}</g>`); }
function pyramid(x, y, s = 1) { return T(x, y, s, `<path d="M-260 0L0-300 260 0z" fill="#d9b06a"/><path d="M0-300L260 0H40z" fill="#c4974e"/>`); }
function house(x, y, s = 1, c = "#e8d2aa") { return T(x, y, s, `<rect x="-110" y="-160" width="220" height="160" fill="${c}"/><rect x="-120" y="-176" width="240" height="18" fill="#cdb084"/><path d="M-30 0v-80a30 30 0 0 1 60 0V0z" fill="#7a5a3a"/><rect x="50" y="-120" width="34" height="40" rx="4" fill="#f2d38a"/>`); }
function town(y, s = 1) { let b = ""; [[60, 0.8], [200, 1], [360, 0.85], [520, 1.05], [700, 0.9], [860, 1], [1020, 0.85], [1160, 0.9]].forEach(([x, k], i) => { b += house(x, y, k * s, i % 2 ? "#e2c89c" : "#ecd8b2"); }); b += mosque(620, y - 2, 0.55 * s); return b; }
function mosque(x, y, s = 1) { return T(x, y, s, `<rect x="-200" y="-200" width="400" height="200" fill="#efe2c4"/><path d="M-120-200a120 120 0 0 1 240 0z" fill="#0f5f4a"/><circle cx="0" cy="-330" r="12" fill="#c9a24a"/><rect x="-4" y="-326" width="8" height="20" fill="#c9a24a"/><rect x="230" y="-420" width="50" height="420" fill="#efe2c4"/><path d="M220-420h70l-35-60z" fill="#0f5f4a"/><rect x="-280" y="-420" width="50" height="420" fill="#efe2c4"/><path d="M-290-420h70l-35-60z" fill="#0f5f4a"/><g fill="#8a6a44">${[-140, -50, 40, 120].map((a) => `<path d="M${a} 0v-90a24 24 0 0 1 48 0V0z"/>`).join("")}</g>`); }
function rock(x, y, s = 1) { return T(x, y, s, `<path d="M-200 0C-220-120-120-220 10-220C150-220 230-120 210 0z" fill="#7a6a5a"/><path d="M-120-160C-60-200 40-210 100-180" stroke="#9a8a7a" stroke-width="14" fill="none" stroke-linecap="round"/>`); }
function cave(x, y, s = 1) { return T(x, y, s, `<path d="M-320 0C-330-180-200-330 0-330S330-180 320 0z" fill="#7a6a5a"/><path d="M-150 0C-160-110-90-190 0-190S160-110 150 0z" fill="#20160f"/>`); }
function cradle(x, y, s = 1) { return T(x, y, s, `<path d="M-140-120h280c0 80-60 120-140 120S-140-40-140-120z" fill="#b07a4a"/><path d="M-160 0C-120 30 120 30 160 0" stroke="#8a5a34" stroke-width="12" fill="none"/>`); }
function basket(x, y, s = 1) { return T(x, y, s, `<path d="M-130-60h260l-30 60h-200z" fill="#c99a5a"/><g stroke="#a8783e" stroke-width="5">${[-90, -45, 0, 45, 90].map((a) => `<line x1="${a}" y1="-60" x2="${a * 0.8}" y2="0"/>`).join("")}</g><path d="M-120-60C-60-100 60-100 120-60z" fill="#f2e6cc"/>`); }
function river(y) { return `<path d="M0 ${y} Q300 ${y - 30} 600 ${y} T1200 ${y} V800H0z" fill="#4f9fd0"/><path d="M0 ${y + 50} Q300 ${y + 30} 600 ${y + 50} T1200 ${y + 50}" stroke="#bfe3f5" stroke-width="5" fill="none" opacity=".6"/>` + `<path d="M0 ${y - 10} Q200 ${y - 60} 400 ${y - 20}" stroke="none" fill="none"/>`; }
function splitSea(x, y, s = 1) { return T(x, y, s, `<path d="M-600 0V-420C-520-440-420-400-150-380C-140-300-130-150-120 0z" fill="#2a7ab0"/><path d="M-600-420C-500-430-360-400-150-380" stroke="#bfe6ff" stroke-width="10" fill="none" opacity=".7"/><path d="M600 0V-420C520-440 420-400 150-380C140-300 130-150 120 0z" fill="#2a7ab0"/><path d="M600-420C500-430 360-400 150-380" stroke="#bfe6ff" stroke-width="10" fill="none" opacity=".7"/><path d="M-120 0L-80-380h160L120 0z" fill="#d9b88a"/><path d="M-560-300C-450-310-330-290-200-270M560-300C450-310 330-290 200-270" stroke="#9fd2f0" stroke-width="6" fill="none" opacity=".6"/>`); }
function staff(x, y, s = 1) { return T(x, y, s, `<path d="M0 0L10-300" stroke="#7a5134" stroke-width="12" stroke-linecap="round"/><path d="M10-300c20-10 30-30 20-46" stroke="#7a5134" stroke-width="12" fill="none" stroke-linecap="round"/>`); }
function crown(x, y, s = 1) { return T(x, y, s, `<path d="M-90 0V-80L-50-40 0-100 50-40 90-80V0z" fill="#e2b54e"/><rect x="-90" y="-10" width="180" height="16" fill="#c99a3a"/><g fill="#c0392b">${[-50, 0, 50].map((a) => `<circle cx="${a}" cy="-24" r="9"/>`).join("")}</g>`); }
function shield(x, y, s = 1) { return T(x, y, s, `<path d="M0-200L120-160V-80C120 0 60 40 0 60C-60 40-120 0-120-80V-160z" fill="#8a9aa6"/><path d="M0-170L90-140V-80C90-20 46 10 0 28z" fill="#a8b6c0"/><g fill="#6e7c88">${Array.from({ length: 5 }, (_, i) => `<circle cx="${-60 + i * 30}" cy="-110" r="7"/>`).join("")}</g>`); }
function sling(x, y, s = 1) { return T(x, y, s, `<circle cx="0" cy="-20" r="20" fill="#8a8478"/><path d="M-80-160Q-20-60 0-20Q20-60 80-160" stroke="#7a5134" stroke-width="6" fill="none"/>`); }
function giant(x, y, s = 1) { return T(x, y, s, `<path d="M-120 0L-90-360C-90-420-30-450 0-450S90-420 90-360L120 0z" fill="#3a3a44"/><circle cx="0" cy="-500" r="60" fill="#3a3a44"/><path d="M-70-540h140l-20-50h-100z" fill="#5a5a64"/>`); }
function book(x, y, s = 1) { const g = id("bk"); return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="#fff6c8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y - 100 * s}" r="${220 * s}" fill="url(#${g})"/>` + T(x, y, s, `<path d="M0-40C-60-90-140-100-220-80V40C-140 20-60 30 0 70z" fill="#f7efd8"/><path d="M0-40C60-90 140-100 220-80V40C140 20 60 30 0 70z" fill="#efe4c6"/><path d="M0-40V70" stroke="#c9a24a" stroke-width="6"/><g stroke="#b8a77a" stroke-width="4" opacity=".7">${[-40, -10, 20].map((k) => `<path d="M-190 ${k - 30}C-130 ${k - 44}-60 ${k - 40}-20 ${k - 14}M20 ${k - 14}C60 ${k - 40}130 ${k - 44}190 ${k - 30}"/>`).join("")}</g>`); }
function scroll(x, y, s = 1) { return T(x, y, s, `<rect x="-160" y="-110" width="320" height="200" fill="#f4e6c4"/><rect x="-180" y="-130" width="360" height="30" rx="15" fill="#c99a5a"/><rect x="-180" y="80" width="360" height="30" rx="15" fill="#c99a5a"/><g stroke="#b89a6a" stroke-width="5">${[-60, -20, 20, 60].map((k) => `<line x1="-120" y1="${k}" x2="120" y2="${k}"/>`).join("")}</g>`); }
function lamp(x, y, s = 1) { const g = id("lp"); return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".8"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y - 80 * s}" r="${200 * s}" fill="url(#${g})"/>` + T(x, y, s, `<path d="M-70-40C-70-80 70-80 70-40L50 0H-50z" fill="#c9a24a"/><path d="M60-50C100-60 110-30 90-20" stroke="#c9a24a" stroke-width="8" fill="none"/><path d="M-80-50C-100-60-110-80-100-90" stroke="#c9a24a" stroke-width="8" fill="none"/><path d="M-100-96C-96-130-80-150-70-160C-60-140-70-110-100-96z" fill="#ffb43a"/>`); }
function dates(x, y, s = 1) { return T(x, y, s, `<ellipse cx="0" cy="0" rx="120" ry="30" fill="#a8783e"/><g fill="#7a3a1e">${[[-60, -20], [-20, -30], [20, -22], [60, -28], [0, -46], [-40, -48], [40, -50]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="18" ry="11"/>`).join("")}</g>`); }
function apple(x, y, s = 1) { return T(x, y, s, `<path d="M0-30C-50-70-90-20-70 30C-50 80-10 80 0 60C10 80 50 80 70 30C90-20 50-70 0-30z" fill="#e0453a"/><path d="M0-30C0-50 10-70 20-80" stroke="#6a4128" stroke-width="7" fill="none"/><path d="M10-60C30-80 60-80 70-60C50-50 30-50 10-60z" fill="#4f9a55"/>`); }
function table(x, y, s = 1) { return T(x, y, s, `<rect x="-200" y="-90" width="400" height="20" rx="6" fill="#8a5a34"/><rect x="-180" y="-70" width="16" height="70" fill="#6a4128"/><rect x="164" y="-70" width="16" height="70" fill="#6a4128"/>`); }
function bowl(x, y, s = 1) { return T(x, y, s, `<path d="M-120-50h240c-10 50-60 70-120 70S-110 0-120-50z" fill="#e8d2aa"/><ellipse cx="0" cy="-50" rx="120" ry="20" fill="#c97a3a"/>`); }
function tap(x, y, s = 1, on = true) { return T(x, y, s, `<rect x="-200" y="-300" width="140" height="40" rx="10" fill="#9aa6ae"/><rect x="-80" y="-300" width="60" height="70" rx="10" fill="#9aa6ae"/><rect x="-110" y="-330" width="60" height="22" rx="8" fill="#7d8a92"/>` + (on ? `<path d="M-60-230C-62-150-58-80-60 0" stroke="#7fc6ee" stroke-width="22" stroke-linecap="round" opacity=".85"/>` : `<circle cx="-50" cy="-210" r="10" fill="#7fc6ee"/>`) + `<ellipse cx="-50" cy="10" rx="150" ry="24" fill="#d6e6ee"/>`); }
function door(x, y, s = 1) { return T(x, y, s, `<rect x="-90" y="-260" width="180" height="260" rx="8" fill="#e8d2aa"/><path d="M-70 0v-170a70 70 0 0 1 140 0V0z" fill="#8a5a34"/><circle cx="40" cy="-100" r="8" fill="#e2b54e"/>`); }
function bed(x, y, s = 1) { return T(x, y, s, `<rect x="-220" y="-90" width="440" height="70" rx="14" fill="#e8d2aa"/><rect x="-240" y="-150" width="40" height="150" rx="8" fill="#a8784a"/><rect x="200" y="-110" width="40" height="110" rx="8" fill="#a8784a"/><rect x="-200" y="-120" width="110" height="40" rx="16" fill="#fbf4e4"/><path d="M-90-100h280v40h-280z" fill="#9ec9e0"/>`); }
function prayerMat(x, y, s = 1) { return T(x, y, s, `<path d="M-90 0L-60-30h120L90 0z" fill="#0f5f4a"/><path d="M-70-6l20-18h100l20 18z" fill="none" stroke="#c9a24a" stroke-width="4"/>`); }
function school(x, y, s = 1) { return T(x, y, s, `<rect x="-260" y="-220" width="520" height="220" fill="#f0e0c0"/><path d="M-280-220L0-320 280-220z" fill="#c96a4a"/><g fill="#8fc6e0">${[-200, -110, 70, 160].map((a) => `<rect x="${a}" y="-170" width="60" height="60" rx="6"/>`).join("")}</g><path d="M-40 0v-110h80V0z" fill="#8a5a34"/>`); }
function trench(x, y, s = 1) { return T(x, y, s, `<path d="M-600 0L-560-60H560L600 0z" fill="#4a3424"/><path d="M-600-60H600" stroke="#8a6a4a" stroke-width="10"/><g fill="#a8845a">${[-400, -150, 120, 380].map((a) => `<path d="M${a - 80}-60C${a - 60}-120 ${a + 60}-120 ${a + 80}-60z"/>`).join("")}</g>`); }
function tools(x, y, s = 1) { return T(x, y, s, `<path d="M-40 0L40-160" stroke="#7a5134" stroke-width="12" stroke-linecap="round"/><path d="M10-170C30-200 70-200 90-170C60-180 40-175 10-170z" fill="#8a8a8a"/>`); }
function wall(x, y, s = 1) { let b = ""; for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) b += `<rect x="${-320 + c * 80 + (r % 2) * 40}" y="${-40 - r * 40}" width="76" height="36" rx="3" fill="${(r + c) % 3 ? "#b89a74" : "#a88a64"}"/>`; return T(x, y, s, b); }
function treasure(x, y, s = 1) { return T(x, y, s, `<rect x="-90" y="-80" width="180" height="80" rx="8" fill="#8a5a34"/><path d="M-90-80C-90-130 90-130 90-80z" fill="#a8703f"/><rect x="-14" y="-90" width="28" height="30" fill="#e2b54e"/><g fill="#ffd45a">${[-60, -20, 30, 70].map((a) => `<circle cx="${a}" cy="-86" r="12"/>`).join("")}</g>`); }
function wind(o = 0.6) { let s = `<g stroke="#f3e6d0" stroke-width="10" fill="none" stroke-linecap="round" opacity="${o}">`; for (let i = 0; i < 9; i++) { const y = 120 + i * 50, x = (i * 173) % 600; s += `<path d="M${x} ${y}C${x + 200} ${y - 40} ${x + 360} ${y + 40} ${x + 600} ${y}"/>`; } return s + `</g>`; }
function lightning(x, y, s = 1) { return T(x, y, s, `<path d="M0 0L-40 140 10 140-30 300 90 100 30 100 70 0z" fill="#ffe88a"/>`); }
function rainbow() { return `<g fill="none" stroke-width="26" opacity=".55">${["#e84a4a", "#f0a23a", "#f2dc4a", "#5ab45a", "#4a8ad8", "#7a5ad0"].map((c, i) => `<path d="M140 620A460 460 0 0 1 1060 620" stroke="${c}" transform="translate(0 ${i * 26}) scale(1 ${1 - i * 0.02})"/>`).join("")}</g>`; }
function hands(x, y, s = 1) { return T(x, y, s, `<g fill="#f2d2b0" stroke="#d9b08c" stroke-width="4"><path d="M-8 0C-60-10-110-60-120-130C-126-170-112-196-96-196C-84-196-78-182-76-160C-70-200-50-214-36-206C-24-200-22-186-24-170C-14-200 6-206 16-196C24-188 22-170 14-140L-8 0z"/><path d="M8 0C60-10 110-60 120-130C126-170 112-196 96-196C84-196 78-182 76-160C70-200 50-214 36-206C24-200 22-186 24-170C14-200-6-206-16-196C-24-188-22-170-14-140L8 0z"/></g>`) + sparkle(x, y - 260 * s, 0.9 * s); }
function heart(x, y, s = 1, c = "#e05a7a") { return T(x, y, s, `<path d="M0 0C-80-50-90-120-50-140C-20-150 0-130 0-110C0-130 20-150 50-140C90-120 80-50 0 0z" fill="${c}"/>`); }
function stone(x, y, s = 1) { return T(x, y, s, `<ellipse cx="0" cy="-30" rx="60" ry="34" fill="#2a2a2a"/><ellipse cx="0" cy="-30" rx="68" ry="40" fill="none" stroke="#c9c9c9" stroke-width="8"/>`); }
function cloth(x, y, s = 1) { return T(x, y, s, `<path d="M-200 0L-160-40H160L200 0z" fill="#f4ead2"/>`); }
function road(y) { return `<path d="M520 ${y}L680 ${y}L900 800H300z" fill="#c9a676"/><path d="M600 ${y + 20}V800" stroke="#e8d2aa" stroke-width="8" stroke-dasharray="30 30"/>`; }
function star11(x, y) { let s = sun(x - 160, y + 40, 0.55) + moon(x + 180, y + 30, 0.6); for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; s += sparkle(x + Math.cos(a) * 330, y + 120 + Math.sin(a) * 160, 0.9, "#fff2b0"); } return s; }

/* ---------------- people: no faces ---------------- */
// Light (نور): a prophet or a companion — a robe and, for the head, light.
function light(x, y, s = 1, robe = "#f6efe0") {
  const g = id("nr"), h = id("nh");
  return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#fff3c4"/><stop offset=".7" stop-color="#ffd76a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient><linearGradient id="${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${robe}"/><stop offset="1" stop-color="#e2d4b4"/></linearGradient></defs>`
    + T(x, y, s, `<ellipse cx="0" cy="0" rx="70" ry="12" fill="#000" opacity=".15"/><path d="M-62 0C-66-90-58-170-34-210C-20-228 20-228 34-210C58-170 66-90 62 0z" fill="url(#${h})"/><path d="M-34-210C-50-150-40-60-46 0" stroke="#d8c8a6" stroke-width="5" fill="none" opacity=".7"/><circle cx="0" cy="-262" r="110" fill="url(#${g})"/><circle cx="0" cy="-262" r="38" fill="#fffdf2"/>`);
}
// A faceless adult (not a prophet or companion); [c] = clothes.
function person(x, y, s = 1, c = "#7a5a8a", head = "turban") {
  const hat = head === "scarf" ? `<path d="M-40-232C-40-290 40-290 40-232C40-200 30-190 0-186C-30-190-40-200-40-232z" fill="${c}"/>` : `<circle cx="0" cy="-244" r="34" fill="#d9b08c"/><path d="M-38-252C-36-292 36-292 38-252C20-262-20-262-38-252z" fill="#f2efe6"/>`;
  return T(x, y, s, `<ellipse cx="0" cy="0" rx="62" ry="10" fill="#000" opacity=".15"/><path d="M-56 0C-60-80-54-160-30-200C-16-216 16-216 30-200C54-160 60-80 56 0z" fill="${c}"/>${hat}`);
}
// A faceless child: boy (kufi) or girl (hijab).
function child(x, y, s = 1, girl = false, c = girl ? "#e07a9a" : "#3f8fd0") {
  const head = girl
    ? `<path d="M-34-172C-34-222 34-222 34-172C34-146 24-134 0-130C-24-134-34-146-34-172z" fill="${c}"/><ellipse cx="0" cy="-176" rx="20" ry="24" fill="#e8c4a0"/>`
    : `<circle cx="0" cy="-176" r="28" fill="#e8c4a0"/><path d="M-28-186C-26-212 26-212 28-186z" fill="#fbfbf6"/>`;
  return T(x, y, s, `<ellipse cx="0" cy="0" rx="44" ry="8" fill="#000" opacity=".15"/><path d="M-38 0C-40-60-36-110-20-136C-10-146 10-146 20-136C36-110 40-60 38 0z" fill="${girl ? c : "#f4efe4"}"/>${girl ? "" : `<path d="M-38 0C-40-40-36-70-30-90H30C36-70 40-40 38 0z" fill="${c}" opacity=".0"/>`}${head}`);
}
function crowd(x, y, s = 1, c = "#6a5a7a") { return [[-160, 0.85], [-80, 0.95], [0, 1], [80, 0.92], [160, 0.86]].map(([d, k], i) => person(x + d * s, y, k * s, [c, "#8a6a4a", "#5a7a8a", "#7a4a4a", "#5a6a4a"][i % 5])).join(""); }
function army(x, y, s = 1) { let b = ""; for (let i = 0; i < 9; i++) b += person(x + (i - 4) * 70 * s, y + (i % 2) * 10 * s, 0.7 * s, "#4a4a58"); return b; }

/* ---------------- a child at prayer / wudu (side view, facing right — toward the qibla). No face. ---------------- */
function headSide(hx, hy, r, girl, c, rot = 0) {
  const skin = "#e8c4a0";
  const inner = girl
    ? `<path d="M${hx - r - 8} ${hy + r + 26}C${hx - r - 14} ${hy - r * 0.2} ${hx - r * 0.7} ${hy - r - 10} ${hx + 2} ${hy - r - 8}C${hx + r + 8} ${hy - r - 6} ${hx + r + 10} ${hy + r * 0.2} ${hx + r * 0.9} ${hy + r * 0.9}L${hx + r * 0.6} ${hy + r + 26}z" fill="${c}"/><ellipse cx="${hx + r * 0.42}" cy="${hy + 3}" rx="${r * 0.48}" ry="${r * 0.68}" fill="${skin}"/>`
    : `<circle cx="${hx}" cy="${hy}" r="${r}" fill="${skin}"/><path d="M${hx - r - 1} ${hy - r * 0.28}C${hx - r} ${hy - r * 1.18} ${hx + r} ${hy - r * 1.18} ${hx + r + 1} ${hy - r * 0.28}C${hx + r * 0.3} ${hy - r * 0.48} ${hx - r * 0.4} ${hy - r * 0.48} ${hx - r - 1} ${hy - r * 0.28}z" fill="#fbfbf6"/>`;
  return rot ? `<g transform="rotate(${rot} ${hx} ${hy})">${inner}</g>` : inner;
}
function childPose(x, y, s = 1, girl = false, pose = "stand", c) {
  c = c ?? (girl ? "#7a6ad0" : "#3f8fd0");
  const robe = girl ? c : "#f4efe4", dark = girl ? shadeOf(c) : "#ddd6c6", skin = "#e8c4a0";
  const arm = (d, w = 15) => `<path d="${d}" stroke="${dark}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hand = (hx, hy, r = 8) => `<circle cx="${hx}" cy="${hy}" r="${r}" fill="${skin}"/>`;
  const shadow = (rx = 60) => `<ellipse cx="0" cy="2" rx="${rx}" ry="9" fill="#000" opacity=".16"/>`;
  const standing = `<path d="M-32 0C-36-56-32-104-18-130C-10-142 14-142 22-130C34-104 36-56 32 0z" fill="${robe}"/><path d="M-12-128C-18-90-16-40-18 0" stroke="${dark}" stroke-width="4" fill="none" opacity=".6"/>`;
  let b = "";
  switch (pose) {
    case "stand": // qiyam: right hand over the left on the chest
      b = shadow(46) + standing + arm("M2-126C-2-110 6-100 26-100") + arm("M-2-122C0-104 10-96 30-96") + hand(32, -98) + headSide(4, -164, 28, girl, c); break;
    case "raise": // takbir: hands raised to the ears
      b = shadow(46) + standing + headSide(2, -164, 28, girl, c) + arm("M2-126C22-128 30-150 30-168") + hand(32, -174); break;
    case "ruku": // bowing: back level, hands on the knees
      b = shadow(70) + `<path d="M-30 0C-32-40-30-76-24-98L24-98C28-74 28-38 26 0z" fill="${robe}"/><path d="M-30-92C-34-116-18-126 0-126L86-124C100-122 102-96 90-92L-2-84z" fill="${robe}"/>` + arm("M78-104C62-86 40-66 26-54") + hand(22, -52) + headSide(118, -112, 26, girl, c, 90); break;
    case "sujud": // prostration: forehead, nose, hands, knees and toes on the ground; the back raised
      b = shadow(110) + `<path d="M-120 0C-122-18-106-28-86-28H-42C-54-50-62-80-56-100C-50-120-22-122-4-110L54-62C68-52 70-36 58-28C40-30 12-40-12-50C-22-38-18-14-8 0z" fill="${robe}"/><path d="M-50-96C-40-70-30-50-14-44" stroke="${dark}" stroke-width="4" fill="none" opacity=".5"/>` + headSide(82, -26, 24, girl, c, 122) + arm("M46-54C56-36 66-18 78-8") + `<ellipse cx="90" cy="-5" rx="14" ry="6" fill="${skin}"/>`; break;
    case "sit": // sitting for the tashahhud: the right forefinger raised
      b = shadow(70) + `<path d="M-64 0C-66-26-50-40-20-42L56-40C70-38 72-16 70 0z" fill="${robe}"/><path d="M-40-36C-46-92-34-122-12-130C8-136 26-122 28-96L32-36z" fill="${robe}"/>` + arm("M6-112C20-86 34-64 48-48") + hand(52, -46) + `<path d="M56-50L64-72" stroke="${skin}" stroke-width="6" stroke-linecap="round"/>` + headSide(4, -160, 28, girl, c); break;
    case "salam": // the closing salam: sitting, head turned to the right
      b = shadow(70) + `<path d="M-64 0C-66-26-50-40-20-42L56-40C70-38 72-16 70 0z" fill="${robe}"/><path d="M-40-36C-46-92-34-122-12-130C8-136 26-122 28-96L32-36z" fill="${robe}"/>` + arm("M6-112C20-86 34-64 48-48") + hand(52, -46) + headSide(-2, -160, 28, girl, c, -14); break;
    case "dua": // hands raised, palms up
      b = shadow(46) + standing + arm("M4-124C24-118 40-128 46-146") + `<path d="M36-150C40-166 58-166 60-152C58-146 46-142 36-150z" fill="${skin}"/>` + headSide(2, -164, 28, girl, c, -6); break;
    case "wash": // washing the hands: arms forward
      b = shadow(46) + standing + arm("M4-124C26-114 48-108 66-104") + hand(72, -104, 9) + headSide(2, -164, 28, girl, c, 6); break;
    case "face": // washing the face
      b = shadow(46) + standing + arm("M4-124C30-128 40-148 34-164") + `<ellipse cx="30" cy="-166" rx="10" ry="13" fill="${skin}"/>` + headSide(0, -164, 28, girl, c, 4); break;
    case "head": // wiping the head
      b = shadow(46) + standing + arm("M2-126C28-140 30-176 14-196") + hand(10, -196, 9) + headSide(0, -164, 28, girl, c); break;
    case "feet": // washing the feet, sitting on a low stool
      b = `<rect x="-60" y="-40" width="70" height="40" rx="8" fill="#a8784a"/>` + shadow(80) + `<path d="M-50-36C-56-92-44-120-22-128C-2-132 16-120 18-96L20-36z" fill="${robe}"/><path d="M-40-46L40-46C56-46 60-30 56 0H34C32-16 22-22 0-24L-40-26z" fill="${robe}"/>` + `<ellipse cx="56" cy="-6" rx="18" ry="9" fill="${skin}"/>` + arm("M0-110C24-80 40-40 50-16") + hand(52, -14) + headSide(-6, -156, 28, girl, c, 10); break;
    case "read": // holding a book
      b = shadow(46) + standing + `<path d="M24-112L60-122L64-84L28-74z" fill="#0f5f4a"/><path d="M28-108L58-116" stroke="#c9a24a" stroke-width="3"/>` + arm("M4-124C20-110 30-100 30-92") + hand(30, -90) + headSide(2, -164, 28, girl, c, 14); break;
    case "give": // giving with the right hand
      b = shadow(46) + standing + arm("M4-124C26-116 52-112 70-114") + hand(76, -114) + `<circle cx="84" cy="-122" r="10" fill="#e2b54e" stroke="#c99a3a" stroke-width="3"/>` + headSide(2, -164, 28, girl, c); break;
    case "eat": // sitting on the floor at a meal
      b = shadow(70) + `<path d="M-64 0C-66-26-50-40-20-42L56-40C70-38 72-16 70 0z" fill="${robe}"/><path d="M-40-36C-46-92-34-122-12-130C8-136 26-122 28-96L32-36z" fill="${robe}"/>` + arm("M6-112C24-96 46-84 66-80") + hand(72, -80) + headSide(4, -160, 28, girl, c, 10); break;
    case "sleep": // lying on the right side
      b = `<path d="M-120 0C-124-30-100-46-60-46H90C110-46 118-20 110 0z" fill="${robe}"/>` + `<rect x="-160" y="-30" width="60" height="30" rx="12" fill="#fbf4e4"/>` + headSide(-118, -44, 26, girl, c, -80); break;
    default:
      b = shadow(46) + standing + headSide(2, -164, 28, girl, c);
  }
  return T(x, y, s, b);
}
function shadeOf(hex) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.round(v * 0.78)); return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, "0")}`; }
// A grown-up at prayer (the father leading, side view): same poses, bigger, white thobe and kufi.
function adultPose(x, y, s = 1, pose = "stand", c = "#f4efe4") { return childPose(x, y, s * 1.35, false, pose, c); }

/* ---------------- more things ---------------- */
function mihrab(x, y, s = 1) { return T(x, y, s, `<path d="M-170 0V-300a170 170 0 0 1 340 0V0z" fill="#e9d3a8"/><path d="M-120 0V-280a120 120 0 0 1 240 0V0z" fill="#0f5f4a"/><path d="M-120-280a120 120 0 0 1 240 0" stroke="#c9a24a" stroke-width="10" fill="none"/><g fill="#c9a24a" opacity=".55">${[-80, -40, 0, 40, 80].map((a) => `<path d="M${a}-200l12 20-12 20-12-20z"/>`).join("")}</g>`); }
function lantern(x, y, s = 1, c = "#e2b54e") { const g = id("ln"); return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y - 90 * s}" r="${150 * s}" fill="url(#${g})"/>` + T(x, y, s, `<path d="M0-230V-200" stroke="#8a6a3a" stroke-width="5"/><path d="M-24-200h48l-10-14h-28z" fill="${c}"/><path d="M-44-180C-50-120-40-60 0-40C40-60 50-120 44-180z" fill="#ffd56a" opacity=".9"/><path d="M-44-180C-50-120-40-60 0-40C40-60 50-120 44-180z" fill="none" stroke="${c}" stroke-width="7"/><path d="M0-186V-40M-30-170C-34-120-26-80 0-46M30-170C34-120 26-80 0-46" stroke="${c}" stroke-width="4" fill="none"/><path d="M-40-186h80l-10-14h-60z" fill="${c}"/><path d="M-12-40h24l-6 14h-12z" fill="${c}"/>`); }
function lanterns() { return [[180, 140, 0.8, "#e2b54e"], [420, 110, 0.65, "#d8743a"], [780, 120, 0.7, "#3fae8a"], [1020, 150, 0.85, "#e2b54e"]].map(([a, b, k, c]) => `<line x1="${a}" y1="0" x2="${a}" y2="${b - 230 * k}" stroke="#8a6a3a" stroke-width="3"/>` + lantern(a, b, k, c)).join(""); }
function tent(x, y, s = 1, c = "#f4efe4") { return T(x, y, s, `<path d="M-160 0L0-170 160 0z" fill="${c}"/><path d="M0-170L160 0H40z" fill="#e2dccc"/><path d="M-30 0L0-80 30 0z" fill="#c9b898"/>`); }
function tents(y) { let b = ""; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) b += tent(60 + i * 140 + (r % 2) * 70, y + r * 60, 0.45 + r * 0.12); return b; }
function coins(x, y, s = 1) { return T(x, y, s, [[-40, 0], [0, -4], [40, 0], [-20, -22], [20, -24], [0, -44]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="26" ry="11" fill="#e2b54e" stroke="#b8862e" stroke-width="3"/>`).join("")); }
function rehal(x, y, s = 1) { return T(x, y, s, `<path d="M-50 0L40-110M50 0L-40-110" stroke="#8a5a34" stroke-width="12" stroke-linecap="round"/><path d="M-70-96L0-136 70-96 0-60z" fill="#0f5f4a"/><path d="M-62-96L0-128 62-96 0-66z" fill="#f7efd8"/><path d="M0-128V-66" stroke="#c9a24a" stroke-width="4"/>`); }
function plate(x, y, s = 1) { return T(x, y, s, `<ellipse cx="0" cy="0" rx="150" ry="36" fill="#e8d2aa"/><ellipse cx="0" cy="-6" rx="120" ry="26" fill="#f6ead2"/><g fill="#c97a3a">${[[-50, -14], [-10, -18], [30, -12], [60, -16], [10, -28]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="22" ry="11"/>`).join("")}</g><g fill="#5aa860">${[[-70, -20], [80, -24]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="12"/>`).join("")}</g>`); }
function cup(x, y, s = 1) { return T(x, y, s, `<path d="M-30-80h60l-8 80h-44z" fill="#e6f2f6"/><path d="M-26-60h52l-6 60h-40z" fill="#7fc6ee"/><path d="M30-64c24 0 24 34 0 34" stroke="#e6f2f6" stroke-width="8" fill="none"/>`); }
function pebbles(x, y, s = 1) { return T(x, y, s, Array.from({ length: 7 }, (_, i) => `<ellipse cx="${-60 + i * 20}" cy="${-(i % 3) * 6}" rx="9" ry="7" fill="${["#8a8478", "#9a9488", "#7a7468"][i % 3]}"/>`).join("")); }
function crescent(x, y, s = 1) { return T(x, y, s, `<path d="M0-60a60 60 0 1 0 52 90a48 48 0 1 1-52-90z" fill="#fdf3c8"/>`) + sparkle(x + 70 * s, y - 40 * s, 0.5 * s); }
function clock(x, y, s = 1, h = 3) { const a = (h / 12) * Math.PI * 2 - Math.PI / 2; return T(x, y, s, `<circle cx="0" cy="0" r="70" fill="#fbf4e4" stroke="#0f5f4a" stroke-width="10"/><g fill="#0f5f4a">${Array.from({ length: 12 }, (_, i) => `<circle cx="${Math.cos(i * Math.PI / 6) * 54}" cy="${Math.sin(i * Math.PI / 6) * 54}" r="4"/>`).join("")}</g><path d="M0 0L${Math.cos(a) * 34} ${Math.sin(a) * 34}" stroke="#3a2a1e" stroke-width="8" stroke-linecap="round"/><path d="M0 0V-48" stroke="#3a2a1e" stroke-width="5" stroke-linecap="round"/><circle r="6" fill="#c9a24a"/>`); }
function flowers(x, y, s = 1) { return T(x, y, s, [[-80, 0, "#e05a7a"], [-30, -10, "#f0b43a"], [20, 0, "#7a6ad0"], [70, -6, "#e05a7a"], [110, 4, "#f0b43a"]].map(([a, b, c]) => `<path d="M${a} ${b}V${b - 50}" stroke="#4f9a55" stroke-width="5"/><g fill="${c}">${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="${a}" cy="${b - 66}" rx="9" ry="16" transform="rotate(${r} ${a} ${b - 50})"/>`).join("")}</g><circle cx="${a}" cy="${b - 50}" r="7" fill="#fff3b0"/>`).join("")); }
function bee(x, y, s = 1) { return T(x, y, s, `<ellipse cx="0" cy="0" rx="22" ry="15" fill="#f0b43a"/><path d="M-8-14V14M6-14V14" stroke="#3a2a1e" stroke-width="5"/><ellipse cx="-4" cy="-20" rx="12" ry="8" fill="#e6f6ff" opacity=".85"/><ellipse cx="10" cy="-20" rx="12" ry="8" fill="#e6f6ff" opacity=".85"/>`); }
function seed(x, y, s = 1) { return T(x, y, s, `<ellipse cx="0" cy="-10" rx="16" ry="10" fill="#8a5a34"/><path d="M0-18C-4-50 10-70 30-80C26-56 14-40 0-18z" fill="#5aa860"/>`); }
function familyHouse(x, y, s = 1) { return house(x, y, s * 1.4, "#f0dcb4") + lamp(x + 110 * s, y - 230 * s, 0.4 * s); }
function stand(x, y, s = 1) { return rehal(x, y, s); }

const GLOWING = new Set(["light", "sun", "moon", "fire", "coolFire", "sparkle", "lamp", "book", "water", "spring", "lightning", "hands", "lantern", "lanterns", "crescent"]);
const HAZE = { day: "#dff2f8", dawn: "#f6c9b0", sunset: "#f4b07a", night: "#2e4680", storm: "#8e9eac", desertday: "#f8e2b4", cave: "#3a2a1e", indoor: "#f8e8cf", sea: "#1d6d96" };
function haze(kind) {
  const c = HAZE[kind] ?? HAZE.day, g = id("hz"), d = id("nd");
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".5" stop-color="${c}" stop-opacity=".32"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`
    + `<linearGradient id="${d}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a0f08" stop-opacity=".22"/></linearGradient></defs>`
    + `<rect y="${HZ - 90}" width="${W}" height="180" fill="url(#${g})"/><rect y="${HZ + 60}" width="${W}" height="${H - HZ - 60}" fill="url(#${d})"/>`;
}
// The scene's light: a warm (day) or cool (night) wash from where the light comes from.
function lightWash(spec) {
  const night = ["night", "cave", "sea"].includes(spec.sky);
  const src = (spec.items ?? []).find((i) => i[0] === "sun" || i[0] === "moon");
  const [x, y] = src ? [src[1], src[2]] : [night ? 900 : 300, 60];
  const g = id("lw");
  const c = night ? "#9fb6ff" : spec.sky === "sunset" || spec.sky === "dawn" ? "#ffb070" : "#fff0c0";
  return `<defs><radialGradient id="${g}" cx="${x}" cy="${y}" r="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c}" stop-opacity="${night ? 0.18 : 0.32}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${g})" style="mix-blend-mode:screen"/>`;
}

const PROPS = { sun, moon, cloud, tree, bigTree, palm, plant, gourd, wheat, ark, boat, whale, fish, camel, ant, ants, bird, birds, dove, hoopoe, sheep, cow, cat, dog, kaaba, bricks, well, water, spring, fire, coolFire, idols, brokenIdols, palace, pyramid, house, mosque, rock, cave, cradle, basket, splitSea, staff, crown, shield, sling, giant, book, scroll, lamp, dates, apple, table, bowl, tap, door, bed, prayerMat, school, trench, tools, wall, treasure, lightning, hands, heart, stone, cloth, light, person, child, crowd, army, sparkle, childPose, adultPose, mihrab, lantern, lanterns, tent, tents, coins, rehal, plate, cup, pebbles, crescent, clock, flowers, bee, seed, familyHouse, stand };
const OVERLAYS = { rain: () => rain(), stars: () => stars(60, 0.9), sparkles: () => sparkles(12), wind: () => wind(), rainbow, rays: () => rays(600, 300, 1) };

/* ---------------- the page ---------------- */
// spec: { sky, ground, river?, road?, star11?, items: [[name, x, y, s, ...args]], over: [names], fg? }
export function scene(spec, { title = "", subtitle = "", cover = false, en = false } = {}) {
  uid = 0;
  let body = sky(spec.sky);
  for (const o of spec.back ?? []) body += OVERLAYS[o]?.() ?? "";
  if (spec.star11) body += star11(600, 140);
  body += ground(spec.ground ?? "none");
  if (spec.river) body += river(spec.river);
  if (spec.road) body += road(spec.road);
  // Depth: haze where the land meets the sky, the near ground a little darker.
  if (spec.ground && !["none", "room", "sea", "deepsea"].includes(spec.ground)) body += haze(spec.sky);
  for (const [name, x, y, s = 1, ...args] of spec.items ?? []) {
    const f = PROPS[name];
    if (!f) throw new Error(`unknown prop ${name}`);
    // Solid things get volume (lit from above, shaded at the edges) and a soft shadow on the ground;
    // light, glow, fire and water stay as they are.
    body += GLOWING.has(name) ? f(x, y, s, ...args) : `<g filter="url(#vol)">${f(x, y, s, ...args)}</g>`;
  }
  for (const o of spec.over ?? []) body += OVERLAYS[o]?.() ?? "";
  body += lightWash(spec);

  const vol = `<filter id="vol" x="-15%" y="-15%" width="130%" height="135%" color-interpolation-filters="sRGB">
    <feOffset in="SourceAlpha" dx="-9" dy="-11" result="o1"/><feGaussianBlur in="o1" stdDeviation="9" result="b1"/>
    <feComposite in="SourceAlpha" in2="b1" operator="out" result="e1"/><feFlood flood-color="#2b1838" flood-opacity=".30"/><feComposite in2="e1" operator="in" result="shade"/>
    <feOffset in="SourceAlpha" dx="7" dy="9" result="o2"/><feGaussianBlur in="o2" stdDeviation="7" result="b2"/>
    <feComposite in="SourceAlpha" in2="b2" operator="out" result="e2"/><feFlood flood-color="#fff4d6" flood-opacity=".26"/><feComposite in2="e2" operator="in" result="hi"/>
    <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="sb"/><feOffset in="sb" dx="10" dy="12" result="so"/><feFlood flood-color="#1a1020" flood-opacity=".22"/><feComposite in2="so" operator="in" result="drop"/>
    <feMerge><feMergeNode in="drop"/><feMergeNode in="SourceGraphic"/><feMergeNode in="shade"/><feMergeNode in="hi"/></feMerge></filter>`;
  const grain = `${vol}<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .07 0"/></filter><radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>`;
  const mark = `<g opacity=".55" transform="translate(${W - 40} ${H - 34})"><text x="0" y="0" text-anchor="end" font-family="IBM Plex Sans Arabic, sans-serif" font-size="26" font-weight="700" fill="#fff" stroke="#000" stroke-opacity=".25" stroke-width="3" paint-order="stroke">TilawaSpace · مجتمع تلاوة</text></g>`;
  let coverBand = "";
  if (cover) {
    coverBand = `<rect y="${H - 210}" width="${W}" height="210" fill="url(#cb)"/><defs><linearGradient id="cb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".45" stop-color="#062a20" stop-opacity=".72"/><stop offset="1" stop-color="#062a20" stop-opacity=".92"/></linearGradient></defs>`
      + (en
        ? `<text x="${W / 2}" y="${H - 112}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${title.length > 34 ? 46 : 56}" font-weight="700" fill="#fff">${esc(title).replace(/\s*ﷺ/g, "")}</text>`
        : `<text x="${W / 2}" y="${H - 112}" text-anchor="middle" font-family="Amiri, serif" font-size="64" font-weight="700" fill="#fff" direction="rtl">${esc(title).replace(/\s*ﷺ/g, "")}</text>`)
      + `<text x="${W / 2}" y="${H - 64}" text-anchor="middle" font-family="IBM Plex Sans Arabic, sans-serif" font-size="26" fill="#f3d991">${esc(subtitle)}</text>`
      + `<g transform="translate(40 40)"><rect width="250" height="54" rx="27" fill="#0f5f4a" opacity=".92"/><text x="125" y="36" text-anchor="middle" font-family="IBM Plex Sans Arabic, sans-serif" font-size="24" font-weight="700" fill="#f3d991">${en ? "TilawaSpace Stories" : "قصص مجتمع تلاوة"}</text></g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${grain}</defs>${body}<rect width="${W}" height="${H}" fill="url(#vig)"/><rect width="${W}" height="${H}" filter="url(#grain)"/>${coverBand}${cover ? "" : mark}${cover ? `<g opacity=".7"><text x="${W - 40}" y="70" text-anchor="end" font-family="IBM Plex Sans Arabic, sans-serif" font-size="24" font-weight="700" fill="#fff">TilawaSpace</text></g>` : ""}</svg>`;
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
