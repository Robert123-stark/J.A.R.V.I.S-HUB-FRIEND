/* === v0.2.30 BETA: 3D Q-Watch Geometry Helpers & Mesh Builders (moved from app.js) === */

/* Load order: data.js -> audio.js -> watch3d.js -> app.js */

function makeBox(x0, x1, y0, y1, z0, z1, shade) {
    const v = [
      [x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
      [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]
    ];
    const quads = [
      [0,1,2,3], [5,4,7,6], [4,0,3,7], [1,5,6,2], [3,2,6,7], [4,5,1,0]
    ];
    return quads.map(q => ({ pts: q.map(i => v[i]), base: shade }));
  }
window.makeBox = makeBox;

function makeCylX(x0, x1, cy, cz, r, sides, color) {
    const out = [];
    const n = sides || 8;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const y0 = cy + Math.cos(a0) * r, z0 = cz + Math.sin(a0) * r;
      const y1 = cy + Math.cos(a1) * r, z1 = cz + Math.sin(a1) * r;
      out.push({ pts: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]], base: color });
    }
    return out;
  }
window.makeCylX = makeCylX;

function makeBoreHoleX(x, cy, cz, r, sides, dirSign, boreCol, rimCol) {
    // v0.2.30 BETA: Multi-ring beveled muzzle crown + chamfered shadow step + deep recessed rifled bore
    const out = [];
    const n = sides || 10;
    const ds = dirSign === 1 ? 1 : -1;
    const bCol = boreCol || [6, 8, 11];
    const bAlt = [Math.min(255, bCol[0] + 10), Math.min(255, bCol[1] + 12), Math.min(255, bCol[2] + 14)];
    const rCol = rimCol || [96, 108, 118];
    const cCol = [42, 48, 56];
    const rMid = r * 0.82;
    const rIn = r * 0.66;
    const xCrown = x + ds * 0.004;
    const xChamfer = x + ds * 0.002;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const yIn0 = cy + Math.cos(a0) * rIn, zIn0 = cz + Math.sin(a0) * rIn;
      const yIn1 = cy + Math.cos(a1) * rIn, zIn1 = cz + Math.sin(a1) * rIn;
      const pts = ds === 1
        ? [[x, cy, cz], [x, yIn0, zIn0], [x, yIn1, zIn1]]
        : [[x, cy, cz], [x, yIn1, zIn1], [x, yIn0, zIn0]];
      out.push({ pts: pts, base: i % 2 === 0 ? bCol : bAlt, col: i % 2 === 0 ? bCol : bAlt, isMuzzleBore: true, doubleSided: false });
      const yM0 = cy + Math.cos(a0) * rMid, zM0 = cz + Math.sin(a0) * rMid;
      const yM1 = cy + Math.cos(a1) * rMid, zM1 = cz + Math.sin(a1) * rMid;
      const cpts = ds === 1
        ? [[xChamfer, yIn0, zIn0], [xChamfer, yM0, zM0], [xChamfer, yM1, zM1], [xChamfer, yIn1, zIn1]]
        : [[xChamfer, yIn1, zIn1], [xChamfer, yM1, zM1], [xChamfer, yM0, zM0], [xChamfer, yIn0, zIn0]];
      out.push({ pts: cpts, base: cCol, col: cCol, isMuzzleCrown: true, doubleSided: false });
      const ry0 = cy + Math.cos(a0) * r, rz0 = cz + Math.sin(a0) * r;
      const ry1 = cy + Math.cos(a1) * r, rz1 = cz + Math.sin(a1) * r;
      const rpts = ds === 1
        ? [[xCrown, yM0, zM0], [xCrown, ry0, rz0], [xCrown, ry1, rz1], [xCrown, yM1, zM1]]
        : [[xCrown, yM1, zM1], [xCrown, ry1, rz1], [xCrown, ry0, rz0], [xCrown, yM0, zM0]];
      out.push({ pts: rpts, base: rCol, col: rCol, isMuzzleCrown: true, doubleSided: false });
    }
    return out;
  }
window.makeBoreHoleX = makeBoreHoleX;

function makeDiscX(x, cy, cz, r, sides, dirSign, color) {
    const out = [];
    const n = sides || 12;
    const ds = dirSign === 1 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const y0 = cy + Math.cos(a0) * r, z0 = cz + Math.sin(a0) * r;
      const y1 = cy + Math.cos(a1) * r, z1 = cz + Math.sin(a1) * r;
      const pts = ds === 1
        ? [[x, cy, cz], [x, y1, z1], [x, y0, z0]]
        : [[x, cy, cz], [x, y0, z0], [x, y1, z1]];
      out.push({ pts: pts, base: color, col: color });
    }
    return out;
  }
window.makeDiscX = makeDiscX;

function makeRocketAmmoMesh3D(tipX, length, cy, cz) {
    const L = length || 1.28;
    const cY = cy || 0, cZ = cz || 0;
    const xNoseEnd = tipX + L * 0.30;
    const xBodyEnd = tipX + L * 0.84;
    const xNozEnd = tipX + L;
    const rBody = 0.082;
    const out = [];
    // Silver-slate tapered nosecone [203, 213, 225]
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      out.push({
        pts: [
          [tipX, cY, cZ],
          [xNoseEnd, cY + Math.cos(a1) * rBody, cZ + Math.sin(a1) * rBody],
          [xNoseEnd, cY + Math.cos(a0) * rBody, cZ + Math.sin(a0) * rBody]
        ],
        base: [203, 213, 225], col: [203, 213, 225]
      });
    }
    // Slate cylindrical body [107, 114, 128]
    out.push(...makeCylX(xNoseEnd, xBodyEnd, cY, cZ, rBody, 8, [107, 114, 128]));
    // 4 swept tail fins [75, 85, 99] sized for exact bore-fit inside r=0.165 tube
    const finStart = xBodyEnd - L * 0.22;
    const finSpan = 0.124;
    const finCol = [75, 85, 99];
    out.push({ pts: [[finStart, cY - rBody * 0.8, cZ], [xBodyEnd, cY - finSpan, cZ], [xBodyEnd, cY - rBody * 0.8, cZ]], base: finCol, col: finCol });
    out.push({ pts: [[finStart, cY + rBody * 0.8, cZ], [xBodyEnd, cY + rBody * 0.8, cZ], [xBodyEnd, cY + finSpan, cZ]], base: finCol, col: finCol });
    out.push({ pts: [[finStart, cY, cZ - rBody * 0.8], [xBodyEnd, cY, cZ - finSpan], [xBodyEnd, cY, cZ - rBody * 0.8]], base: finCol, col: finCol });
    out.push({ pts: [[finStart, cY, cZ + rBody * 0.8], [xBodyEnd, cY, cZ + rBody * 0.8], [xBodyEnd, cY, cZ + finSpan]], base: finCol, col: finCol });
    // Orange thruster nozzle [249, 115, 22]
    out.push(...makeCylX(xBodyEnd, xNozEnd, cY, cZ, rBody * 0.78, 8, [249, 115, 22]));
    return out;
  }
window.makeRocketAmmoMesh3D = makeRocketAmmoMesh3D;

// v0.2.30 BETA: Single-source-of-truth dimensions, proportions & colors for seated rounds, reload rounds & ejected casings
const MAGNUM_ROUND_SPEC = window.MAGNUM_ROUND_SPEC = { r: 0.034, rimR: 0.037, primerR: 0.015, noseR: 0.029, casingLen: 0.23, totalLen: 0.36, rimFrac: 0.16, rimCol: [202, 138, 4], brassCol: [234, 179, 8], primerCol: [212, 220, 228], copperCol: [218, 138, 72], tipCol: [36, 28, 24] };
const GRENADE_SHELL_SPEC = window.GRENADE_SHELL_SPEC = { r: 0.052, rimR: 0.056, primerR: 0.022, noseR: 0.044, casingLen: 0.15, totalLen: 0.24, rimFrac: 0.16, bandStartFrac: 0.68, bandWidthFrac: 0.18, rimCol: [180, 83, 9], brassCol: [234, 179, 8], bandCol: [55, 65, 81], noseCol: [203, 213, 225], tipCol: [226, 232, 240] };

function makeGrenadeAmmoMesh3D(tipX, length, cy, cz) {
    const S = GRENADE_SHELL_SPEC;
    const totalLen = (typeof length === "number" && length > 0) ? length : S.totalLen;
    const casingLen = S.casingLen;
    const x0 = tipX;
    const x1 = x0 + totalLen;
    const hullFront = x1 - casingLen;
    const rimFront = x1 - casingLen * S.rimFrac;
    const bandRear = x1 - casingLen * S.bandStartFrac;
    const bandFront = x1 - casingLen * (S.bandStartFrac + S.bandWidthFrac);
    const out = [];
    out.push(...makeCylX(rimFront, x1, cy, cz, S.rimR, 8, S.rimCol).map(f => ({ ...f, isGrenadeFront: true })));
    out.push(...makeCylX(bandRear, rimFront, cy, cz, S.r, 8, S.brassCol).map(f => ({ ...f, isGrenadeFront: true })));
    out.push(...makeCylX(bandFront, bandRear, cy, cz, S.r * 1.02, 8, S.bandCol).map(f => ({ ...f, isGrenadeFront: true })));
    out.push(...makeCylX(hullFront, bandFront, cy, cz, S.r, 8, S.brassCol).map(f => ({ ...f, isGrenadeFront: true })));
    out.push(...makeCylX(x0, hullFront, cy, cz, S.noseR, 8, S.noseCol).map(f => ({ ...f, isGrenadeFront: true })));
    return out;
  }
window.makeGrenadeAmmoMesh3D = makeGrenadeAmmoMesh3D;

function makeMagnumAmmoMesh3D(tipX, length, cy, cz) {
    const S = MAGNUM_ROUND_SPEC;
    const totalLen = (typeof length === "number" && length > 0) ? length : S.totalLen;
    const casingLen = S.casingLen;
    const x0 = tipX;
    const x1 = x0 + totalLen;
    const hullFront = x1 - casingLen;
    const rimFront = x1 - casingLen * S.rimFrac;
    const out = [];
    out.push(...makeCylX(rimFront, x1, cy, cz, S.rimR, 8, S.rimCol));
    out.push(...makeCylX(hullFront, rimFront, cy, cz, S.r, 8, S.brassCol));
    out.push(...makeCylX(x0, hullFront, cy, cz, S.noseR, 8, S.copperCol));
    return out;
  }
window.makeMagnumAmmoMesh3D = makeMagnumAmmoMesh3D;

function makeShotgunShellMesh3D(tipX, length, cy, cz) {
    const x0 = tipX, x1 = tipX + length;
    const r = 0.036;
    const out = [];
    const brass = x1 - length * 0.30, crimp = x0 + length * 0.08;
    out.push(...makeCylX(brass, x1, cy, cz, r, 8, [234, 179, 8]));
    out.push(...makeCylX(crimp, brass, cy, cz, r, 8, [220, 38, 38]));
    out.push(...makeCylX(x0, crimp, cy, cz, r * 0.88, 8, [127, 29, 29]));
    return out;
  }
window.makeShotgunShellMesh3D = makeShotgunShellMesh3D;

/* J.A.R.V.I.S. Command Hub v0.2.30 BETA — 3D Q-Watch Renderer Module */

// Exposes readiness hook; 3D weapon specs & smart rAF gating bound in app.js

window.JCH_WATCH3D_READY = true;




/* === v0.2.30 BETA: Extracted All 12 Weapon Mesh Arrays & GUN_SPECS (from app.js) === */

function _makeDrumRecesses(x, cy, cz, rRing, rHole, dirSign) {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      out.push(...makeDiscX(x, cy + Math.cos(a) * rRing, cz + Math.sin(a) * rRing, rHole, 8, dirSign, [8, 10, 14]));
    }
    return out;
  }
window._makeDrumRecesses = _makeDrumRecesses;

// v0.2.30 BETA: Layered 3D ejection port cutaway (rim, dark recess, breech hood, feed ramp, live chamber round)
function makeEjectionPortCutaway(x0, x1, y0, y1, zWall, opts) {
  const o = opts || {};
  const isShotgun = !!o.isShotgun;
  const isSlide = !!o.isSlide;
  const rightOnly = o.rightOnly !== false;
  const baseTag = { isEjectionPort: true, detailOverlay: false, noStroke: true };
  if (isSlide) baseTag.isSlidePart = true;
  if (rightOnly) baseTag.isRightSideDetail = true;
  const cy = (y0 + y1) / 2;
  const h = y1 - y0;
  const rimT = Math.max(0.008, h * 0.11);
  const out = [];
  // (b) Dark recessed interior receiver/chamber wall
  out.push({ pts: [[x0, y0, zWall + 0.0002], [x1, y0, zWall + 0.0002], [x1, y1, zWall + 0.0002], [x0, y1, zWall + 0.0002]], base: [10, 12, 16], col: [10, 12, 16], ...baseTag, portLayer: "recess", depthBias: -0.004 });
  // (a) Beveled metallic port cutout rim frame (top/bottom/left/right)
  const rimCol = o.rimCol || [68, 76, 86];
  out.push({ pts: [[x0, y0 - rimT, zWall + 0.0008], [x1, y0 - rimT, zWall + 0.0008], [x1, y0, zWall + 0.0008], [x0, y0, zWall + 0.0008]], base: rimCol, col: rimCol, ...baseTag, portLayer: "rim", depthBias: -0.003 });
  out.push({ pts: [[x0, y1, zWall + 0.0008], [x1, y1, zWall + 0.0008], [x1, y1 + rimT, zWall + 0.0008], [x0, y1 + rimT, zWall + 0.0008]], base: rimCol, col: rimCol, ...baseTag, portLayer: "rim", depthBias: -0.003 });
  out.push({ pts: [[x0 - rimT, y0, zWall + 0.0008], [x0, y0, zWall + 0.0008], [x0, y1, zWall + 0.0008], [x0 - rimT, y1, zWall + 0.0008]], base: rimCol, col: rimCol, ...baseTag, portLayer: "rim", depthBias: -0.003 });
  out.push({ pts: [[x1, y0, zWall + 0.0008], [x1 + rimT, y0, zWall + 0.0008], [x1 + rimT, y1, zWall + 0.0008], [x1, y1, zWall + 0.0008]], base: rimCol, col: rimCol, ...baseTag, portLayer: "rim", depthBias: -0.003 });
  // (c) Angled feed ramp / bolt-face recess inside front of port
  out.push({ pts: [[x0 + 0.01, y1 - h * 0.10, zWall + 0.0010], [x0 + (x1 - x0) * 0.28, y1 - h * 0.10, zWall + 0.0010], [x0 + (x1 - x0) * 0.22, y0 + h * 0.22, zWall + 0.0010], [x0 + 0.01, y0 + h * 0.22, zWall + 0.0010]], base: [74, 82, 92], col: [74, 82, 92], ...baseTag, portLayer: "rim", depthBias: -0.003 });
  // (b2) Stationary steel barrel chamber hood seated at front of port window
  const hoodX1 = x0 + (x1 - x0) * 0.30;
  out.push(...makeCylX(x0, hoodX1, cy, zWall + 0.0012, h * 0.30, 8, [207, 216, 224]).map(f => ({ ...f, isInnerBarrel: true, isEjectionPort: true, detailOverlay: true, isRightSideDetail: rightOnly, portLayer: "hood", depthBias: -0.012 })));
  // (d) Visible chambered round (mag > 0; empty dark bore when mag === 0)
  // v0.2.30 BETA: Gun-specific chambered ammunition by caliber (9mm, 7.62x25, 7.62x39, 5.56, 5.7x28, 12g, 7.62x51)
  const cal = o.caliber || (isShotgun ? "12g" : "9mm");
  const rTag = { isChamberRound: true, isEjectionPort: true, isRightSideDetail: rightOnly, noStroke: true, caliber: cal, depthBias: -0.005 };
  const rX0 = x0 + (x1 - x0) * 0.14;
  const rX1 = x1 - (x1 - x0) * 0.08;
  const rL = rX1 - rX0;
  const zR = zWall + 0.0018;
  if (cal === "12g") {
    const rBrass = rX1 - rL * 0.30;
    out.push(...makeCylX(rX0, rBrass, cy, zR, h * 0.25, 8, [212, 34, 34]).map(f => ({ ...f, ...rTag })));
    out.push(...makeCylX(rBrass, rX1, cy, zR, h * 0.26, 8, [234, 179, 8]).map(f => ({ ...f, ...rTag })));
  } else if (cal === "7.62x39" || cal === "7.62x51" || cal === "5.56" || cal === "5.7x28") {
    const tipR = cal === "5.7x28" ? h * 0.11 : (cal === "5.56" ? h * 0.13 : h * 0.16);
    const neckR = tipR * 1.15;
    const caseR = cal === "7.62x51" ? h * 0.23 : (cal === "7.62x39" ? h * 0.22 : (cal === "5.56" ? h * 0.18 : h * 0.15));
    const xTipEnd = rX0 + rL * (cal === "5.7x28" ? 0.36 : 0.30);
    const xNeckEnd = rX0 + rL * 0.44;
    out.push(...makeCylX(rX0, xTipEnd, cy, zR, tipR, 8, cal === "5.7x28" ? [196, 128, 64] : [214, 130, 62]).map(f => ({ ...f, ...rTag })));
    out.push(...makeCylX(xTipEnd, xNeckEnd, cy, zR, neckR, 8, [222, 168, 20]).map(f => ({ ...f, ...rTag })));
    out.push(...makeCylX(xNeckEnd, rX1, cy, zR, caseR, 8, [234, 179, 8]).map(f => ({ ...f, ...rTag })));
  } else {
    // v0.2.30 BETA: True compact pistol/SMG cartridge (9mm, 7.62x25) — ~58% length, 65% straight brass (#d8b44c), 35% blunt rounded-ogive copper nose (#c96a38)
    const pLen = rL * (cal === "7.62x25" ? 0.62 : 0.56);
    const pX1 = rX1 - rL * 0.08;
    const pX0 = pX1 - pLen;
    const cR = cal === "7.62x25" ? h * 0.18 : h * 0.20;
    const noseEnd = pX0 + pLen * 0.35;
    const domeMid = pX0 + pLen * 0.14;
    // Blunt rounded-ogive copper bullet dome (zero sharp spitzer cone)
    out.push(...makeCylX(pX0, domeMid, cy, zR, cR * 0.68, 8, [164, 76, 34]).map(f => ({ ...f, ...rTag })));
    out.push(...makeCylX(domeMid, noseEnd, cy, zR, cR * 0.95, 8, [201, 106, 56]).map(f => ({ ...f, ...rTag })));
    // Straight-walled brass casing (zero bottleneck taper)
    out.push(...makeCylX(noseEnd, pX1, cy, zR, cR, 8, [216, 180, 76]).map(f => ({ ...f, ...rTag })));
  }
  return out;
}
window.makeEjectionPortCutaway = makeEjectionPortCutaway;

const PP7_FACES = window.PP7_FACES = []
    // a) Original v0.1.58 classic PP7 silencer colors + seamless rendering (>= 0.002 clearance from slide)
    .concat(makeCylX(-2.08, -0.602, -0.11, 0, 0.088, 12, [28, 34, 44]).map(f => ({ ...f, isSilencer: true, isSubdivided: true, noStroke: true })))
    .concat(makeCylX(-2.10, -2.04, -0.11, 0, 0.092, 12, [12, 15, 21]).map(f => ({ ...f, isSilencer: true, isSubdivided: true, noStroke: true })))
    .concat(makeCylX(-0.74, -0.602, -0.11, 0, 0.096, 12, [34, 42, 54]).map(f => ({ ...f, isSilencer: true, isSubdivided: true, noStroke: true })))
    .concat(makeBoreHoleX(-2.142, -0.11, 0, 0.056, 10, -1))
    // b) Original inner barrel + under-frame
    .concat(makeCylX(-0.60, -0.18, -0.11, 0, 0.028, 10, [136, 148, 158]).map(f => ({ ...f, isInnerBarrel: true, barrelTipX: -0.60, slideRestX: -0.58 })))
    .concat(makeBox(-0.14, 0.68, -0.008, 0.04, -0.072, 0.072, [22, 27, 36]))
    // c) v0.2.30 BETA: Precision-aligned rectangular/beveled Walther PPK ejection port cutout (+Z right side; -Z left solid)
    .concat(makeBox(-0.58, 0.80, -0.25, -0.01, -0.106, 0.083, [22, 27, 36]).map(f => ({ ...f, isSlidePart: true, doubleSided: false })))
    .concat(makeBox(-0.58, -0.14, -0.25, -0.01, 0.00, 0.106, [22, 27, 36]).map(f => ({ ...f, isSlidePart: true })))
    .concat(makeBox(0.24, 0.80, -0.25, -0.01, 0.00, 0.106, [22, 27, 36]).map(f => ({ ...f, isSlidePart: true, depthBias: 0 })))
    .concat(makeBox(-0.14, 0.24, -0.25, -0.235, 0.00, 0.106, [22, 27, 36]).map(f => ({ ...f, isSlidePart: true })))
    .concat(makeBox(-0.14, 0.24, -0.105, -0.01, 0.00, 0.106, [22, 27, 36]).map(f => ({ ...f, isSlidePart: true })))
    .concat(makeBox(-0.56, 0.78, -0.30, -0.25, -0.078, 0.078, [96, 112, 134]).map(f => ({ ...f, isSlidePart: true })))
    .concat(makeBox(-0.52, -0.44, -0.34, -0.302, -0.024, 0.024, [162, 178, 198]).map(f => ({ ...f, isSlidePart: true })))
    .concat(makeBox(0.66, 0.78, -0.34, -0.302, -0.036, 0.036, [162, 178, 198]).map(f => ({ ...f, isSlidePart: true })))
    .concat((function () {
      // v0.2.30 BETA: True 3D recessed Walther PPK ejection port pocket (z: 0.084..0.106)
      // a) 4 inner 3D pocket walls (isSlidePart: true, z: 0.084..0.106, dark gunmetal [30,36,44])
      // b) Recessed gunmetal chamber floor (z=0.084) + dark-steel barrel breech cylinder
      // c) Stationary 3D brass 9mm chamber cartridge (z=0.094, hidden when mag<=0)
      // d) Flush satin-steel dust cover (z=0.102, [148,158,170] / [126,136,148], noStroke:true, isSlidePart:true)
      const out = [];
      const quadZ = (x0, x1, y0, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
      const rOnly = { isRightSideDetail: true, doubleSided: false };
      const pWallTag = { isSlidePart: true, isPocketWall: true, isEjectionPort: true, detailOverlay: false, noStroke: true, depthBias: 0, ...rOnly };
      const wc = [30, 36, 44];
      // a) 4 perpendicular interior pocket walls connecting outer slide (z=0.106) to floor (z=0.084)
      out.push({ pts: [[-0.14, -0.235, 0.106], [0.24, -0.235, 0.106], [0.24, -0.235, 0.092], [-0.14, -0.235, 0.092]], base: wc, col: wc, ...pWallTag });
      out.push({ pts: [[-0.14, -0.105, 0.092], [0.24, -0.105, 0.092], [0.24, -0.105, 0.106], [-0.14, -0.105, 0.106]], base: wc, col: wc, ...pWallTag });
      out.push({ pts: [[-0.14, -0.235, 0.092], [-0.14, -0.105, 0.092], [-0.14, -0.105, 0.106], [-0.14, -0.235, 0.106]], base: wc, col: wc, ...pWallTag });
      out.push({ pts: [[0.24, -0.235, 0.106], [0.24, -0.105, 0.106], [0.24, -0.105, 0.092], [0.24, -0.235, 0.092]], base: wc, col: wc, ...pWallTag });
      // b) Recessed dark gunmetal chamber floor (z=0.084) + dark-steel barrel breech cylinder
      out.push({ pts: quadZ(-0.14, 0.24, -0.235, -0.105, 0.092), base: [26, 31, 38], col: [26, 31, 38], isSlidePart: false, isChamberWell: true, isEjectionPort: true, detailOverlay: false, noStroke: true, portLayer: "recess", depthBias: -0.001, ...rOnly });
      out.push(...makeCylX(-0.14, 0.24, -0.170, 0.072, 0.018, 8, [38, 44, 54]).map(f => ({ ...f, isSlidePart: false, isChamberWell: true, isEjectionPort: true, detailOverlay: false, noStroke: true, portLayer: "recess", depthBias: -0.0015, ...rOnly })));
      // c) Stationary 3D brass 9mm chamber cartridge (x: -0.09..0.16, y: -0.170, z: 0.094, depthBias: -0.006)
      const rTag = { isChamberRound: true, isSlidePart: false, isEjectionPort: true, detailOverlay: true, portLayer: "round", caliber: "9mm", depthBias: -0.006, ...rOnly };
      const cy = -0.170, pX0 = -0.09, pX1 = 0.16, pLen = pX1 - pX0, cR = 0.007;
      out.push(...makeCylX(pX0, pX0 + pLen * 0.18, cy, 0.098, cR * 0.72, 8, [164, 76, 34]).map(f => ({ ...f, ...rTag })));
      out.push(...makeCylX(pX0 + pLen * 0.18, pX0 + pLen * 0.40, cy, 0.098, cR * 0.96, 8, [201, 106, 56]).map(f => ({ ...f, ...rTag })));
      out.push(...makeCylX(pX0 + pLen * 0.40, pX1, cy, 0.098, cR, 8, [216, 180, 76]).map(f => ({ ...f, ...rTag })));
      // d) Flush satin-steel dust cover (z=0.102, natural satin steel [148,158,170] + [126,136,148], noStroke: true)
      const hoodTag = { isSlidePart: true, isDustCover: true, isWeaponBolt: true, isBarrelHood: true, isEjectionPort: true, detailOverlay: false, noStroke: true, portLayer: "hood", depthBias: -0.003, ...rOnly };
      out.push({ pts: quadZ(-0.138, 0.238, -0.233, -0.107, 0.108), base: [148, 158, 170], col: [148, 158, 170], ...hoodTag });
      out.push({ pts: quadZ(-0.138, 0.238, -0.148, -0.107, 0.108), base: [126, 136, 148], col: [126, 136, 148], ...hoodTag });
      // Subtle dark extractor notch at rear edge
      out.push(...makeBox(0.24, 0.285, -0.184, -0.156, 0.106, 0.110, [28, 32, 38]).map(f => ({ ...f, isSlidePart: true, isEjectionPort: true, detailOverlay: true, noStroke: true, portLayer: "bolt", depthBias: -0.010, ...rOnly })));
      return out;
    })())
    // d) Hollowed-out magwell + 4 thin perimeter rim walls + recessed cavity + detachable U-channel magazine & top round
    .concat(makeBox(0.24, 0.68, 0.02, 0.78, -0.096, 0.096, [20, 24, 32]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x + (y - 0.02) * 0.26, y, z]) })))
    .concat(makeBox(0.30, 0.62, 0.16, 0.80, -0.068, 0.068, [42, 48, 58]).map(f => ({ ...f, isPistolMagazine: true, isPistolMagShaft: true, pts: f.pts.map(([x,y,z]) => [x + (y - 0.02) * 0.26, y, z]) })))
    .concat(makeBox(0.31, 0.61, 0.10, 0.16, -0.068, -0.048, [54, 62, 74]).map(f => ({ ...f, isPistolMagazine: true, isPistolMagShaft: true, pts: f.pts.map(([x,y,z]) => [x + (y - 0.02) * 0.26, y, z]) })))
    .concat(makeBox(0.31, 0.61, 0.10, 0.16, 0.048, 0.068, [54, 62, 74]).map(f => ({ ...f, isPistolMagazine: true, isPistolMagShaft: true, pts: f.pts.map(([x,y,z]) => [x + (y - 0.02) * 0.26, y, z]) })))
    .concat(makeCylX(0.32, 0.58, 0.13, 0, 0.028, 8, [234, 179, 8]).map(f => ({ ...f, isPistolMagazine: true, isPistolMagShaft: true, isMagazineTopRound: true, pts: f.pts.map(([x,y,z]) => [x + (y - 0.02) * 0.26, y, z]) })))
    .concat(makeBox(-0.14, 0.26, 0.02, 0.06, -0.048, 0.048, [16, 20, 26]))
    .concat(makeBox(-0.14, -0.08, 0.06, 0.24, -0.045, 0.045, [16, 20, 26]))
    .concat(makeBox(-0.14, 0.28, 0.22, 0.27, -0.048, 0.048, [16, 20, 26]));

const KF7_FACES = window.KF7_FACES = [{"pts":[[1.521,-0.679,0.007],[1.627,-0.57,-0.112],[1.52,-0.679,-0.054]],"col":[54,54,54]},{"pts":[[1.63,-0.57,0.062],[1.627,-0.57,-0.112],[1.521,-0.679,0.007]],"col":[54,54,54]},{"pts":[[0.335,-0.642,-0.034],[1.521,-0.679,0.007],[1.52,-0.679,-0.054]],"col":[54,54,54]},{"pts":[[0.336,-0.642,0.027],[1.521,-0.679,0.007],[0.335,-0.642,-0.034]],"col":[54,54,54]},{"pts":[[1.63,-0.57,0.062],[0.336,-0.642,0.027],[0.337,-0.576,0.083]],"col":[54,54,54]},{"pts":[[1.521,-0.679,0.007],[0.336,-0.642,0.027],[1.63,-0.57,0.062]],"col":[54,54,54]},{"pts":[[0.334,-0.576,-0.091],[1.52,-0.679,-0.054],[1.627,-0.57,-0.112]],"col":[54,54,54]},{"pts":[[0.335,-0.642,-0.034],[1.52,-0.679,-0.054],[0.334,-0.576,-0.091]],"col":[54,54,54]},{"pts":[[-1.722,-0.411,0.113],[-1.724,-0.374,-0.005],[-1.723,-0.374,0.061]],"col":[54,54,54]},{"pts":[[-1.722,-0.468,0.113],[-1.724,-0.374,-0.005],[-1.722,-0.411,0.113]],"col":[54,54,54]},{"pts":[[-1.723,-0.511,0.061],[-1.724,-0.374,-0.005],[-1.722,-0.468,0.113]],"col":[54,54,54]},{"pts":[[-1.724,-0.511,-0.005],[-1.724,-0.374,-0.005],[-1.723,-0.511,0.061]],"col":[54,54,54]},{"pts":[[-1.725,-0.468,-0.053],[-1.724,-0.374,-0.005],[-1.724,-0.511,-0.005]],"col":[54,54,54]},{"pts":[[-1.725,-0.412,-0.053],[-1.724,-0.374,-0.005],[-1.725,-0.468,-0.053]],"col":[54,54,54]},{"pts":[[-0.77,-0.478,-0.007],[-0.378,-0.476,0.029],[-0.378,-0.476,-0.013]],"col":[54,54,54]},{"pts":[[-0.769,-0.478,0.036],[-0.378,-0.476,0.029],[-0.77,-0.478,-0.007]],"col":[54,54,54]},{"pts":[[-1.374,-0.481,0.045],[-1.03,-0.479,-0.003],[-1.374,-0.481,0.003]],"col":[54,54,54]},{"pts":[[-1.029,-0.479,0.04],[-1.03,-0.479,-0.003],[-1.374,-0.481,0.045]],"col":[54,54,54]},{"pts":[[-1.029,-0.436,0.078],[-1.374,-0.481,0.045],[-1.373,-0.438,0.083]],"col":[54,54,54]},{"pts":[[-1.029,-0.479,0.04],[-1.374,-0.481,0.045],[-1.029,-0.436,0.078]],"col":[54,54,54]},{"pts":[[-0.378,-0.476,0.029],[-0.769,-0.435,0.073],[-0.377,-0.433,0.067]],"col":[54,54,54]},{"pts":[[-0.769,-0.478,0.036],[-0.769,-0.435,0.073],[-0.378,-0.476,0.029]],"col":[54,54,54]},{"pts":[[-1.029,-0.436,0.078],[-1.373,-0.4,0.083],[-1.029,-0.399,0.078]],"col":[54,54,54]},{"pts":[[-1.373,-0.438,0.083],[-1.373,-0.4,0.083],[-1.029,-0.436,0.078]],"col":[54,54,54]},{"pts":[[-0.377,-0.433,0.067],[-0.769,-0.397,0.073],[-0.377,-0.395,0.067]],"col":[54,54,54]},{"pts":[[-0.769,-0.435,0.073],[-0.769,-0.397,0.073],[-0.377,-0.433,0.067]],"col":[54,54,54]},{"pts":[[-0.771,-0.435,-0.045],[-0.378,-0.476,-0.013],[-0.379,-0.433,-0.051]],"col":[54,54,54]},{"pts":[[-0.77,-0.478,-0.007],[-0.378,-0.476,-0.013],[-0.771,-0.435,-0.045]],"col":[54,54,54]},{"pts":[[-1.374,-0.481,0.003],[-1.031,-0.436,-0.04],[-1.375,-0.438,-0.035]],"col":[54,54,54]},{"pts":[[-1.03,-0.479,-0.003],[-1.031,-0.436,-0.04],[-1.374,-0.481,0.003]],"col":[54,54,54]},{"pts":[[-0.771,-0.435,-0.045],[-0.379,-0.395,-0.051],[-0.771,-0.397,-0.045]],"col":[54,54,54]},{"pts":[[-0.379,-0.433,-0.051],[-0.379,-0.395,-0.051],[-0.771,-0.435,-0.045]],"col":[54,54,54]},{"pts":[[-1.375,-0.438,-0.035],[-1.031,-0.399,-0.04],[-1.375,-0.4,-0.035]],"col":[54,54,54]},{"pts":[[-1.031,-0.436,-0.04],[-1.031,-0.399,-0.04],[-1.375,-0.438,-0.035]],"col":[54,54,54]},{"pts":[[-0.808,-0.591,-0.035],[-0.378,-0.551,-0.042],[-0.808,-0.554,-0.035]],"col":[54,54,54]},{"pts":[[-0.378,-0.589,-0.042],[-0.378,-0.551,-0.042],[-0.808,-0.591,-0.035]],"col":[54,54,54]},{"pts":[[-0.808,-0.591,-0.035],[-0.378,-0.622,-0.018],[-0.378,-0.589,-0.042]],"col":[54,54,54]},{"pts":[[-0.807,-0.624,-0.006],[-0.378,-0.622,-0.018],[-0.808,-0.591,-0.035]],"col":[54,54,54]},{"pts":[[-0.377,-0.589,0.057],[-0.806,-0.554,0.064],[-0.377,-0.551,0.057]],"col":[54,54,54]},{"pts":[[-0.806,-0.591,0.064],[-0.806,-0.554,0.064],[-0.377,-0.589,0.057]],"col":[54,54,54]},{"pts":[[-0.377,-0.589,0.057],[-0.806,-0.624,0.036],[-0.806,-0.591,0.064]],"col":[54,54,54]},{"pts":[[-0.377,-0.622,0.034],[-0.806,-0.624,0.036],[-0.377,-0.589,0.057]],"col":[54,54,54]},{"pts":[[-0.807,-0.624,-0.006],[-0.377,-0.622,0.034],[-0.378,-0.622,-0.018]],"col":[54,54,54]},{"pts":[[-0.806,-0.624,0.036],[-0.377,-0.622,0.034],[-0.807,-0.624,-0.006]],"col":[54,54,54]},{"pts":[[-0.769,-0.397,0.073],[-0.379,-0.395,-0.051],[-0.377,-0.395,0.067]],"col":[54,54,54]},{"pts":[[-0.771,-0.397,-0.045],[-0.379,-0.395,-0.051],[-0.769,-0.397,0.073]],"col":[54,54,54]},{"pts":[[-1.373,-0.4,0.083],[-1.031,-0.399,-0.04],[-1.029,-0.399,0.078]],"col":[54,54,54]},{"pts":[[-1.375,-0.4,-0.035],[-1.031,-0.399,-0.04],[-1.373,-0.4,0.083]],"col":[54,54,54]},{"pts":[[-0.806,-0.554,0.064],[-0.378,-0.551,-0.042],[-0.377,-0.551,0.057]],"col":[54,54,54]},{"pts":[[-0.808,-0.554,-0.035],[-0.378,-0.551,-0.042],[-0.806,-0.554,0.064]],"col":[54,54,54]},{"pts":[[1.63,-0.57,0.062],[0.336,-0.378,0.083],[1.629,-0.371,0.062]],"col":[39,39,39]},{"pts":[[0.337,-0.576,0.083],[0.336,-0.378,0.083],[1.63,-0.57,0.062]],"col":[39,39,39]},{"pts":[[-0.378,-0.622,-0.018],[-0.376,-0.579,0.095],[-0.377,-0.622,0.034]],"col":[39,39,39]},{"pts":[[-0.379,-0.58,-0.079],[-0.376,-0.579,0.095],[-0.378,-0.622,-0.018]],"col":[39,39,39]},{"pts":[[-0.376,-0.579,0.095],[-0.38,-0.381,-0.08],[-0.377,-0.381,0.095]],"col":[39,39,39]},{"pts":[[-0.379,-0.58,-0.079],[-0.38,-0.381,-0.08],[-0.376,-0.579,0.095]],"col":[39,39,39]},{"pts":[[0.334,-0.576,-0.091],[1.626,-0.371,-0.113],[0.333,-0.378,-0.091]],"col":[39,39,39]},{"pts":[[1.627,-0.57,-0.112],[1.626,-0.371,-0.113],[0.334,-0.576,-0.091]],"col":[39,39,39]},{"pts":[[0.336,-0.378,0.083],[1.626,-0.371,-0.113],[1.629,-0.371,0.062]],"col":[39,39,39]},{"pts":[[0.333,-0.378,-0.091],[1.626,-0.371,-0.113],[0.336,-0.378,0.083]],"col":[39,39,39]},{"pts":[[-1.724,-0.374,-0.005],[-1.374,-0.372,0.055],[-1.723,-0.374,0.061]],"col":[30,30,30]},{"pts":[[-1.375,-0.372,-0.011],[-1.374,-0.372,0.055],[-1.724,-0.374,-0.005]],"col":[30,30,30]},{"pts":[[-1.723,-0.374,0.061],[-1.373,-0.41,0.107],[-1.722,-0.411,0.113]],"col":[30,30,30]},{"pts":[[-1.374,-0.372,0.055],[-1.373,-0.41,0.107],[-1.723,-0.374,0.061]],"col":[30,30,30]},{"pts":[[-1.722,-0.411,0.113],[-1.373,-0.466,0.107],[-1.722,-0.468,0.113]],"col":[30,30,30]},{"pts":[[-1.373,-0.41,0.107],[-1.373,-0.466,0.107],[-1.722,-0.411,0.113]],"col":[30,30,30]},{"pts":[[-1.722,-0.468,0.113],[-1.373,-0.509,0.055],[-1.723,-0.511,0.061]],"col":[30,30,30]},{"pts":[[-1.373,-0.466,0.107],[-1.373,-0.509,0.055],[-1.722,-0.468,0.113]],"col":[30,30,30]},{"pts":[[-1.723,-0.511,0.061],[-1.374,-0.509,-0.011],[-1.724,-0.511,-0.005]],"col":[30,30,30]},{"pts":[[-1.373,-0.509,0.055],[-1.374,-0.509,-0.011],[-1.723,-0.511,0.061]],"col":[30,30,30]},{"pts":[[-1.724,-0.511,-0.005],[-1.375,-0.466,-0.058],[-1.725,-0.468,-0.053]],"col":[30,30,30]},{"pts":[[-1.374,-0.509,-0.011],[-1.375,-0.466,-0.058],[-1.724,-0.511,-0.005]],"col":[30,30,30]},{"pts":[[-1.725,-0.468,-0.053],[-1.376,-0.41,-0.058],[-1.725,-0.412,-0.053]],"col":[30,30,30]},{"pts":[[-1.375,-0.466,-0.058],[-1.376,-0.41,-0.058],[-1.725,-0.468,-0.053]],"col":[30,30,30]},{"pts":[[-1.725,-0.412,-0.053],[-1.375,-0.372,-0.011],[-1.724,-0.374,-0.005]],"col":[30,30,30]},{"pts":[[-1.376,-0.41,-0.058],[-1.375,-0.372,-0.011],[-1.725,-0.412,-0.053]],"col":[30,30,30]},{"pts":[[-1.029,-0.479,0.04],[-0.77,-0.478,-0.007],[-1.03,-0.479,-0.003]],"col":[30,30,30]},{"pts":[[-0.769,-0.478,0.036],[-0.77,-0.478,-0.007],[-1.029,-0.479,0.04]],"col":[30,30,30]},{"pts":[[-0.769,-0.478,0.036],[-1.029,-0.436,0.078],[-0.769,-0.435,0.073]],"col":[30,30,30]},{"pts":[[-1.029,-0.479,0.04],[-1.029,-0.436,0.078],[-0.769,-0.478,0.036]],"col":[30,30,30]},{"pts":[[-0.769,-0.435,0.073],[-1.029,-0.399,0.078],[-0.769,-0.397,0.073]],"col":[30,30,30]},{"pts":[[-1.029,-0.436,0.078],[-1.029,-0.399,0.078],[-0.769,-0.435,0.073]],"col":[30,30,30]},{"pts":[[-1.03,-0.479,-0.003],[-0.771,-0.435,-0.045],[-1.031,-0.436,-0.04]],"col":[30,30,30]},{"pts":[[-0.77,-0.478,-0.007],[-0.771,-0.435,-0.045],[-1.03,-0.479,-0.003]],"col":[30,30,30]},{"pts":[[-1.031,-0.436,-0.04],[-0.771,-0.397,-0.045],[-1.031,-0.399,-0.04]],"col":[30,30,30]},{"pts":[[-0.771,-0.435,-0.045],[-0.771,-0.397,-0.045],[-1.031,-0.436,-0.04]],"col":[30,30,30]},{"pts":[[-1.029,-0.399,0.078],[-0.771,-0.397,-0.045],[-0.769,-0.397,0.073]],"col":[30,30,30]},{"pts":[[-1.031,-0.399,-0.04],[-0.771,-0.397,-0.045],[-1.029,-0.399,0.078]],"col":[30,30,30]},{"pts":[[0.114,0.381,0.058],[0.309,0.698,-0.063],[0.311,0.699,0.055]],"col":[21,31,22]},{"pts":[[0.112,0.381,-0.06],[0.309,0.698,-0.063],[0.114,0.381,0.058]],"col":[21,31,22]},{"pts":[[0.309,0.698,-0.063],[0.638,0.374,0.049],[0.311,0.699,0.055]],"col":[21,31,22]},{"pts":[[0.636,0.374,-0.069],[0.638,0.374,0.049],[0.309,0.698,-0.063]],"col":[21,31,22]},{"pts":[[0.636,0.374,-0.069],[0.815,0.002,0.047],[0.638,0.374,0.049]],"col":[21,31,22]},{"pts":[[0.813,0.002,-0.071],[0.815,0.002,0.047],[0.636,0.374,-0.069]],"col":[21,31,22]},{"pts":[[0.813,0.002,-0.071],[0.854,-0.375,0.046],[0.815,0.002,0.047]],"col":[21,31,22]},{"pts":[[0.852,-0.375,-0.072],[0.854,-0.375,0.046],[0.813,0.002,-0.071]],"col":[21,31,22]},{"pts":[[0.112,0.381,-0.06],[0.636,0.374,-0.069],[0.309,0.698,-0.063]],"col":[21,31,22]},{"pts":[[0.35,0.137,-0.064],[0.636,0.374,-0.069],[0.112,0.381,-0.06]],"col":[21,31,22]},{"pts":[[0.35,0.137,-0.064],[0.813,0.002,-0.071],[0.636,0.374,-0.069]],"col":[21,31,22]},{"pts":[[0.459,-0.118,-0.065],[0.813,0.002,-0.071],[0.35,0.137,-0.064]],"col":[21,31,22]},{"pts":[[0.459,-0.118,-0.065],[0.852,-0.375,-0.072],[0.813,0.002,-0.071]],"col":[21,31,22]},{"pts":[[0.48,-0.377,-0.065],[0.852,-0.375,-0.072],[0.459,-0.118,-0.065]],"col":[21,31,22]},{"pts":[[0.461,-0.117,0.053],[0.48,-0.377,-0.065],[0.459,-0.118,-0.065]],"col":[21,31,22]},{"pts":[[0.482,-0.377,0.053],[0.48,-0.377,-0.065],[0.461,-0.117,0.053]],"col":[21,31,22]},{"pts":[[0.459,-0.118,-0.065],[0.352,0.137,0.054],[0.461,-0.117,0.053]],"col":[21,31,22]},{"pts":[[0.35,0.137,-0.064],[0.352,0.137,0.054],[0.459,-0.118,-0.065]],"col":[21,31,22]},{"pts":[[0.35,0.137,-0.064],[0.114,0.381,0.058],[0.352,0.137,0.054]],"col":[21,31,22]},{"pts":[[0.112,0.381,-0.06],[0.114,0.381,0.058],[0.35,0.137,-0.064]],"col":[21,31,22]},{"pts":[[0.352,0.137,0.054],[0.311,0.699,0.055],[0.638,0.374,0.049]],"col":[21,31,22]},{"pts":[[0.114,0.381,0.058],[0.311,0.699,0.055],[0.352,0.137,0.054]],"col":[21,31,22]},{"pts":[[0.461,-0.117,0.053],[0.638,0.374,0.049],[0.815,0.002,0.047]],"col":[21,31,22]},{"pts":[[0.352,0.137,0.054],[0.638,0.374,0.049],[0.461,-0.117,0.053]],"col":[21,31,22]},{"pts":[[0.482,-0.377,0.053],[0.815,0.002,0.047],[0.854,-0.375,0.046]],"col":[21,31,22]},{"pts":[[0.461,-0.117,0.053],[0.815,0.002,0.047],[0.482,-0.377,0.053]],"col":[21,31,22]},{"pts":[[1.305,-0.222,-0.079],[1.608,-0.372,-0.084],[1.565,-0.263,-0.083]],"col":[105,73,47]},{"pts":[[1.306,-0.373,-0.079],[1.608,-0.372,-0.084],[1.305,-0.222,-0.079]],"col":[105,73,47]},{"pts":[[1.305,-0.222,-0.079],[1.723,0.172,-0.086],[1.487,0.237,-0.082]],"col":[105,73,47]},{"pts":[[1.565,-0.263,-0.083],[1.723,0.172,-0.086],[1.305,-0.222,-0.079]],"col":[105,73,47]},{"pts":[[1.567,-0.263,0.035],[1.308,-0.373,0.039],[1.307,-0.222,0.039]],"col":[105,73,47]},{"pts":[[1.61,-0.371,0.034],[1.308,-0.373,0.039],[1.567,-0.263,0.035]],"col":[105,73,47]},{"pts":[[1.489,0.237,0.036],[1.567,-0.263,0.035],[1.307,-0.222,0.039]],"col":[105,73,47]},{"pts":[[1.725,0.172,0.032],[1.567,-0.263,0.035],[1.489,0.237,0.036]],"col":[105,73,47]},{"pts":[[1.608,-0.372,-0.084],[1.567,-0.263,0.035],[1.565,-0.263,-0.083]],"col":[105,73,47]},{"pts":[[1.61,-0.371,0.034],[1.567,-0.263,0.035],[1.608,-0.372,-0.084]],"col":[105,73,47]},{"pts":[[1.565,-0.263,-0.083],[1.725,0.172,0.032],[1.723,0.172,-0.086]],"col":[105,73,47]},{"pts":[[1.567,-0.263,0.035],[1.725,0.172,0.032],[1.565,-0.263,-0.083]],"col":[105,73,47]},{"pts":[[1.489,0.237,0.036],[1.723,0.172,-0.086],[1.725,0.172,0.032]],"col":[105,73,47]},{"pts":[[1.487,0.237,-0.082],[1.723,0.172,-0.086],[1.489,0.237,0.036]],"col":[105,73,47]},{"pts":[[1.305,-0.222,-0.079],[1.489,0.237,0.036],[1.307,-0.222,0.039]],"col":[105,73,47]},{"pts":[[1.487,0.237,-0.082],[1.489,0.237,0.036],[1.305,-0.222,-0.079]],"col":[105,73,47]},{"pts":[[1.306,-0.373,-0.079],[1.307,-0.222,0.039],[1.308,-0.373,0.039]],"col":[105,73,47]},{"pts":[[1.305,-0.222,-0.079],[1.307,-0.222,0.039],[1.306,-0.373,-0.079]],"col":[105,73,47]},{"pts":[[-0.378,-0.622,-0.018],[0.336,-0.642,0.027],[0.335,-0.642,-0.034]],"col":[105,73,47]},{"pts":[[-0.377,-0.622,0.034],[0.336,-0.642,0.027],[-0.378,-0.622,-0.018]],"col":[105,73,47]},{"pts":[[0.337,-0.576,0.083],[-0.377,-0.622,0.034],[-0.376,-0.579,0.095]],"col":[105,73,47]},{"pts":[[0.336,-0.642,0.027],[-0.377,-0.622,0.034],[0.337,-0.576,0.083]],"col":[105,73,47]},{"pts":[[0.337,-0.576,0.083],[-0.377,-0.381,0.095],[0.336,-0.378,0.083]],"col":[105,73,47]},{"pts":[[-0.376,-0.579,0.095],[-0.377,-0.381,0.095],[0.337,-0.576,0.083]],"col":[105,73,47]},{"pts":[[-0.379,-0.58,-0.079],[0.335,-0.642,-0.034],[0.334,-0.576,-0.091]],"col":[105,73,47]},{"pts":[[-0.378,-0.622,-0.018],[0.335,-0.642,-0.034],[-0.379,-0.58,-0.079]],"col":[105,73,47]},{"pts":[[-0.379,-0.58,-0.079],[0.333,-0.378,-0.091],[-0.38,-0.381,-0.08]],"col":[105,73,47]},{"pts":[[0.334,-0.576,-0.091],[0.333,-0.378,-0.091],[-0.379,-0.58,-0.079]],"col":[105,73,47]},{"pts":[[-0.377,-0.381,0.095],[0.333,-0.378,-0.091],[0.336,-0.378,0.083]],"col":[105,73,47]},{"pts":[[-0.38,-0.381,-0.08],[0.333,-0.378,-0.091],[-0.377,-0.381,0.095]],"col":[105,73,47]},{"pts":[[-1.538,-0.642,0.062],[-1.539,-0.699,-0.008],[-1.538,-0.698,0.063]],"col":[38,38,38]},{"pts":[[-1.539,-0.642,-0.008],[-1.539,-0.699,-0.008],[-1.538,-0.642,0.062]],"col":[38,38,38]},{"pts":[[-1.538,-0.642,0.062],[-1.538,-0.698,0.063],[-1.539,-0.699,-0.008]],"col":[38,38,38]},{"pts":[[-1.539,-0.642,-0.008],[-1.538,-0.642,0.062],[-1.539,-0.699,-0.008]],"col":[38,38,38]},{"pts":[[-1.477,-0.656,0.024],[-1.539,-0.5,0.058],[-1.411,-0.5,0.056]],"col":[38,38,38]},{"pts":[[-1.538,-0.656,0.025],[-1.539,-0.5,0.058],[-1.477,-0.656,0.024]],"col":[38,38,38]},{"pts":[[-1.412,-0.5,-0.006],[-1.538,-0.656,0.025],[-1.477,-0.656,0.024]],"col":[38,38,38]},{"pts":[[-1.54,-0.5,-0.004],[-1.538,-0.656,0.025],[-1.412,-0.5,-0.006]],"col":[38,38,38]},{"pts":[[-0.873,-0.623,0.014],[-0.808,-0.464,0.013],[-0.982,-0.464,0.015]],"col":[38,38,38]},{"pts":[[-0.807,-0.623,0.013],[-0.808,-0.464,0.013],[-0.873,-0.623,0.014]],"col":[38,38,38]},{"pts":[[-0.873,-0.623,0.014],[-0.982,-0.464,0.015],[-0.808,-0.464,0.013]],"col":[38,38,38]},{"pts":[[-0.807,-0.623,0.013],[-0.873,-0.623,0.014],[-0.808,-0.464,0.013]],"col":[38,38,38]},{"pts":[[0.981,-0.375,-0.017],[1.306,-0.222,-0.022],[0.98,-0.224,-0.017]],"col":[36,36,36]},{"pts":[[1.307,-0.373,-0.022],[1.306,-0.222,-0.022],[0.981,-0.375,-0.017]],"col":[36,36,36]},{"pts":[[0.981,-0.375,-0.017],[0.98,-0.224,-0.017],[1.306,-0.222,-0.022]],"col":[36,36,36]},{"pts":[[1.307,-0.373,-0.022],[0.981,-0.375,-0.017],[1.306,-0.222,-0.022]],"col":[36,36,36]},{"pts":[[1.626,-0.371,-0.113],[1.63,-0.57,0.062],[1.629,-0.371,0.062]],"col":[0,0,0]},{"pts":[[1.627,-0.57,-0.112],[1.63,-0.57,0.062],[1.626,-0.371,-0.113]],"col":[0,0,0]},{"pts":[[-1.374,-0.509,-0.011],[-1.376,-0.41,-0.058],[-1.375,-0.466,-0.058]],"col":[0,0,0]},{"pts":[[-1.373,-0.509,0.055],[-1.376,-0.41,-0.058],[-1.374,-0.509,-0.011]],"col":[0,0,0]},{"pts":[[-1.373,-0.466,0.107],[-1.376,-0.41,-0.058],[-1.373,-0.509,0.055]],"col":[0,0,0]},{"pts":[[-1.373,-0.41,0.107],[-1.376,-0.41,-0.058],[-1.373,-0.466,0.107]],"col":[0,0,0]},{"pts":[[-1.374,-0.372,0.055],[-1.376,-0.41,-0.058],[-1.373,-0.41,0.107]],"col":[0,0,0]},{"pts":[[-1.375,-0.372,-0.011],[-1.376,-0.41,-0.058],[-1.374,-0.372,0.055]],"col":[0,0,0]},{"pts":[[-0.806,-0.591,0.064],[-0.808,-0.554,-0.035],[-0.806,-0.554,0.064]],"col":[0,0,0]},{"pts":[[-0.808,-0.591,-0.035],[-0.808,-0.554,-0.035],[-0.806,-0.591,0.064]],"col":[0,0,0]},{"pts":[[-0.806,-0.624,0.036],[-0.808,-0.591,-0.035],[-0.806,-0.591,0.064]],"col":[0,0,0]},{"pts":[[-0.807,-0.624,-0.006],[-0.808,-0.591,-0.035],[-0.806,-0.624,0.036]],"col":[0,0,0]}];

const DD44_FACES = window.DD44_FACES = []
    // v0.2.30 BETA: Restored exact original v0.1.58 classic DD44 Dostovei colors + 7.62x25mm port & stainless dust cover
    .concat(makeCylX(-1.30, -1.202, -0.18, 0, 0.068, 6, [72, 80, 86]).map(f => ({ ...f, isSlidePart: true })))
    .concat(makeCylX(-1.10, -0.28, -0.18, 0, 0.034, 10, [148, 160, 170]).map(f => ({ ...f, isInnerBarrel: true, barrelTipX: -1.10, slideRestX: -1.10 })))
    .concat(makeBoreHoleX(-1.302, -0.18, 0, 0.048, 10, -1).map(f => ({ ...f, isSlidePart: true })))
    // v0.2.30 BETA: Split DD44 outer slide cleanly around contoured rounded-top port opening (x:-0.78..-0.28)
    .concat(makeBox(-1.20, 0.82, -0.32, -0.024, -0.115, 0.091, [202, 212, 218]).map(f => ({ ...f, isSlidePart: true, doubleSided: false })))
    .concat(makeBox(-1.20, -0.082, -0.32, -0.024, 0.00, 0.115, [202, 212, 218]).map(f => ({ ...f, isSlidePart: true })))
    .concat(makeBox(0.382, 0.82, -0.32, -0.024, 0.00, 0.115, [202, 212, 218]).map(f => ({ ...f, isSlidePart: true, depthBias: -0.022 })))
    .concat(makeBox(-0.082, 0.382, -0.133, -0.024, 0.00, 0.115, [202, 212, 218]).map(f => ({ ...f, isSlidePart: true })))
    .concat(makeBox(-1.16, 0.78, -0.365, -0.322, -0.095, 0.095, [220, 228, 232]).map(f => ({ ...f, isSlidePart: true })))
    .concat((function () {
      // v0.2.30 BETA: True 3D recessed DD44 Dostovei ejection port pocket (x:-0.78..-0.28, y:-0.32..-0.135, z:0.092..0.115)
      // a) 4 inner 3D pocket walls (isSlidePart:true, isPocketWall:true, dark gunmetal [30,36,44])
      // b) Recessed gunmetal chamber floor (z=0.092) + curved dark-steel barrel breech cylinder ([38,44,54])
      // c) Stationary 7.62x25 brass chamber cartridge (z=0.102, !isSlidePart, hidden when mag<=0)
      // d) Flush satin-steel dust cover (z=0.111, [148,158,170]/[126,136,148], noStroke:true, isSlidePart:true)
      const out = [];
      const quadZ = (x0, x1, y0, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
      const rOnly = { isRightSideDetail: true, doubleSided: false };
      const pWallTag = { isSlidePart: true, isPocketWall: true, isEjectionPort: true, detailOverlay: false, noStroke: true, depthBias: 0, ...rOnly };
      const wc = [30, 36, 44];
      // a) 4 perpendicular interior pocket walls connecting outer slide (z=0.115) down to floor (z=0.092)
      out.push({ pts: [[-0.08, -0.32, 0.115], [0.38, -0.32, 0.115], [0.38, -0.32, 0.100], [-0.08, -0.32, 0.100]], base: wc, col: wc, ...pWallTag });
      out.push({ pts: [[-0.08, -0.135, 0.100], [0.38, -0.135, 0.100], [0.38, -0.135, 0.115], [-0.08, -0.135, 0.115]], base: wc, col: wc, ...pWallTag });
      out.push({ pts: [[-0.08, -0.32, 0.100], [-0.08, -0.135, 0.100], [-0.08, -0.135, 0.115], [-0.08, -0.32, 0.115]], base: wc, col: wc, ...pWallTag });
      out.push({ pts: [[0.38, -0.32, 0.115], [0.38, -0.135, 0.115], [0.38, -0.135, 0.100], [0.38, -0.32, 0.100]], base: wc, col: wc, ...pWallTag });
      // b) Recessed dark gunmetal chamber floor (z=0.100) + curved dark-steel barrel breech cylinder ([38,44,54])
      out.push({ pts: quadZ(-0.08, 0.38, -0.32, -0.135, 0.100), base: [26, 31, 38], col: [26, 31, 38], isSlidePart: false, isChamberWell: true, isEjectionPort: true, detailOverlay: false, noStroke: true, portLayer: "recess", depthBias: -0.001, ...rOnly });
      out.push(...makeCylX(-0.08, 0.38, -0.2275, 0.080, 0.018, 8, [38, 44, 54]).map(f => ({ ...f, isSlidePart: false, isChamberWell: true, isEjectionPort: true, detailOverlay: false, noStroke: true, portLayer: "recess", depthBias: -0.0015, ...rOnly })));
      // c) Stationary 7.62x25 brass chamber cartridge (z=0.106, !isSlidePart, hidden when mag<=0)
      const rTag = { isChamberRound: true, isSlidePart: false, isEjectionPort: true, detailOverlay: true, portLayer: "round", caliber: "7.62x25", depthBias: -0.006, ...rOnly };
      const cy = -0.2275, pLen = 0.25, pX1 = 0.30, pX0 = pX1 - pLen, cR = 0.008;
      out.push(...makeCylX(pX0, pX0 + pLen * 0.14, cy, 0.106, cR * 0.68, 8, [164, 76, 34]).map(f => ({ ...f, ...rTag })));
      out.push(...makeCylX(pX0 + pLen * 0.14, pX0 + pLen * 0.35, cy, 0.106, cR * 0.95, 8, [201, 106, 56]).map(f => ({ ...f, ...rTag })));
      out.push(...makeCylX(pX0 + pLen * 0.35, pX1, cy, 0.106, cR, 8, [216, 180, 76]).map(f => ({ ...f, ...rTag })));
      // d) Proud satin-steel dust cover (z=0.117, natural satin steel [148,158,170]/[126,136,148], noStroke:true, isSlidePart:true)
      const hoodTag = { isSlidePart: true, isDustCover: true, isWeaponBolt: true, isBarrelHood: true, isEjectionPort: true, detailOverlay: false, noStroke: true, portLayer: "hood", depthBias: -0.003, ...rOnly };
      out.push({ pts: quadZ(-0.078, 0.378, -0.318, -0.137, 0.117), base: [148, 158, 170], col: [148, 158, 170], ...hoodTag });
      out.push({ pts: quadZ(-0.078, 0.378, -0.175, -0.137, 0.117), base: [126, 136, 148], col: [126, 136, 148], ...hoodTag });
      return out;
    })())
    .concat(makeBox(-1.12, -1.00, -0.44, -0.367, -0.028, 0.028, [34, 40, 44]).map(f => ({ ...f, isSlidePart: true })))
    .concat(makeBox(0.64, 0.78, -0.44, -0.367, -0.068, 0.068, [34, 40, 44]).map(f => ({ ...f, isSlidePart: true })))
    .concat(makeBox(-1.12, 0.74, -0.016, 0.17, -0.098, 0.098, [160, 172, 180]))
    .concat(makeBox(0.18, 0.66, 0.17, 0.86, -0.092, 0.092, [202, 212, 218]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x + (y - 0.14)*0.27, y, z]) })))
    .concat(makeBox(0.24, 0.60, 0.24, 0.88, -0.064, 0.064, [42, 48, 58]).map(f => ({ ...f, isPistolMagazine: true, isPistolMagShaft: true, pts: f.pts.map(([x,y,z]) => [x + (y - 0.14)*0.27, y, z]) })))
    .concat(makeBox(0.22, 0.62, 0.85, 0.90, -0.070, 0.070, [24, 28, 36]).map(f => ({ ...f, isPistolMagazine: true, isPistolMagShaft: true, pts: f.pts.map(([x,y,z]) => [x + (y - 0.14)*0.27, y, z]) })));

const COUGAR_FACES = window.COUGAR_FACES = []
    // v0.2.30 BETA: Authentic brushed gunmetal / satin steel Cougar Magnum (.357)
    .concat(makeBox(-1.90, -0.25, -0.26, -0.04, -0.07, 0.07, [107, 117, 128])) // main barrel (#6b7580)
    .concat(makeBoreHoleX(-1.902, -0.15, 0, 0.050, 10, -1, [10, 12, 16], [151, 162, 175]))
    // Tubular under-barrel ejector rod housing (~65% forward, >= 0.002 clearance below barrel) + beveled cap + side ejector button
    .concat(makeCylX(-1.32, -0.28, 0.018, 0, 0.046, 8, [85, 94, 104]))
    .concat(makeCylX(-1.35, -1.32, 0.018, 0, 0.040, 8, [151, 162, 175]))
    .concat(makeCylX(-1.32, -1.24, 0.018, 0.052, 0.018, 6, [151, 162, 175]))
    // Top-strap frame & front blade sight
    .concat(makeBox(-1.90, 0.66, -0.312, -0.262, -0.068, 0.068, [151, 162, 175]))
    .concat(makeBox(-0.34, 0.278, 0.145, 0.215, -0.075, 0.075, [85, 94, 104]))
    .concat(makeBox(-1.76, -1.62, -0.38, -0.31, -0.03, 0.03, [59, 66, 74]))
    // Brushed satin cylinder drum (12-sided)
    .concat(makeCylX(-0.235, 0.280, -0.04, 0, 0.185, 12, [107, 117, 128]).map((f, i) => ({ ...f, isMagnumCylinder: true, col: i % 2 === 0 ? [124, 134, 146] : [85, 94, 104] })))
    .concat(makeDiscX(-0.235, -0.04, 0, 0.185, 12, -1, [107, 117, 128]).map(f => ({ ...f, isMagnumCylinder: true })))
    .concat(makeDiscX(0.280, -0.04, 0, 0.185, 12, 1, [85, 94, 104]).map(f => ({ ...f, isMagnumCylinder: true })))
    // Anti-flicker cylinder flutes (+0.0025 outward radial offset + positive depthBias over drum)
    .concat((function () {
      const out = [];
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) / 6) * Math.PI * 2;
        const rFl = 0.200, hw = (8 * Math.PI) / 180;
        const y0 = -0.04 + Math.cos(a - hw) * rFl, z0 = Math.sin(a - hw) * rFl;
        const y1 = -0.04 + Math.cos(a + hw) * rFl, z1 = Math.sin(a + hw) * rFl;
        out.push({ pts: [[-0.14, y0, z0], [0.20, y0, z0], [0.20, y1, z1], [-0.14, y1, z1]], base: [59, 66, 74], col: [59, 66, 74], isMagnumCylinder: true, isCylinderFlute: true, depthBias: -0.036 });
      }
      return out;
    })())
    // Offset chamber port recesses proudly off cylinder faces with detailOverlay tags
    .concat(_makeDrumRecesses(-0.238, -0.04, 0, 0.105, 0.042, -1).map(f => ({ ...f, isMagnumCylinder: true, detailOverlay: true, isCylinderFrontCap: true, isCylinderRecess: true })))
    .concat(_makeDrumRecesses(0.286, -0.04, 0, 0.105, 0.042, 1).map(f => ({ ...f, isMagnumCylinder: true, detailOverlay: true, isCylinderRearCap: true, isCylinderRecess: true })))
    // Unified MAGNUM_ROUND_SPEC loaded .357 rounds (3-state: true / "spent" / false; recessed front tips)
    .concat((function () {
      const out = [];
      const S = MAGNUM_ROUND_SPEC;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const cy = -0.04 + Math.cos(a) * 0.105, cz = Math.sin(a) * 0.105;
        const rTag = { isMagnumCylinder: true, isMagnumChamberRound: true, chamberIdx: i, detailOverlay: false, isCylinderRearCap: true };
        const fTag = { isMagnumCylinder: true, isMagnumChamberRound: true, chamberIdx: i, detailOverlay: false, isCylinderFrontCap: true };
        out.push(...makeDiscX(0.292, cy, cz, S.rimR, 8, 1, S.rimCol).map(f => ({ ...f, ...rTag })));
        out.push(...makeDiscX(0.296, cy, cz, S.primerR, 6, 1, S.primerCol).map(f => ({ ...f, ...rTag, isCylinderPrimer: true, isCylinderLivePrimer: true })));
        out.push(...makeDiscX(0.296, cy, cz, S.primerR, 6, 1, [38, 30, 26]).map(f => ({ ...f, ...rTag, isCylinderPrimer: true, isCylinderSpentPrimer: true })));
        out.push(...makeDiscX(-0.236, cy, cz, S.noseR, 8, -1, S.copperCol).map(f => ({ ...f, ...fTag, isCylinderFrontRecessed: true })));
        out.push(...makeDiscX(-0.2365, cy, cz, S.primerR, 6, -1, S.tipCol).map(f => ({ ...f, ...fTag, isCylinderPrimer: true, isCylinderFrontRecessed: true })));
      }
      return out;
    })())
    // Recoil shield & top strap bridge
    .concat(makeBox(0.28, 0.66, -0.18, 0.22, -0.088, 0.088, [107, 117, 128]))
    .concat(makeBox(0.30, 0.70, 0.222, 0.258, -0.088, 0.088, [85, 94, 104]))
    // v0.2.30 BETA: Restored exact v0.1.54 Cougar Magnum contoured wood grip handle (>= 0.002 clearance below tang)
    .concat(makeBox(0.34, 0.37, 0.26, 0.90, -0.062, 0.062, [172, 182, 190]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x + (y - 0.18)*0.42, y, z]) })))
    .concat(makeBox(0.71, 0.74, 0.26, 0.90, -0.062, 0.062, [172, 182, 190]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x + (y - 0.18)*0.42, y, z]) })))
    .concat(makeBox(0.372, 0.708, 0.27, 0.90, -0.072, 0.072, [120, 78, 36]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x + (y - 0.18)*0.42, y, z]) })))
    .concat(makeBox(0.38, 0.70, 0.28, 0.88, 0.088, 0.118, [148, 100, 50]).map(f => ({ ...f, detailOverlay: true, pts: f.pts.map(([x,y,z]) => [x + (y - 0.18)*0.42, y, z]) })))
    .concat(makeBox(0.38, 0.70, 0.28, 0.88, -0.118, -0.088, [148, 100, 50]).map(f => ({ ...f, detailOverlay: true, pts: f.pts.map(([x,y,z]) => [x + (y - 0.18)*0.42, y, z]) })))
    // Trigger guard & trigger
    .concat(makeBox(-0.06, 0.34, 0.38, 0.42, -0.045, 0.045, [59, 66, 74]))
    .concat(makeBox(-0.06, -0.01, 0.21, 0.42, -0.045, 0.045, [59, 66, 74]))
    .concat(makeBox(0.29, 0.34, 0.21, 0.42, -0.045, 0.045, [59, 66, 74]))
    // Swept single-action spur hammer behind recoil shield (not loop-shaped)
    .concat(makeBox(0.662, 0.76, -0.34, -0.14, -0.038, 0.038, [151, 162, 175]).map(f => ({ ...f, isMagnumHammer: true })))
    .concat(makeBox(0.72, 0.90, -0.44, -0.342, -0.032, 0.032, [107, 117, 128]).map(f => ({ ...f, isMagnumHammer: true, pts: f.pts.map(([x,y,z]) => [x + (y + 0.342) * 0.52, y, z]) })));

const KLOBB_FACES = window.KLOBB_FACES = [{"pts":[[-0.157,0.152,0.119],[0.133,0.21,0.119],[-0.04,0.558,0.122]],"col":[40,40,40]},{"pts":[[-0.273,0.385,0.12],[-0.157,0.152,0.119],[-0.04,0.558,0.122]],"col":[40,40,40]},{"pts":[[0.191,-0.023,0.118],[0.191,-0.022,0.002],[0.133,0.21,0.003]],"col":[40,40,40]},{"pts":[[0.133,0.21,0.119],[0.191,-0.023,0.118],[0.133,0.21,0.003]],"col":[40,40,40]},{"pts":[[-0.04,0.558,0.122],[0.133,0.21,0.119],[-0.04,0.559,0.005]],"col":[40,40,40]},{"pts":[[-0.04,0.559,0.005],[0.133,0.21,0.119],[0.133,0.21,0.003]],"col":[40,40,40]},{"pts":[[-0.04,0.559,0.005],[-0.273,0.385,0.12],[-0.04,0.558,0.122]],"col":[40,40,40]},{"pts":[[-0.273,0.385,0.004],[-0.273,0.385,0.12],[-0.04,0.559,0.005]],"col":[40,40,40]},{"pts":[[-0.273,0.385,0.004],[-0.157,0.153,0.003],[-0.273,0.385,0.12]],"col":[40,40,40]},{"pts":[[-0.157,0.153,0.003],[-0.157,0.152,0.119],[-0.273,0.385,0.12]],"col":[40,40,40]},{"pts":[[-0.1,-0.094,0.001],[-0.157,0.152,0.119],[-0.157,0.153,0.003]],"col":[40,40,40]},{"pts":[[-0.157,0.152,0.119],[-0.1,-0.094,0.001],[-0.1,-0.095,0.117]],"col":[40,40,40]},{"pts":[[0.191,-0.022,0.002],[-0.1,-0.094,0.001],[0.133,0.21,0.003]],"col":[40,40,40]},{"pts":[[-0.157,0.153,0.003],[0.133,0.21,0.003],[-0.1,-0.094,0.001]],"col":[40,40,40]},{"pts":[[0.133,0.21,0.003],[-0.157,0.153,0.003],[-0.04,0.559,0.005]],"col":[40,40,40]},{"pts":[[-0.157,0.153,0.003],[-0.273,0.385,0.004],[-0.04,0.559,0.005]],"col":[40,40,40]},{"pts":[[-0.1,-0.095,0.117],[0.191,-0.023,0.118],[0.133,0.21,0.119]],"col":[40,40,40]},{"pts":[[0.133,0.21,0.119],[-0.157,0.152,0.119],[-0.1,-0.095,0.117]],"col":[40,40,40]},{"pts":[[0.191,-0.023,0.118],[-0.1,-0.094,0.001],[0.191,-0.022,0.002]],"col":[40,40,40]},{"pts":[[-0.1,-0.095,0.117],[-0.1,-0.094,0.001],[0.191,-0.023,0.118]],"col":[40,40,40]},{"pts":[[1.215,-0.176,0.176],[0.983,-0.233,0.175],[1.157,-0.234,0.175]],"col":[40,40,40]},{"pts":[[1.215,-0.176,0.176],[1.157,-0.118,0.176],[0.983,-0.233,0.175]],"col":[40,40,40]},{"pts":[[1.157,-0.118,0.176],[1.012,-0.117,0.176],[0.983,-0.233,0.175]],"col":[40,40,40]},{"pts":[[0.983,-0.232,-0.057],[1.157,-0.232,-0.057],[0.983,-0.233,0.175]],"col":[40,40,40]},{"pts":[[1.157,-0.232,-0.057],[1.157,-0.234,0.175],[0.983,-0.233,0.175]],"col":[40,40,40]},{"pts":[[1.215,-0.174,-0.057],[1.157,-0.234,0.175],[1.157,-0.232,-0.057]],"col":[40,40,40]},{"pts":[[1.215,-0.174,-0.057],[1.215,-0.176,0.176],[1.157,-0.234,0.175]],"col":[40,40,40]},{"pts":[[1.157,-0.118,0.176],[1.215,-0.176,0.176],[1.215,-0.174,-0.057]],"col":[40,40,40]},{"pts":[[1.158,-0.116,-0.056],[1.157,-0.118,0.176],[1.215,-0.174,-0.057]],"col":[40,40,40]},{"pts":[[1.012,-0.117,0.176],[1.158,-0.116,-0.056],[1.012,-0.116,-0.056]],"col":[40,40,40]},{"pts":[[1.012,-0.117,0.176],[1.157,-0.118,0.176],[1.158,-0.116,-0.056]],"col":[40,40,40]},{"pts":[[0.983,-0.232,-0.057],[1.215,-0.174,-0.057],[1.157,-0.232,-0.057]],"col":[40,40,40]},{"pts":[[1.158,-0.116,-0.056],[1.215,-0.174,-0.057],[0.983,-0.232,-0.057]],"col":[40,40,40]},{"pts":[[1.012,-0.116,-0.056],[1.158,-0.116,-0.056],[0.983,-0.232,-0.057]],"col":[40,40,40]},{"pts":[[0.083,-0.114,-0.115],[0.098,-0.143,-0.115],[0.083,-0.114,-0.057]],"col":[40,40,40]},{"pts":[[0.098,-0.143,-0.115],[0.098,-0.143,-0.057],[0.083,-0.114,-0.057]],"col":[40,40,40]},{"pts":[[0.098,-0.143,-0.115],[0.127,-0.143,-0.115],[0.098,-0.143,-0.057]],"col":[40,40,40]},{"pts":[[0.127,-0.143,-0.115],[0.127,-0.143,-0.057],[0.098,-0.143,-0.057]],"col":[40,40,40]},{"pts":[[0.127,-0.143,-0.115],[0.141,-0.114,-0.115],[0.127,-0.143,-0.057]],"col":[40,40,40]},{"pts":[[0.141,-0.114,-0.115],[0.141,-0.114,-0.057],[0.127,-0.143,-0.057]],"col":[40,40,40]},{"pts":[[0.141,-0.114,-0.115],[0.127,-0.092,-0.115],[0.141,-0.114,-0.057]],"col":[40,40,40]},{"pts":[[0.127,-0.092,-0.115],[0.127,-0.092,-0.057],[0.141,-0.114,-0.057]],"col":[40,40,40]},{"pts":[[0.127,-0.092,-0.115],[0.098,-0.092,-0.115],[0.127,-0.092,-0.057]],"col":[40,40,40]},{"pts":[[0.098,-0.092,-0.115],[0.098,-0.092,-0.057],[0.127,-0.092,-0.057]],"col":[40,40,40]},{"pts":[[0.098,-0.092,-0.115],[0.083,-0.114,-0.115],[0.098,-0.092,-0.057]],"col":[40,40,40]},{"pts":[[0.083,-0.114,-0.115],[0.083,-0.114,-0.057],[0.098,-0.092,-0.057]],"col":[40,40,40]},{"pts":[[0.112,-0.114,-0.115],[0.098,-0.143,-0.115],[0.083,-0.114,-0.115]],"col":[40,40,40]},{"pts":[[0.112,-0.114,-0.115],[0.127,-0.143,-0.115],[0.098,-0.143,-0.115]],"col":[40,40,40]},{"pts":[[0.112,-0.114,-0.115],[0.141,-0.114,-0.115],[0.127,-0.143,-0.115]],"col":[40,40,40]},{"pts":[[0.112,-0.114,-0.115],[0.127,-0.092,-0.115],[0.141,-0.114,-0.115]],"col":[40,40,40]},{"pts":[[0.112,-0.114,-0.115],[0.098,-0.092,-0.115],[0.127,-0.092,-0.115]],"col":[40,40,40]},{"pts":[[0.112,-0.114,-0.115],[0.083,-0.114,-0.115],[0.098,-0.092,-0.115]],"col":[40,40,40]},{"pts":[[-0.207,-0.171,-0.115],[-0.193,-0.193,-0.115],[-0.207,-0.172,-0.057]],"col":[40,40,40]},{"pts":[[-0.193,-0.193,-0.115],[-0.193,-0.193,-0.057],[-0.207,-0.172,-0.057]],"col":[40,40,40]},{"pts":[[-0.193,-0.193,-0.115],[-0.164,-0.193,-0.115],[-0.193,-0.193,-0.057]],"col":[40,40,40]},{"pts":[[-0.164,-0.193,-0.115],[-0.164,-0.193,-0.057],[-0.193,-0.193,-0.057]],"col":[40,40,40]},{"pts":[[-0.164,-0.193,-0.115],[-0.149,-0.171,-0.115],[-0.164,-0.193,-0.057]],"col":[40,40,40]},{"pts":[[-0.149,-0.171,-0.115],[-0.149,-0.172,-0.057],[-0.164,-0.193,-0.057]],"col":[40,40,40]},{"pts":[[-0.149,-0.171,-0.115],[-0.164,-0.15,-0.115],[-0.149,-0.172,-0.057]],"col":[40,40,40]},{"pts":[[-0.164,-0.15,-0.115],[-0.164,-0.15,-0.057],[-0.149,-0.172,-0.057]],"col":[40,40,40]},{"pts":[[-0.164,-0.15,-0.115],[-0.193,-0.149,-0.115],[-0.164,-0.15,-0.057]],"col":[40,40,40]},{"pts":[[-0.193,-0.149,-0.115],[-0.193,-0.15,-0.057],[-0.164,-0.15,-0.057]],"col":[40,40,40]},{"pts":[[-0.193,-0.149,-0.115],[-0.207,-0.171,-0.115],[-0.193,-0.15,-0.057]],"col":[40,40,40]},{"pts":[[-0.207,-0.171,-0.115],[-0.207,-0.172,-0.057],[-0.193,-0.15,-0.057]],"col":[40,40,40]},{"pts":[[-0.178,-0.171,-0.115],[-0.193,-0.193,-0.115],[-0.207,-0.171,-0.115]],"col":[40,40,40]},{"pts":[[-0.178,-0.171,-0.115],[-0.164,-0.193,-0.115],[-0.193,-0.193,-0.115]],"col":[40,40,40]},{"pts":[[-0.178,-0.171,-0.115],[-0.149,-0.171,-0.115],[-0.164,-0.193,-0.115]],"col":[40,40,40]},{"pts":[[-0.178,-0.171,-0.115],[-0.164,-0.15,-0.115],[-0.149,-0.171,-0.115]],"col":[40,40,40]},{"pts":[[-0.178,-0.171,-0.115],[-0.193,-0.149,-0.115],[-0.164,-0.15,-0.115]],"col":[40,40,40]},{"pts":[[-0.178,-0.171,-0.115],[-0.207,-0.171,-0.115],[-0.193,-0.149,-0.115]],"col":[40,40,40]},{"pts":[[0.73,0.174,0.091],[0.744,0.232,0.091],[0.461,0.233,0.091]],"col":[40,40,40]},{"pts":[[0.73,0.174,0.091],[0.461,0.233,0.091],[0.461,0.175,0.09]],"col":[40,40,40]},{"pts":[[0.461,0.175,0.09],[0.461,0.233,0.091],[0.345,0.001,0.118]],"col":[40,40,40]},{"pts":[[0.461,0.233,0.091],[0.286,0.001,0.118],[0.345,0.001,0.118]],"col":[40,40,40]},{"pts":[[0.345,0.001,0.002],[0.461,0.175,0.032],[0.345,0.001,0.118]],"col":[40,40,40]},{"pts":[[0.461,0.175,0.032],[0.461,0.175,0.09],[0.345,0.001,0.118]],"col":[40,40,40]},{"pts":[[0.73,0.175,0.032],[0.461,0.175,0.09],[0.461,0.175,0.032]],"col":[40,40,40]},{"pts":[[0.73,0.175,0.032],[0.73,0.174,0.091],[0.461,0.175,0.09]],"col":[40,40,40]},{"pts":[[0.461,0.233,0.091],[0.744,0.233,0.033],[0.461,0.233,0.033]],"col":[40,40,40]},{"pts":[[0.461,0.233,0.091],[0.744,0.232,0.091],[0.744,0.233,0.033]],"col":[40,40,40]},{"pts":[[0.461,0.233,0.091],[0.461,0.233,0.033],[0.287,0.001,0.002]],"col":[40,40,40]},{"pts":[[0.286,0.001,0.118],[0.461,0.233,0.091],[0.287,0.001,0.002]],"col":[40,40,40]},{"pts":[[0.744,0.233,0.033],[0.73,0.175,0.032],[0.461,0.233,0.033]],"col":[40,40,40]},{"pts":[[0.461,0.233,0.033],[0.73,0.175,0.032],[0.461,0.175,0.032]],"col":[40,40,40]},{"pts":[[0.461,0.233,0.033],[0.461,0.175,0.032],[0.345,0.001,0.002]],"col":[40,40,40]},{"pts":[[0.287,0.001,0.002],[0.461,0.233,0.033],[0.345,0.001,0.002]],"col":[40,40,40]},{"pts":[[-0.462,-0.344,-0.262],[-0.433,-0.395,-0.262],[-0.462,-0.345,-0.146]],"col":[40,40,40]},{"pts":[[-0.433,-0.395,-0.262],[-0.433,-0.396,-0.146],[-0.462,-0.345,-0.146]],"col":[40,40,40]},{"pts":[[-0.433,-0.395,-0.262],[-0.375,-0.395,-0.262],[-0.433,-0.396,-0.146]],"col":[40,40,40]},{"pts":[[-0.375,-0.395,-0.262],[-0.375,-0.396,-0.146],[-0.433,-0.396,-0.146]],"col":[40,40,40]},{"pts":[[-0.375,-0.395,-0.262],[-0.346,-0.344,-0.262],[-0.375,-0.396,-0.146]],"col":[40,40,40]},{"pts":[[-0.346,-0.344,-0.262],[-0.346,-0.345,-0.146],[-0.375,-0.396,-0.146]],"col":[40,40,40]},{"pts":[[-0.346,-0.344,-0.262],[-0.374,-0.293,-0.261],[-0.346,-0.345,-0.146]],"col":[40,40,40]},{"pts":[[-0.374,-0.293,-0.261],[-0.375,-0.294,-0.145],[-0.346,-0.345,-0.146]],"col":[40,40,40]},{"pts":[[-0.374,-0.293,-0.261],[-0.433,-0.293,-0.261],[-0.375,-0.294,-0.145]],"col":[40,40,40]},{"pts":[[-0.433,-0.293,-0.261],[-0.433,-0.294,-0.145],[-0.375,-0.294,-0.145]],"col":[40,40,40]},{"pts":[[-0.433,-0.293,-0.261],[-0.462,-0.344,-0.262],[-0.433,-0.294,-0.145]],"col":[40,40,40]},{"pts":[[-0.462,-0.344,-0.262],[-0.462,-0.345,-0.146],[-0.433,-0.294,-0.145]],"col":[40,40,40]},{"pts":[[-0.404,-0.344,-0.262],[-0.433,-0.395,-0.262],[-0.462,-0.344,-0.262]],"col":[40,40,40]},{"pts":[[-0.404,-0.344,-0.262],[-0.375,-0.395,-0.262],[-0.433,-0.395,-0.262]],"col":[40,40,40]},{"pts":[[-0.404,-0.344,-0.262],[-0.346,-0.344,-0.262],[-0.375,-0.395,-0.262]],"col":[40,40,40]},{"pts":[[-0.404,-0.344,-0.262],[-0.374,-0.293,-0.261],[-0.346,-0.344,-0.262]],"col":[40,40,40]},{"pts":[[-0.404,-0.344,-0.262],[-0.433,-0.293,-0.261],[-0.374,-0.293,-0.261]],"col":[40,40,40]},{"pts":[[-0.404,-0.344,-0.262],[-0.462,-0.344,-0.262],[-0.433,-0.293,-0.261]],"col":[40,40,40]},{"pts":[[0.983,-0.233,0.175],[0.228,0.0,0.176],[-0.694,-0.23,0.174]],"col":[186,186,186]},{"pts":[[1.041,-0.001,0.177],[0.228,0.0,0.176],[0.983,-0.233,0.175]],"col":[186,186,186]},{"pts":[[0.229,0.002,-0.056],[0.983,-0.232,-0.057],[-0.694,-0.229,-0.058]],"col":[186,186,186]},{"pts":[[0.229,0.002,-0.056],[1.042,0.0,-0.056],[0.983,-0.232,-0.057]],"col":[186,186,186]},{"pts":[[0.924,-0.466,0.232],[-0.694,-0.463,0.231],[-0.694,-0.461,-0.117]],"col":[186,186,186]},{"pts":[[0.924,-0.466,0.232],[-0.694,-0.461,-0.117],[0.925,-0.464,-0.117]],"col":[186,186,186]},{"pts":[[0.867,-0.292,0.262],[-0.636,-0.405,0.261],[0.866,-0.408,0.261]],"col":[187,187,187]},{"pts":[[0.867,-0.292,0.262],[-0.636,-0.289,0.261],[-0.636,-0.405,0.261]],"col":[187,187,187]},{"pts":[[0.925,-0.231,-0.115],[0.924,-0.466,0.232],[0.925,-0.464,-0.117]],"col":[187,187,187]},{"pts":[[0.924,-0.466,0.232],[0.925,-0.231,-0.115],[0.925,-0.234,0.233]],"col":[187,187,187]},{"pts":[[-0.636,-0.402,-0.146],[0.867,-0.289,-0.145],[0.867,-0.405,-0.145]],"col":[187,187,187]},{"pts":[[-0.636,-0.286,-0.145],[0.867,-0.289,-0.145],[-0.636,-0.402,-0.146]],"col":[187,187,187]},{"pts":[[1.099,-0.466,0.159],[1.07,-0.451,0.145],[1.04,-0.524,0.159]],"col":[119,122,114]},{"pts":[[1.07,-0.451,0.145],[1.033,-0.495,0.145],[1.04,-0.524,0.159]],"col":[119,122,114]},{"pts":[[1.07,-0.451,0.145],[1.084,-0.458,0.109],[1.033,-0.495,0.145]],"col":[119,122,114]},{"pts":[[1.084,-0.458,0.109],[1.033,-0.509,0.108],[1.033,-0.495,0.145]],"col":[119,122,114]},{"pts":[[1.084,-0.458,0.109],[1.12,-0.473,0.109],[1.033,-0.509,0.108]],"col":[119,122,114]},{"pts":[[1.12,-0.473,0.109],[1.048,-0.538,0.108],[1.033,-0.509,0.108]],"col":[119,122,114]},{"pts":[[1.12,-0.473,0.109],[1.128,-0.48,0.145],[1.048,-0.538,0.108]],"col":[119,122,114]},{"pts":[[1.128,-0.48,0.145],[1.055,-0.553,0.144],[1.048,-0.538,0.108]],"col":[119,122,114]},{"pts":[[1.128,-0.48,0.145],[1.099,-0.466,0.159],[1.055,-0.553,0.144]],"col":[119,122,114]},{"pts":[[1.099,-0.466,0.159],[1.04,-0.524,0.159],[1.055,-0.553,0.144]],"col":[119,122,114]},{"pts":[[-1.101,-0.52,0.158],[-1.094,-0.491,0.144],[-1.159,-0.461,0.158]],"col":[119,122,114]},{"pts":[[-1.094,-0.491,0.144],[-1.137,-0.447,0.144],[-1.159,-0.461,0.158]],"col":[119,122,114]},{"pts":[[-1.094,-0.491,0.144],[-1.094,-0.505,0.107],[-1.137,-0.447,0.144]],"col":[119,122,114]},{"pts":[[-1.094,-0.505,0.107],[-1.144,-0.454,0.107],[-1.137,-0.447,0.144]],"col":[119,122,114]},{"pts":[[-1.094,-0.505,0.107],[-1.108,-0.534,0.107],[-1.144,-0.454,0.107]],"col":[119,122,114]},{"pts":[[-1.108,-0.534,0.107],[-1.181,-0.468,0.107],[-1.144,-0.454,0.107]],"col":[119,122,114]},{"pts":[[-1.108,-0.534,0.107],[-1.116,-0.549,0.143],[-1.181,-0.468,0.107]],"col":[119,122,114]},{"pts":[[-1.116,-0.549,0.143],[-1.188,-0.476,0.144],[-1.181,-0.468,0.107]],"col":[119,122,114]},{"pts":[[-1.116,-0.549,0.143],[-1.101,-0.52,0.158],[-1.188,-0.476,0.144]],"col":[119,122,114]},{"pts":[[-1.101,-0.52,0.158],[-1.159,-0.461,0.158],[-1.188,-0.476,0.144]],"col":[119,122,114]},{"pts":[[1.04,-0.524,0.159],[-1.101,-0.52,0.158],[-1.116,-0.549,0.143]],"col":[119,122,114]},{"pts":[[1.055,-0.553,0.144],[1.04,-0.524,0.159],[-1.116,-0.549,0.143]],"col":[119,122,114]},{"pts":[[1.055,-0.553,0.144],[-1.116,-0.549,0.143],[-1.108,-0.534,0.107]],"col":[119,122,114]},{"pts":[[1.048,-0.538,0.108],[1.055,-0.553,0.144],[-1.108,-0.534,0.107]],"col":[119,122,114]},{"pts":[[1.048,-0.538,0.108],[-1.108,-0.534,0.107],[-1.094,-0.505,0.107]],"col":[119,122,114]},{"pts":[[1.033,-0.509,0.108],[1.048,-0.538,0.108],[-1.094,-0.505,0.107]],"col":[119,122,114]},{"pts":[[1.033,-0.509,0.108],[-1.094,-0.505,0.107],[-1.094,-0.491,0.144]],"col":[119,122,114]},{"pts":[[1.033,-0.495,0.145],[1.033,-0.509,0.108],[-1.094,-0.491,0.144]],"col":[119,122,114]},{"pts":[[1.04,-0.524,0.159],[1.033,-0.495,0.145],[-1.101,-0.52,0.158]],"col":[119,122,114]},{"pts":[[1.033,-0.495,0.145],[-1.094,-0.491,0.144],[-1.101,-0.52,0.158]],"col":[119,122,114]},{"pts":[[-1.137,-0.446,-0.03],[-1.094,-0.489,-0.031],[-1.101,-0.518,-0.045]],"col":[119,122,114]},{"pts":[[-1.159,-0.46,-0.052],[-1.137,-0.446,-0.03],[-1.101,-0.518,-0.045]],"col":[119,122,114]},{"pts":[[-1.137,-0.446,-0.03],[-1.144,-0.453,0.006],[-1.094,-0.489,-0.031]],"col":[119,122,114]},{"pts":[[-1.144,-0.453,0.006],[-1.094,-0.504,0.006],[-1.094,-0.489,-0.031]],"col":[119,122,114]},{"pts":[[-1.101,-0.518,-0.045],[-1.094,-0.489,-0.031],[1.041,-0.522,-0.044]],"col":[119,122,114]},{"pts":[[-1.094,-0.489,-0.031],[1.033,-0.493,-0.03],[1.041,-0.522,-0.044]],"col":[119,122,114]},{"pts":[[-1.094,-0.489,-0.031],[-1.094,-0.504,0.006],[1.033,-0.493,-0.03]],"col":[119,122,114]},{"pts":[[-1.094,-0.504,0.006],[1.033,-0.508,0.007],[1.033,-0.493,-0.03]],"col":[119,122,114]},{"pts":[[-1.094,-0.504,0.006],[-1.108,-0.533,0.005],[1.033,-0.508,0.007]],"col":[119,122,114]},{"pts":[[-1.108,-0.533,0.005],[1.048,-0.537,0.007],[1.033,-0.508,0.007]],"col":[119,122,114]},{"pts":[[-1.108,-0.533,0.005],[-1.116,-0.547,-0.031],[1.048,-0.537,0.007]],"col":[119,122,114]},{"pts":[[-1.116,-0.547,-0.031],[1.055,-0.552,-0.03],[1.048,-0.537,0.007]],"col":[119,122,114]},{"pts":[[-1.116,-0.547,-0.031],[-1.101,-0.518,-0.045],[1.055,-0.552,-0.03]],"col":[119,122,114]},{"pts":[[-1.101,-0.518,-0.045],[1.041,-0.522,-0.044],[1.055,-0.552,-0.03]],"col":[119,122,114]},{"pts":[[-1.159,-0.46,-0.052],[-1.101,-0.518,-0.045],[-1.116,-0.547,-0.031]],"col":[119,122,114]},{"pts":[[-1.188,-0.475,-0.031],[-1.159,-0.46,-0.052],[-1.116,-0.547,-0.031]],"col":[119,122,114]},{"pts":[[-1.188,-0.475,-0.031],[-1.116,-0.547,-0.031],[-1.108,-0.533,0.005]],"col":[119,122,114]},{"pts":[[-1.173,-0.468,0.006],[-1.188,-0.475,-0.031],[-1.108,-0.533,0.005]],"col":[119,122,114]},{"pts":[[-1.173,-0.468,0.006],[-1.108,-0.533,0.005],[-1.094,-0.504,0.006]],"col":[119,122,114]},{"pts":[[-1.144,-0.453,0.006],[-1.173,-0.468,0.006],[-1.094,-0.504,0.006]],"col":[119,122,114]},{"pts":[[1.041,-0.522,-0.044],[1.099,-0.464,-0.044],[1.128,-0.479,-0.029]],"col":[119,122,114]},{"pts":[[1.055,-0.552,-0.03],[1.041,-0.522,-0.044],[1.128,-0.479,-0.029]],"col":[119,122,114]},{"pts":[[1.055,-0.552,-0.03],[1.128,-0.479,-0.029],[1.12,-0.472,0.007]],"col":[119,122,114]},{"pts":[[1.048,-0.537,0.007],[1.055,-0.552,-0.03],[1.12,-0.472,0.007]],"col":[119,122,114]},{"pts":[[1.048,-0.537,0.007],[1.12,-0.472,0.007],[1.084,-0.458,0.007]],"col":[119,122,114]},{"pts":[[1.033,-0.508,0.007],[1.048,-0.537,0.007],[1.084,-0.458,0.007]],"col":[119,122,114]},{"pts":[[1.033,-0.508,0.007],[1.084,-0.458,0.007],[1.07,-0.45,-0.029]],"col":[119,122,114]},{"pts":[[1.033,-0.493,-0.03],[1.033,-0.508,0.007],[1.07,-0.45,-0.029]],"col":[119,122,114]},{"pts":[[1.033,-0.493,-0.03],[1.07,-0.45,-0.029],[1.099,-0.464,-0.044]],"col":[119,122,114]},{"pts":[[1.041,-0.522,-0.044],[1.033,-0.493,-0.03],[1.099,-0.464,-0.044]],"col":[119,122,114]},{"pts":[[1.07,-0.233,0.146],[1.07,-0.451,0.145],[1.099,-0.466,0.159]],"col":[119,122,114]},{"pts":[[1.07,-0.233,0.146],[1.085,-0.233,0.11],[1.07,-0.451,0.145]],"col":[119,122,114]},{"pts":[[1.085,-0.233,0.11],[1.084,-0.458,0.109],[1.07,-0.451,0.145]],"col":[119,122,114]},{"pts":[[1.085,-0.233,0.11],[1.121,-0.233,0.11],[1.084,-0.458,0.109]],"col":[119,122,114]},{"pts":[[1.121,-0.233,0.11],[1.12,-0.473,0.109],[1.084,-0.458,0.109]],"col":[119,122,114]},{"pts":[[1.121,-0.233,0.11],[1.128,-0.233,0.146],[1.12,-0.473,0.109]],"col":[119,122,114]},{"pts":[[1.128,-0.233,0.146],[1.128,-0.48,0.145],[1.12,-0.473,0.109]],"col":[119,122,114]},{"pts":[[1.128,-0.233,0.146],[1.099,-0.233,0.161],[1.128,-0.48,0.145]],"col":[119,122,114]},{"pts":[[1.099,-0.233,0.161],[1.099,-0.466,0.159],[1.128,-0.48,0.145]],"col":[119,122,114]},{"pts":[[1.099,-0.233,0.161],[1.07,-0.233,0.146],[1.099,-0.466,0.159]],"col":[119,122,114]},{"pts":[[1.099,-0.464,-0.044],[1.07,-0.45,-0.029],[1.099,-0.232,-0.042]],"col":[119,122,114]},{"pts":[[1.07,-0.45,-0.029],[1.07,-0.232,-0.028],[1.099,-0.232,-0.042]],"col":[119,122,114]},{"pts":[[1.07,-0.45,-0.029],[1.084,-0.458,0.007],[1.07,-0.232,-0.028]],"col":[119,122,114]},{"pts":[[1.084,-0.458,0.007],[1.085,-0.232,0.008],[1.07,-0.232,-0.028]],"col":[119,122,114]},{"pts":[[1.084,-0.458,0.007],[1.12,-0.472,0.007],[1.085,-0.232,0.008]],"col":[119,122,114]},{"pts":[[1.12,-0.472,0.007],[1.121,-0.233,0.008],[1.085,-0.232,0.008]],"col":[119,122,114]},{"pts":[[1.12,-0.472,0.007],[1.128,-0.479,-0.029],[1.121,-0.233,0.008]],"col":[119,122,114]},{"pts":[[1.128,-0.479,-0.029],[1.128,-0.232,-0.028],[1.121,-0.233,0.008]],"col":[119,122,114]},{"pts":[[1.128,-0.479,-0.029],[1.099,-0.464,-0.044],[1.128,-0.232,-0.028]],"col":[119,122,114]},{"pts":[[1.099,-0.464,-0.044],[1.099,-0.232,-0.042],[1.128,-0.232,-0.028]],"col":[119,122,114]},{"pts":[[-1.159,-0.461,0.158],[-1.137,-0.447,0.144],[-1.165,-0.048,0.161]],"col":[119,122,114]},{"pts":[[-1.137,-0.447,0.144],[-1.136,-0.055,0.146],[-1.165,-0.048,0.161]],"col":[119,122,114]},{"pts":[[-1.137,-0.447,0.144],[-1.144,-0.454,0.107],[-1.136,-0.055,0.146]],"col":[119,122,114]},{"pts":[[-1.144,-0.454,0.107],[-1.144,-0.062,0.11],[-1.136,-0.055,0.146]],"col":[119,122,114]},{"pts":[[-1.144,-0.454,0.107],[-1.181,-0.468,0.107],[-1.144,-0.062,0.11]],"col":[119,122,114]},{"pts":[[-1.181,-0.468,0.107],[-1.173,-0.062,0.11],[-1.144,-0.062,0.11]],"col":[119,122,114]},{"pts":[[-1.181,-0.468,0.107],[-1.188,-0.476,0.144],[-1.173,-0.062,0.11]],"col":[119,122,114]},{"pts":[[-1.188,-0.476,0.144],[-1.187,-0.055,0.139],[-1.173,-0.062,0.11]],"col":[119,122,114]},{"pts":[[-1.188,-0.476,0.144],[-1.159,-0.461,0.158],[-1.187,-0.055,0.139]],"col":[119,122,114]},{"pts":[[-1.159,-0.461,0.158],[-1.165,-0.048,0.161],[-1.187,-0.055,0.139]],"col":[119,122,114]},{"pts":[[-0.927,-0.403,0.057],[-0.926,-0.345,0.116],[-1.275,-0.345,0.115]],"col":[119,122,114]},{"pts":[[-1.275,-0.403,0.057],[-0.927,-0.403,0.057],[-1.275,-0.345,0.115]],"col":[119,122,114]},{"pts":[[-0.926,-0.345,-0.001],[-0.927,-0.403,0.057],[-1.275,-0.403,0.057]],"col":[119,122,114]},{"pts":[[-1.275,-0.344,-0.001],[-0.926,-0.345,-0.001],[-1.275,-0.403,0.057]],"col":[119,122,114]},{"pts":[[-0.926,-0.287,0.058],[-0.926,-0.345,-0.001],[-1.275,-0.344,-0.001]],"col":[119,122,114]},{"pts":[[-1.275,-0.286,0.058],[-0.926,-0.287,0.058],[-1.275,-0.344,-0.001]],"col":[119,122,114]},{"pts":[[-0.926,-0.345,0.116],[-0.926,-0.287,0.058],[-1.275,-0.286,0.058]],"col":[119,122,114]},{"pts":[[-1.275,-0.345,0.115],[-0.926,-0.345,0.116],[-1.275,-0.286,0.058]],"col":[119,122,114]},{"pts":[[-1.165,-0.046,-0.042],[-1.136,-0.054,-0.028],[-1.159,-0.46,-0.052]],"col":[119,122,114]},{"pts":[[-1.165,-0.046,-0.042],[-1.159,-0.46,-0.052],[-1.188,-0.475,-0.031]],"col":[119,122,114]},{"pts":[[-1.187,-0.054,-0.021],[-1.165,-0.046,-0.042],[-1.188,-0.475,-0.031]],"col":[119,122,114]},{"pts":[[-1.187,-0.054,-0.021],[-1.188,-0.475,-0.031],[-1.173,-0.468,0.006]],"col":[119,122,114]},{"pts":[[-1.173,-0.061,0.008],[-1.187,-0.054,-0.021],[-1.173,-0.468,0.006]],"col":[119,122,114]},{"pts":[[-1.173,-0.061,0.008],[-1.173,-0.468,0.006],[-1.144,-0.453,0.006]],"col":[119,122,114]},{"pts":[[-1.144,-0.061,0.008],[-1.173,-0.061,0.008],[-1.144,-0.453,0.006]],"col":[119,122,114]},{"pts":[[-1.144,-0.061,0.008],[-1.144,-0.453,0.006],[-1.137,-0.446,-0.03]],"col":[119,122,114]},{"pts":[[-1.136,-0.054,-0.028],[-1.144,-0.061,0.008],[-1.137,-0.446,-0.03]],"col":[119,122,114]},{"pts":[[-1.136,-0.054,-0.028],[-1.137,-0.446,-0.03],[-1.159,-0.46,-0.052]],"col":[119,122,114]},{"pts":[[-1.165,-0.048,0.161],[-1.136,-0.055,0.146],[-1.165,0.025,0.11]],"col":[119,122,114]},{"pts":[[-1.136,-0.055,0.146],[-1.136,0.003,0.103],[-1.165,0.025,0.11]],"col":[119,122,114]},{"pts":[[-1.165,0.025,0.11],[-1.136,0.003,0.103],[-1.165,0.026,0.009]],"col":[119,122,114]},{"pts":[[-1.136,0.003,0.103],[-1.136,0.004,0.016],[-1.165,0.026,0.009]],"col":[119,122,114]},{"pts":[[-1.165,0.026,0.009],[-1.136,0.004,0.016],[-1.165,-0.046,-0.042]],"col":[119,122,114]},{"pts":[[-1.136,0.004,0.016],[-1.136,-0.054,-0.028],[-1.165,-0.046,-0.042]],"col":[119,122,114]},{"pts":[[-1.136,-0.055,0.146],[-1.144,-0.062,0.11],[-1.136,0.003,0.103]],"col":[119,122,114]},{"pts":[[-1.144,-0.062,0.11],[-1.144,-0.025,0.088],[-1.136,0.003,0.103]],"col":[119,122,114]},{"pts":[[-1.136,0.003,0.103],[-1.144,-0.025,0.088],[-1.136,0.004,0.016]],"col":[119,122,114]},{"pts":[[-1.144,-0.025,0.088],[-1.144,-0.025,0.03],[-1.136,0.004,0.016]],"col":[119,122,114]},{"pts":[[-1.136,0.004,0.016],[-1.144,-0.025,0.03],[-1.136,-0.054,-0.028]],"col":[119,122,114]},{"pts":[[-1.144,-0.025,0.03],[-1.144,-0.061,0.008],[-1.136,-0.054,-0.028]],"col":[119,122,114]},{"pts":[[-1.144,-0.062,0.11],[-1.173,-0.062,0.11],[-1.144,-0.025,0.088]],"col":[119,122,114]},{"pts":[[-1.173,-0.062,0.11],[-1.173,-0.033,0.088],[-1.144,-0.025,0.088]],"col":[119,122,114]},{"pts":[[-1.144,-0.025,0.088],[-1.173,-0.033,0.088],[-1.144,-0.025,0.03]],"col":[119,122,114]},{"pts":[[-1.173,-0.033,0.088],[-1.173,-0.032,0.03],[-1.144,-0.025,0.03]],"col":[119,122,114]},{"pts":[[-1.144,-0.025,0.03],[-1.173,-0.032,0.03],[-1.144,-0.061,0.008]],"col":[119,122,114]},{"pts":[[-1.173,-0.062,0.11],[-1.187,-0.055,0.139],[-1.173,-0.033,0.088]],"col":[119,122,114]},{"pts":[[-1.187,-0.055,0.139],[-1.187,0.004,0.103],[-1.173,-0.033,0.088]],"col":[119,122,114]},{"pts":[[-1.173,-0.033,0.088],[-1.187,0.004,0.103],[-1.173,-0.032,0.03]],"col":[119,122,114]},{"pts":[[-1.187,0.004,0.103],[-1.187,0.004,0.016],[-1.173,-0.032,0.03]],"col":[119,122,114]},{"pts":[[-1.173,-0.032,0.03],[-1.187,0.004,0.016],[-1.173,-0.061,0.008]],"col":[119,122,114]},{"pts":[[-1.187,0.004,0.016],[-1.187,-0.054,-0.021],[-1.173,-0.061,0.008]],"col":[119,122,114]},{"pts":[[-1.187,-0.055,0.139],[-1.165,-0.048,0.161],[-1.187,0.004,0.103]],"col":[119,122,114]},{"pts":[[-1.165,-0.048,0.161],[-1.165,0.025,0.11],[-1.187,0.004,0.103]],"col":[119,122,114]},{"pts":[[-1.187,0.004,0.103],[-1.165,0.025,0.11],[-1.187,0.004,0.016]],"col":[119,122,114]},{"pts":[[-1.165,0.025,0.11],[-1.165,0.026,0.009],[-1.187,0.004,0.016]],"col":[119,122,114]},{"pts":[[-1.187,0.004,0.016],[-1.165,0.026,0.009],[-1.187,-0.054,-0.021]],"col":[119,122,114]},{"pts":[[-1.165,0.026,0.009],[-1.165,-0.046,-0.042],[-1.187,-0.054,-0.021]],"col":[119,122,114]},{"pts":[[-1.173,-0.032,0.03],[-1.173,-0.061,0.008],[-1.144,-0.061,0.008]],"col":[119,122,114]},{"pts":[[-0.926,-0.345,0.108],[-0.927,-0.396,0.057],[-1.275,-0.345,0.115]],"col":[119,122,114]},{"pts":[[-0.927,-0.396,0.057],[-1.275,-0.403,0.057],[-1.275,-0.345,0.115]],"col":[119,122,114]},{"pts":[[-0.927,-0.396,0.057],[-0.926,-0.345,0.007],[-1.275,-0.403,0.057]],"col":[119,122,114]},{"pts":[[-0.926,-0.345,0.007],[-1.275,-0.344,-0.001],[-1.275,-0.403,0.057]],"col":[119,122,114]},{"pts":[[-0.926,-0.345,0.007],[-0.926,-0.294,0.058],[-1.275,-0.344,-0.001]],"col":[119,122,114]},{"pts":[[-0.926,-0.294,0.058],[-1.275,-0.286,0.058],[-1.275,-0.344,-0.001]],"col":[119,122,114]},{"pts":[[-0.926,-0.294,0.058],[-0.926,-0.345,0.108],[-1.275,-0.286,0.058]],"col":[119,122,114]},{"pts":[[-0.926,-0.345,0.108],[-1.275,-0.345,0.115],[-1.275,-0.286,0.058]],"col":[119,122,114]},{"pts":[[-0.927,-0.396,0.057],[-0.926,-0.294,0.058],[-0.926,-0.345,0.007]],"col":[119,122,114]},{"pts":[[-0.926,-0.345,0.108],[-0.926,-0.294,0.058],[-0.927,-0.396,0.057]],"col":[119,122,114]},{"pts":[[0.693,-0.0,0.119],[1.158,-0.001,0.177],[1.042,0.115,0.119]],"col":[194,135,78]},{"pts":[[0.81,0.58,0.18],[1.042,0.115,0.119],[1.275,0.579,0.18]],"col":[194,135,78]},{"pts":[[0.81,0.58,0.18],[0.693,-0.0,0.119],[1.042,0.115,0.119]],"col":[194,135,78]},{"pts":[[1.042,0.115,0.119],[1.158,0.0,-0.055],[1.042,0.116,0.003]],"col":[194,135,78]},{"pts":[[1.042,0.115,0.119],[1.158,-0.001,0.177],[1.158,0.0,-0.055]],"col":[194,135,78]},{"pts":[[1.275,0.579,0.18],[1.042,0.116,0.003],[1.275,0.581,-0.052]],"col":[194,135,78]},{"pts":[[1.275,0.579,0.18],[1.042,0.115,0.119],[1.042,0.116,0.003]],"col":[194,135,78]},{"pts":[[1.275,0.579,0.18],[1.275,0.581,-0.052],[0.81,0.58,0.18]],"col":[194,135,78]},{"pts":[[1.275,0.581,-0.052],[0.81,0.581,-0.052],[0.81,0.58,0.18]],"col":[194,135,78]},{"pts":[[0.81,0.58,0.18],[0.81,0.581,-0.052],[0.693,0.001,0.002]],"col":[194,135,78]},{"pts":[[0.693,-0.0,0.119],[0.81,0.58,0.18],[0.693,0.001,0.002]],"col":[194,135,78]},{"pts":[[1.042,0.0,-0.041],[1.158,-0.001,0.177],[1.041,-0.001,0.162]],"col":[194,135,78]},{"pts":[[1.158,0.0,-0.055],[1.158,-0.001,0.177],[1.042,0.0,-0.041]],"col":[194,135,78]},{"pts":[[1.158,0.0,-0.055],[0.693,0.001,0.002],[1.042,0.116,0.003]],"col":[194,135,78]},{"pts":[[1.042,0.116,0.003],[0.81,0.581,-0.052],[1.275,0.581,-0.052]],"col":[194,135,78]},{"pts":[[0.693,0.001,0.002],[0.81,0.581,-0.052],[1.042,0.116,0.003]],"col":[194,135,78]},{"pts":[[0.229,0.002,-0.056],[-0.694,-0.229,-0.058],[-0.694,-0.23,0.174]],"col":[161,161,161]},{"pts":[[0.228,0.0,0.176],[0.229,0.002,-0.056],[-0.694,-0.23,0.174]],"col":[161,161,161]},{"pts":[[0.228,0.0,0.176],[1.041,-0.001,0.177],[0.229,0.002,-0.056]],"col":[161,161,161]},{"pts":[[0.229,0.002,-0.056],[1.041,-0.001,0.177],[1.042,0.0,-0.056]],"col":[161,161,161]},{"pts":[[1.042,0.0,-0.056],[0.983,-0.233,0.175],[0.983,-0.232,-0.057]],"col":[161,161,161]},{"pts":[[0.983,-0.233,0.175],[1.042,0.0,-0.056],[1.041,-0.001,0.177]],"col":[161,161,161]},{"pts":[[0.925,-0.233,0.175],[0.983,-0.232,-0.057],[0.983,-0.233,0.175]],"col":[161,161,161]},{"pts":[[0.925,-0.232,-0.057],[0.983,-0.232,-0.057],[0.925,-0.233,0.175]],"col":[161,161,161]},{"pts":[[-0.694,-0.463,0.231],[0.924,-0.466,0.232],[0.866,-0.408,0.261]],"col":[161,161,161]},{"pts":[[-0.694,-0.463,0.231],[0.866,-0.408,0.261],[-0.636,-0.405,0.261]],"col":[161,161,161]},{"pts":[[0.925,-0.234,0.233],[0.866,-0.408,0.261],[0.924,-0.466,0.232]],"col":[161,161,161]},{"pts":[[0.925,-0.234,0.233],[0.867,-0.292,0.262],[0.866,-0.408,0.261]],"col":[161,161,161]},{"pts":[[-0.636,-0.289,0.261],[0.867,-0.292,0.262],[0.925,-0.234,0.233]],"col":[161,161,161]},{"pts":[[-0.694,-0.23,0.233],[-0.636,-0.289,0.261],[0.925,-0.234,0.233]],"col":[161,161,161]},{"pts":[[-0.636,-0.405,0.261],[-0.636,-0.289,0.261],[-0.694,-0.23,0.233]],"col":[161,161,161]},{"pts":[[-0.636,-0.405,0.261],[-0.694,-0.23,0.233],[-0.694,-0.463,0.231]],"col":[161,161,161]},{"pts":[[0.925,-0.231,-0.115],[-0.694,-0.23,0.233],[0.925,-0.234,0.233]],"col":[161,161,161]},{"pts":[[-0.694,-0.23,0.233],[0.925,-0.231,-0.115],[-0.694,-0.228,-0.116]],"col":[161,161,161]},{"pts":[[0.925,-0.464,-0.117],[-0.694,-0.461,-0.117],[-0.636,-0.402,-0.146]],"col":[161,161,161]},{"pts":[[0.925,-0.464,-0.117],[-0.636,-0.402,-0.146],[0.867,-0.405,-0.145]],"col":[161,161,161]},{"pts":[[-0.694,-0.228,-0.116],[-0.636,-0.402,-0.146],[-0.694,-0.461,-0.117]],"col":[161,161,161]},{"pts":[[-0.636,-0.402,-0.146],[-0.694,-0.228,-0.116],[-0.636,-0.286,-0.145]],"col":[161,161,161]},{"pts":[[0.867,-0.289,-0.145],[-0.636,-0.286,-0.145],[-0.694,-0.228,-0.116]],"col":[161,161,161]},{"pts":[[0.925,-0.231,-0.115],[0.867,-0.289,-0.145],[-0.694,-0.228,-0.116]],"col":[161,161,161]},{"pts":[[0.925,-0.231,-0.115],[0.867,-0.405,-0.145],[0.867,-0.289,-0.145]],"col":[161,161,161]},{"pts":[[0.867,-0.405,-0.145],[0.925,-0.231,-0.115],[0.925,-0.464,-0.117]],"col":[161,161,161]},{"pts":[[-0.694,-0.228,-0.116],[-0.926,-0.345,-0.001],[-0.926,-0.287,0.058]],"col":[161,161,161]},{"pts":[[-0.926,-0.287,0.058],[-0.926,-0.345,0.116],[-0.694,-0.23,0.233]],"col":[161,161,161]},{"pts":[[-0.694,-0.23,0.233],[-0.926,-0.345,0.116],[-0.694,-0.463,0.231]],"col":[161,161,161]},{"pts":[[-0.926,-0.345,0.116],[-0.927,-0.403,0.057],[-0.694,-0.463,0.231]],"col":[161,161,161]},{"pts":[[-0.694,-0.463,0.231],[-0.927,-0.403,0.057],[-0.694,-0.461,-0.117]],"col":[161,161,161]},{"pts":[[-0.694,-0.461,-0.117],[-0.927,-0.403,0.057],[-0.926,-0.345,-0.001]],"col":[161,161,161]},{"pts":[[-0.694,-0.228,-0.116],[-0.694,-0.461,-0.117],[-0.926,-0.345,-0.001]],"col":[161,161,161]},{"pts":[[0.692,-0.524,0.231],[0.692,-0.465,0.232],[0.46,-0.465,0.232]],"col":[56,56,56]},{"pts":[[0.46,-0.523,0.231],[0.692,-0.524,0.231],[0.46,-0.465,0.232]],"col":[56,56,56]},{"pts":[[0.46,-0.523,0.231],[0.634,-0.581,0.231],[0.692,-0.524,0.231]],"col":[56,56,56]},{"pts":[[0.518,-0.581,0.231],[0.634,-0.581,0.231],[0.46,-0.523,0.231]],"col":[56,56,56]},{"pts":[[0.692,-0.524,0.231],[0.692,-0.465,0.174],[0.692,-0.465,0.232]],"col":[56,56,56]},{"pts":[[0.692,-0.524,0.231],[0.692,-0.523,0.173],[0.692,-0.465,0.174]],"col":[56,56,56]},{"pts":[[0.634,-0.581,0.231],[0.692,-0.523,0.173],[0.692,-0.524,0.231]],"col":[56,56,56]},{"pts":[[0.692,-0.523,0.173],[0.634,-0.581,0.231],[0.634,-0.581,0.173]],"col":[56,56,56]},{"pts":[[0.518,-0.581,0.231],[0.634,-0.581,0.173],[0.634,-0.581,0.231]],"col":[56,56,56]},{"pts":[[0.518,-0.581,0.231],[0.518,-0.581,0.173],[0.634,-0.581,0.173]],"col":[56,56,56]},{"pts":[[0.46,-0.523,0.231],[0.518,-0.581,0.173],[0.518,-0.581,0.231]],"col":[56,56,56]},{"pts":[[0.46,-0.523,0.231],[0.46,-0.523,0.173],[0.518,-0.581,0.173]],"col":[56,56,56]},{"pts":[[0.46,-0.523,0.173],[0.46,-0.465,0.232],[0.46,-0.465,0.174]],"col":[56,56,56]},{"pts":[[0.46,-0.465,0.232],[0.46,-0.523,0.173],[0.46,-0.523,0.231]],"col":[56,56,56]},{"pts":[[0.692,-0.465,0.174],[0.692,-0.523,0.173],[0.46,-0.465,0.174]],"col":[56,56,56]},{"pts":[[0.692,-0.523,0.173],[0.46,-0.523,0.173],[0.46,-0.465,0.174]],"col":[56,56,56]},{"pts":[[0.634,-0.581,0.173],[0.46,-0.523,0.173],[0.692,-0.523,0.173]],"col":[56,56,56]},{"pts":[[0.634,-0.581,0.173],[0.518,-0.581,0.173],[0.46,-0.523,0.173]],"col":[56,56,56]},{"pts":[[0.692,-0.522,-0.059],[0.692,-0.464,-0.059],[0.46,-0.463,-0.059]],"col":[56,56,56]},{"pts":[[0.46,-0.521,-0.059],[0.692,-0.522,-0.059],[0.46,-0.463,-0.059]],"col":[56,56,56]},{"pts":[[0.46,-0.521,-0.059],[0.634,-0.58,-0.059],[0.692,-0.522,-0.059]],"col":[56,56,56]},{"pts":[[0.518,-0.579,-0.059],[0.634,-0.58,-0.059],[0.46,-0.521,-0.059]],"col":[56,56,56]},{"pts":[[0.692,-0.522,-0.059],[0.692,-0.463,-0.117],[0.692,-0.464,-0.059]],"col":[56,56,56]},{"pts":[[0.692,-0.522,-0.059],[0.692,-0.521,-0.117],[0.692,-0.463,-0.117]],"col":[56,56,56]},{"pts":[[0.634,-0.58,-0.059],[0.692,-0.521,-0.117],[0.692,-0.522,-0.059]],"col":[56,56,56]},{"pts":[[0.692,-0.521,-0.117],[0.634,-0.58,-0.059],[0.634,-0.579,-0.117]],"col":[56,56,56]},{"pts":[[0.518,-0.579,-0.059],[0.634,-0.579,-0.117],[0.634,-0.58,-0.059]],"col":[56,56,56]},{"pts":[[0.518,-0.579,-0.059],[0.518,-0.579,-0.117],[0.634,-0.579,-0.117]],"col":[56,56,56]},{"pts":[[0.46,-0.521,-0.059],[0.518,-0.579,-0.117],[0.518,-0.579,-0.059]],"col":[56,56,56]},{"pts":[[0.46,-0.521,-0.059],[0.46,-0.521,-0.117],[0.518,-0.579,-0.117]],"col":[56,56,56]},{"pts":[[0.46,-0.521,-0.117],[0.46,-0.463,-0.059],[0.46,-0.463,-0.117]],"col":[56,56,56]},{"pts":[[0.46,-0.463,-0.059],[0.46,-0.521,-0.117],[0.46,-0.521,-0.059]],"col":[56,56,56]},{"pts":[[0.692,-0.463,-0.117],[0.692,-0.521,-0.117],[0.46,-0.463,-0.117]],"col":[56,56,56]},{"pts":[[0.692,-0.521,-0.117],[0.46,-0.521,-0.117],[0.46,-0.463,-0.117]],"col":[56,56,56]},{"pts":[[0.634,-0.579,-0.117],[0.46,-0.521,-0.117],[0.692,-0.521,-0.117]],"col":[56,56,56]},{"pts":[[0.634,-0.579,-0.117],[0.518,-0.579,-0.117],[0.46,-0.521,-0.117]],"col":[56,56,56]},{"pts":[[-0.694,-0.228,-0.116],[-0.926,-0.287,0.058],[-0.694,-0.23,0.233]],"col":[248,248,248]}];

const PHANTOM_FACES = window.PHANTOM_FACES = []
    .concat(makeCylX(-1.12, -0.92, -0.15, 0, 0.052, 8, [68, 76, 84]))
    .concat(makeBoreHoleX(-1.122, -0.15, 0, 0.036, 10, -1))
    .concat(makeCylX(-0.92, -0.32, -0.15, 0, 0.088, 8, [52, 58, 66]))
    .concat([-0.82, -0.66, -0.50].flatMap(vx => makeCylX(vx, vx + 0.04, -0.15, 0, 0.093, 8, [26, 30, 36])))
    // v0.2.30 BETA: Split Phantom upper receiver around open port window (x:-0.14..0.28, y:-0.225..-0.095, z>0)
    .concat(makeBox(-0.34, 0.88, -0.25, -0.05, -0.115, 0.00, [66, 72, 80]))
    .concat(makeBox(-0.34, -0.142, -0.25, -0.05, 0.00, 0.115, [66, 72, 80]))
    .concat(makeBox(0.282, 0.88, -0.25, -0.05, 0.00, 0.115, [66, 72, 80]).map(f => ({ ...f, depthBias: -0.024 })))
    .concat(makeBox(-0.142, 0.282, -0.093, -0.05, 0.00, 0.115, [66, 72, 80]))
    .concat(makeBox(-0.32, 0.86, -0.275, -0.25, -0.088, 0.088, [88, 96, 106]))
    .concat(makeBox(-0.24, 0.86, -0.285, -0.255, -0.105, -0.082, [48, 54, 62]))
    .concat(makeBox(-0.24, 0.86, -0.285, -0.255, 0.082, 0.105, [48, 54, 62]))
    .concat(makeBox(-0.26, -0.22, -0.285, -0.12, -0.105, 0.105, [36, 40, 46]))
    .concat(makeBox(-0.34, 0.88, -0.05, 0.08, -0.10, 0.10, [52, 58, 66]))
    .concat(makeEjectionPortCutaway(-0.14, 0.28, -0.225, -0.095, 0.117, { rightOnly: true, caliber: "5.56" }))
    .concat(makeBox(-0.10, 0.24, -0.215, -0.105, 0.104, 0.111, [207, 216, 227]).map(f => ({ ...f, isDustCover: true, isWeaponBolt: true, isRightSideDetail: true, isEjectionPort: true, noStroke: false, isSteelEdge: true, depthBias: -0.014 })))
    .concat(makeBox(-0.18, 0.12, 0.06, 0.12, -0.072, 0.072, [6, 8, 12]))
    .concat(makeBox(-0.16, 0.10, 0.08, 0.98, -0.062, 0.062, [42, 46, 52]).map(f => ({ ...f, isSmgMagazine: true })))
    .concat(makeCylX(-0.12, 0.06, 0.10, 0, 0.022, 8, [234, 179, 8]).map(f => ({ ...f, isSmgMagazine: true, isMagazineTopRound: true })))
    .concat(makeBox(0.38, 0.62, -0.05, 0.82, -0.072, 0.072, [48, 52, 58]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x + (y - 0.05) * 0.22, y, z]) })))
    .concat(makeBox(0.14, 0.42, 0.22, 0.26, -0.045, 0.045, [38, 42, 48]))
    .concat(makeBox(0.14, 0.18, 0.08, 0.26, -0.045, 0.045, [38, 42, 48]));

const SHOTGUN_FACES = window.SHOTGUN_FACES = []
    .concat(makeCylX(-2.08, 0.42, -0.14, 0, 0.062, 8, [186, 196, 202]))
    .concat(makeCylX(-2.09, -2.02, -0.14, 0, 0.068, 8, [120, 130, 140]))
    .concat(makeBox(-2.06, -2.02, -0.225, -0.20, -0.012, 0.012, [234, 179, 8]))
    .concat(makeBoreHoleX(-2.092, -0.14, 0, 0.048, 10, -1))
    .concat(makeCylX(-1.76, 0.18, -0.05, 0, 0.040, 8, [116, 126, 132]))
    .concat(makeCylX(-1.68, -0.96, -0.05, 0, 0.094, 8, [138, 86, 46]).map(f => ({ ...f, isShotgunPump: true, pumpDepthBias: -0.018 })))
    .concat([-1.58, -1.44, -1.30, -1.16, -1.04].flatMap(gx => makeCylX(gx, gx + 0.036, -0.05, 0, 0.099, 8, [54, 32, 18]).map(f => ({ ...f, isShotgunPump: true, pumpDepthBias: -0.028 }))))
    .concat(makeBox(-0.25, 0.55, -0.22, 0.12, -0.115, 0.115, [154, 164, 170]))
    .concat(makeBox(-0.23, 0.53, -0.255, -0.22, -0.082, 0.082, [174, 184, 192]))
    .concat(makeBox(-0.18, 0.18, 0.115, 0.126, -0.052, 0.052, [10, 12, 16]))
    .concat(makeEjectionPortCutaway(-0.02, 0.24, -0.165, -0.055, 0.116, { isShotgun: true, rightOnly: true }))
    .concat(makeBox(0.02, 0.23, -0.155, -0.065, 0.1185, 0.1205, [186, 196, 206]).map(f => ({ ...f, isWeaponBolt: true, isRightSideDetail: true, isEjectionPort: true, detailOverlay: true, portLayer: "bolt" })))
    .concat(makeBox(0.55, 1.48, -0.12, 0.20, -0.098, 0.098, [126, 78, 34]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x, y + (x - 0.55) * 0.24, z]) })))
    .concat(makeBox(1.48, 1.58, 0.10, 0.44, -0.098, 0.098, [28, 30, 34]));

const RCP90_FACES = window.RCP90_FACES = [{"pts":[[0.477,-0.44,0.038],[0.094,-0.437,0.039],[0.138,-0.532,0.039]],"col":[54,54,54]},{"pts":[[0.477,-0.44,0.038],[0.138,-0.532,0.039],[0.377,-0.534,0.038]],"col":[54,54,54]},{"pts":[[0.094,-0.437,-0.045],[0.477,-0.44,-0.047],[0.138,-0.532,-0.045]],"col":[54,54,54]},{"pts":[[0.138,-0.532,-0.045],[0.477,-0.44,-0.047],[0.377,-0.534,-0.046]],"col":[54,54,54]},{"pts":[[0.377,-0.534,-0.046],[0.477,-0.44,-0.047],[0.477,-0.44,0.038]],"col":[54,54,54]},{"pts":[[0.377,-0.534,-0.046],[0.477,-0.44,0.038],[0.377,-0.534,0.038]],"col":[54,54,54]},{"pts":[[0.138,-0.532,-0.045],[0.377,-0.534,-0.046],[0.377,-0.534,0.038]],"col":[54,54,54]},{"pts":[[0.138,-0.532,0.039],[0.138,-0.532,-0.045],[0.377,-0.534,0.038]],"col":[54,54,54]},{"pts":[[0.138,-0.532,0.039],[0.094,-0.437,0.039],[0.138,-0.532,-0.045]],"col":[54,54,54]},{"pts":[[0.094,-0.437,0.039],[0.094,-0.437,-0.045],[0.138,-0.532,-0.045]],"col":[54,54,54]},{"pts":[[1.146,-0.073,-0.054],[1.146,-0.018,-0.074],[1.524,-0.021,-0.075]],"col":[54,54,54]},{"pts":[[1.524,-0.076,-0.055],[1.146,-0.073,-0.054],[1.524,-0.021,-0.075]],"col":[54,54,54]},{"pts":[[1.146,-0.093,-0.004],[1.146,-0.073,-0.054],[1.524,-0.076,-0.055]],"col":[54,54,54]},{"pts":[[1.524,-0.096,-0.005],[1.146,-0.093,-0.004],[1.524,-0.076,-0.055]],"col":[54,54,54]},{"pts":[[1.146,-0.073,0.046],[1.146,-0.093,-0.004],[1.524,-0.096,-0.005]],"col":[54,54,54]},{"pts":[[1.524,-0.076,0.044],[1.146,-0.073,0.046],[1.524,-0.096,-0.005]],"col":[54,54,54]},{"pts":[[1.147,-0.018,0.066],[1.146,-0.073,0.046],[1.524,-0.076,0.044]],"col":[54,54,54]},{"pts":[[1.525,-0.022,0.064],[1.147,-0.018,0.066],[1.524,-0.076,0.044]],"col":[54,54,54]},{"pts":[[1.147,0.036,0.046],[1.147,-0.018,0.066],[1.525,-0.022,0.064]],"col":[54,54,54]},{"pts":[[1.525,0.033,0.044],[1.147,0.036,0.046],[1.525,-0.022,0.064]],"col":[54,54,54]},{"pts":[[1.147,0.056,-0.004],[1.147,0.036,0.046],[1.525,0.033,0.044]],"col":[54,54,54]},{"pts":[[1.525,0.053,-0.005],[1.147,0.056,-0.004],[1.525,0.033,0.044]],"col":[54,54,54]},{"pts":[[1.147,0.036,-0.054],[1.147,0.056,-0.004],[1.525,0.053,-0.005]],"col":[54,54,54]},{"pts":[[1.525,0.033,-0.055],[1.147,0.036,-0.054],[1.525,0.053,-0.005]],"col":[54,54,54]},{"pts":[[1.146,-0.018,-0.074],[1.147,0.036,-0.054],[1.525,0.033,-0.055]],"col":[54,54,54]},{"pts":[[1.524,-0.021,-0.075],[1.146,-0.018,-0.074],[1.525,0.033,-0.055]],"col":[54,54,54]},{"pts":[[-0.048,-0.292,0.169],[0.141,-0.289,0.168],[-0.19,-0.052,0.17]],"col":[54,54,54]},{"pts":[[-0.19,-0.052,0.17],[0.141,-0.289,0.168],[0.048,-0.054,0.169]],"col":[54,54,54]},{"pts":[[-0.048,-0.292,0.129],[0.141,-0.289,0.168],[-0.048,-0.292,0.169]],"col":[54,54,54]},{"pts":[[0.141,-0.289,0.168],[-0.048,-0.292,0.129],[0.141,-0.289,0.129]],"col":[54,54,54]},{"pts":[[-0.049,-0.292,-0.169],[0.14,-0.288,-0.13],[-0.049,-0.292,-0.129]],"col":[54,54,54]},{"pts":[[0.14,-0.288,-0.13],[-0.049,-0.292,-0.169],[0.14,-0.288,-0.17]],"col":[54,54,54]},{"pts":[[0.14,-0.288,-0.17],[-0.049,-0.292,-0.169],[-0.191,-0.052,-0.168]],"col":[54,54,54]},{"pts":[[0.14,-0.288,-0.17],[-0.191,-0.052,-0.168],[0.047,-0.054,-0.169]],"col":[54,54,54]},{"pts":[[1.146,-0.018,-0.064],[1.146,-0.068,-0.049],[1.524,-0.021,-0.075]],"col":[54,54,54]},{"pts":[[1.146,-0.068,-0.049],[1.524,-0.076,-0.055],[1.524,-0.021,-0.075]],"col":[54,54,54]},{"pts":[[1.146,-0.068,-0.049],[1.146,-0.088,-0.004],[1.524,-0.076,-0.055]],"col":[54,54,54]},{"pts":[[1.146,-0.088,-0.004],[1.524,-0.096,-0.005],[1.524,-0.076,-0.055]],"col":[54,54,54]},{"pts":[[1.146,-0.088,-0.004],[1.146,-0.068,0.041],[1.524,-0.096,-0.005]],"col":[54,54,54]},{"pts":[[1.146,-0.068,0.041],[1.524,-0.076,0.044],[1.524,-0.096,-0.005]],"col":[54,54,54]},{"pts":[[1.146,-0.068,0.041],[1.147,-0.018,0.056],[1.524,-0.076,0.044]],"col":[54,54,54]},{"pts":[[1.147,-0.018,0.056],[1.525,-0.022,0.064],[1.524,-0.076,0.044]],"col":[54,54,54]},{"pts":[[1.147,-0.018,0.056],[1.147,0.031,0.041],[1.525,-0.022,0.064]],"col":[54,54,54]},{"pts":[[1.147,0.031,0.041],[1.525,0.033,0.044],[1.525,-0.022,0.064]],"col":[54,54,54]},{"pts":[[1.147,0.031,0.041],[1.147,0.051,-0.004],[1.525,0.033,0.044]],"col":[54,54,54]},{"pts":[[1.147,0.051,-0.004],[1.525,0.053,-0.005],[1.525,0.033,0.044]],"col":[54,54,54]},{"pts":[[1.147,0.051,-0.004],[1.147,0.031,-0.049],[1.525,0.053,-0.005]],"col":[54,54,54]},{"pts":[[1.147,0.031,-0.049],[1.525,0.033,-0.055],[1.525,0.053,-0.005]],"col":[54,54,54]},{"pts":[[1.147,0.031,-0.049],[1.146,-0.018,-0.064],[1.525,0.033,-0.055]],"col":[54,54,54]},{"pts":[[1.146,-0.018,-0.064],[1.524,-0.021,-0.075],[1.525,0.033,-0.055]],"col":[54,54,54]},{"pts":[[0.045,-0.437,0.084],[0.951,-0.255,0.126],[-0.048,-0.292,0.129]],"col":[39,39,39]},{"pts":[[0.95,-0.255,-0.133],[0.044,-0.437,-0.085],[-0.049,-0.292,-0.129]],"col":[39,39,39]},{"pts":[[0.95,-0.255,-0.133],[0.949,-0.444,-0.088],[0.044,-0.437,-0.085]],"col":[39,39,39]},{"pts":[[0.95,-0.444,0.081],[0.951,-0.255,0.126],[0.045,-0.437,0.084]],"col":[39,39,39]},{"pts":[[0.045,-0.437,0.084],[0.949,-0.444,-0.088],[0.95,-0.444,0.081]],"col":[39,39,39]},{"pts":[[0.045,-0.437,0.084],[0.044,-0.437,-0.085],[0.949,-0.444,-0.088]],"col":[39,39,39]},{"pts":[[-0.048,-0.292,0.129],[0.044,-0.437,-0.085],[0.045,-0.437,0.084]],"col":[39,39,39]},{"pts":[[-0.048,-0.292,0.129],[-0.049,-0.292,-0.129],[0.044,-0.437,-0.085]],"col":[39,39,39]},{"pts":[[-0.048,-0.292,0.129],[0.951,-0.255,0.126],[-0.049,-0.292,-0.129]],"col":[39,39,39]},{"pts":[[-0.049,-0.292,-0.129],[0.951,-0.255,0.126],[0.95,-0.255,-0.133]],"col":[39,39,39]},{"pts":[[0.95,-0.255,-0.158],[0.952,-0.061,-0.157],[0.951,-0.255,0.146]],"col":[39,39,39]},{"pts":[[0.951,-0.255,0.146],[0.952,-0.061,-0.157],[0.953,-0.062,0.146]],"col":[39,39,39]},{"pts":[[-0.763,-0.241,0.157],[-0.762,-0.047,0.157],[-0.765,-0.241,-0.147]],"col":[39,39,39]},{"pts":[[-0.765,-0.241,-0.147],[-0.762,-0.047,0.157],[-0.763,-0.047,-0.146]],"col":[39,39,39]},{"pts":[[1.147,-0.063,0.125],[1.145,-0.257,0.125],[1.146,-0.063,-0.133]],"col":[39,39,39]},{"pts":[[1.145,-0.257,0.125],[1.144,-0.257,-0.133],[1.146,-0.063,-0.133]],"col":[39,39,39]},{"pts":[[1.049,-0.445,0.081],[1.144,-0.257,-0.133],[1.145,-0.257,0.125]],"col":[39,39,39]},{"pts":[[1.049,-0.445,0.081],[1.048,-0.445,-0.088],[1.144,-0.257,-0.133]],"col":[39,39,39]},{"pts":[[0.949,-0.444,-0.088],[0.95,-0.255,-0.133],[1.048,-0.445,-0.088]],"col":[39,39,39]},{"pts":[[0.95,-0.255,-0.133],[1.144,-0.257,-0.133],[1.048,-0.445,-0.088]],"col":[39,39,39]},{"pts":[[0.95,-0.255,-0.133],[1.146,-0.063,-0.133],[1.144,-0.257,-0.133]],"col":[39,39,39]},{"pts":[[1.146,-0.063,-0.133],[0.95,-0.255,-0.133],[0.952,-0.061,-0.133]],"col":[39,39,39]},{"pts":[[0.951,-0.255,0.126],[0.95,-0.444,0.081],[1.049,-0.445,0.081]],"col":[39,39,39]},{"pts":[[0.951,-0.255,0.126],[1.049,-0.445,0.081],[1.145,-0.257,0.125]],"col":[39,39,39]},{"pts":[[1.147,-0.063,0.125],[0.951,-0.255,0.126],[1.145,-0.257,0.125]],"col":[39,39,39]},{"pts":[[1.147,-0.063,0.125],[0.953,-0.062,0.126],[0.951,-0.255,0.126]],"col":[39,39,39]},{"pts":[[1.048,-0.445,-0.088],[0.95,-0.444,0.081],[0.949,-0.444,-0.088]],"col":[39,39,39]},{"pts":[[1.049,-0.445,0.081],[0.95,-0.444,0.081],[1.048,-0.445,-0.088]],"col":[39,39,39]},{"pts":[[0.765,0.129,0.082],[1.054,0.126,0.081],[1.053,0.127,-0.088]],"col":[39,39,39]},{"pts":[[0.765,0.129,-0.087],[0.765,0.129,0.082],[1.053,0.127,-0.088]],"col":[39,39,39]},{"pts":[[0.765,0.129,-0.087],[0.576,0.036,0.082],[0.765,0.129,0.082]],"col":[39,39,39]},{"pts":[[0.575,0.036,-0.087],[0.576,0.036,0.082],[0.765,0.129,-0.087]],"col":[39,39,39]},{"pts":[[0.575,0.036,-0.087],[0.049,0.04,0.084],[0.576,0.036,0.082]],"col":[39,39,39]},{"pts":[[0.049,0.04,0.084],[0.575,0.036,-0.087],[0.048,0.04,-0.085]],"col":[39,39,39]},{"pts":[[0.048,0.04,-0.085],[0.05,0.135,0.084],[0.049,0.04,0.084]],"col":[39,39,39]},{"pts":[[0.05,0.135,0.084],[0.048,0.04,-0.085],[0.049,0.135,-0.085]],"col":[39,39,39]},{"pts":[[0.049,0.135,-0.085],[-0.761,0.141,0.087],[0.05,0.135,0.084]],"col":[39,39,39]},{"pts":[[-0.761,0.142,-0.082],[-0.761,0.141,0.087],[0.049,0.135,-0.085]],"col":[39,39,39]},{"pts":[[-0.761,0.141,0.087],[-0.763,-0.047,-0.082],[-0.762,-0.047,0.087]],"col":[39,39,39]},{"pts":[[-0.763,-0.047,-0.082],[-0.761,0.141,0.087],[-0.761,0.142,-0.082]],"col":[39,39,39]},{"pts":[[1.147,-0.063,0.08],[-0.763,-0.047,-0.082],[1.146,-0.063,-0.089]],"col":[39,39,39]},{"pts":[[-0.763,-0.047,-0.082],[1.147,-0.063,0.08],[-0.762,-0.047,0.087]],"col":[39,39,39]},{"pts":[[0.953,-0.062,0.081],[1.147,-0.063,0.08],[1.054,0.126,0.081]],"col":[39,39,39]},{"pts":[[0.953,-0.062,0.081],[1.054,0.126,0.081],[0.765,0.129,0.082]],"col":[39,39,39]},{"pts":[[0.576,0.036,0.082],[0.953,-0.062,0.081],[0.765,0.129,0.082]],"col":[39,39,39]},{"pts":[[0.048,-0.054,0.084],[0.953,-0.062,0.081],[0.576,0.036,0.082]],"col":[39,39,39]},{"pts":[[0.048,-0.054,0.084],[0.576,0.036,0.082],[0.049,0.04,0.084]],"col":[39,39,39]},{"pts":[[1.146,-0.063,-0.089],[0.952,-0.061,-0.088],[1.053,0.127,-0.088]],"col":[39,39,39]},{"pts":[[1.053,0.127,-0.088],[0.952,-0.061,-0.088],[0.765,0.129,-0.087]],"col":[39,39,39]},{"pts":[[0.952,-0.061,-0.088],[0.575,0.036,-0.087],[0.765,0.129,-0.087]],"col":[39,39,39]},{"pts":[[0.952,-0.061,-0.088],[0.047,-0.054,-0.085],[0.575,0.036,-0.087]],"col":[39,39,39]},{"pts":[[0.575,0.036,-0.087],[0.047,-0.054,-0.085],[0.048,0.04,-0.085]],"col":[39,39,39]},{"pts":[[-0.51,0.398,-0.073],[-0.761,0.142,-0.082],[-0.759,0.425,-0.151]],"col":[39,39,39]},{"pts":[[-0.51,0.398,-0.073],[-0.759,0.425,-0.151],[-0.54,0.423,0.002]],"col":[39,39,39]},{"pts":[[-0.759,0.425,-0.151],[-0.758,0.425,0.152],[-0.54,0.423,0.002]],"col":[39,39,39]},{"pts":[[-0.758,0.425,0.152],[-0.51,0.398,0.076],[-0.54,0.423,0.002]],"col":[39,39,39]},{"pts":[[-0.51,0.398,0.076],[-0.758,0.425,0.152],[-0.761,0.141,0.087]],"col":[39,39,39]},{"pts":[[-0.51,0.398,0.076],[-0.761,0.141,0.087],[-0.651,0.141,0.077]],"col":[39,39,39]},{"pts":[[-0.761,0.142,-0.082],[-0.51,0.398,-0.073],[-0.652,0.141,-0.072]],"col":[39,39,39]},{"pts":[[1.053,0.127,-0.088],[1.1,0.315,-0.049],[1.146,-0.063,-0.089]],"col":[39,39,39]},{"pts":[[1.146,-0.063,-0.089],[1.1,0.315,-0.049],[1.149,0.315,-0.049]],"col":[39,39,39]},{"pts":[[1.1,0.315,0.036],[1.054,0.126,0.081],[1.147,-0.063,0.08]],"col":[39,39,39]},{"pts":[[1.1,0.315,0.036],[1.147,-0.063,0.08],[1.15,0.315,0.036]],"col":[39,39,39]},{"pts":[[1.054,0.126,0.081],[1.1,0.315,-0.049],[1.053,0.127,-0.088]],"col":[39,39,39]},{"pts":[[1.1,0.315,0.036],[1.1,0.315,-0.049],[1.054,0.126,0.081]],"col":[39,39,39]},{"pts":[[1.1,0.315,-0.049],[1.1,0.315,0.036],[1.149,0.315,-0.049]],"col":[39,39,39]},{"pts":[[1.1,0.315,0.036],[1.15,0.315,0.036],[1.149,0.315,-0.049]],"col":[39,39,39]},{"pts":[[1.149,0.315,-0.049],[1.15,0.315,0.036],[1.147,-0.063,0.08]],"col":[39,39,39]},{"pts":[[1.146,-0.063,-0.089],[1.149,0.315,-0.049],[1.147,-0.063,0.08]],"col":[39,39,39]},{"pts":[[-1.525,-0.235,-0.149],[-0.765,-0.241,-0.147],[-0.763,-0.241,0.152]],"col":[39,39,39]},{"pts":[[-1.525,-0.235,-0.149],[-0.763,-0.241,0.152],[-1.524,-0.235,0.154]],"col":[39,39,39]},{"pts":[[-1.525,-0.235,-0.149],[-1.524,-0.235,0.154],[-1.519,0.431,-0.149]],"col":[39,39,39]},{"pts":[[-1.524,-0.235,0.154],[-1.518,0.431,0.155],[-1.519,0.431,-0.149]],"col":[39,39,39]},{"pts":[[-1.518,0.431,0.155],[-0.759,0.425,-0.151],[-1.519,0.431,-0.149]],"col":[39,39,39]},{"pts":[[-0.758,0.425,0.152],[-0.759,0.425,-0.151],[-1.518,0.431,0.155]],"col":[39,39,39]},{"pts":[[-0.761,0.141,0.087],[-0.762,-0.047,0.157],[-0.762,-0.047,0.087]],"col":[39,39,39]},{"pts":[[-0.761,0.141,0.087],[-0.758,0.425,0.152],[-0.762,-0.047,0.157]],"col":[39,39,39]},{"pts":[[-0.763,-0.047,-0.146],[-0.761,0.142,-0.082],[-0.763,-0.047,-0.082]],"col":[39,39,39]},{"pts":[[-0.759,0.425,-0.151],[-0.761,0.142,-0.082],[-0.763,-0.047,-0.146]],"col":[39,39,39]},{"pts":[[-1.519,0.431,-0.149],[-0.765,-0.241,-0.151],[-1.525,-0.235,-0.149]],"col":[39,39,39]},{"pts":[[-0.765,-0.241,-0.151],[-1.519,0.431,-0.149],[-0.759,0.425,-0.151]],"col":[39,39,39]},{"pts":[[-0.763,-0.241,0.152],[-1.518,0.431,0.155],[-1.524,-0.235,0.154]],"col":[39,39,39]},{"pts":[[-1.518,0.431,0.155],[-0.763,-0.241,0.152],[-0.758,0.425,0.152]],"col":[39,39,39]},{"pts":[[-0.762,-0.047,0.087],[0.048,-0.054,0.084],[0.05,0.135,0.084]],"col":[39,39,39]},{"pts":[[-0.762,-0.047,0.087],[0.05,0.135,0.084],[-0.761,0.141,0.087]],"col":[39,39,39]},{"pts":[[0.047,-0.054,-0.085],[-0.763,-0.047,-0.082],[0.049,0.135,-0.085]],"col":[39,39,39]},{"pts":[[0.049,0.135,-0.085],[-0.763,-0.047,-0.082],[-0.761,0.142,-0.082]],"col":[39,39,39]},{"pts":[[-0.763,-0.241,0.157],[-0.765,-0.241,-0.147],[0.951,-0.255,0.146]],"col":[202,202,202]},{"pts":[[-0.765,-0.241,-0.147],[0.95,-0.255,-0.158],[0.951,-0.255,0.146]],"col":[202,202,202]},{"pts":[[0.953,-0.062,0.146],[-0.763,-0.241,0.157],[0.951,-0.255,0.146]],"col":[202,202,202]},{"pts":[[0.953,-0.062,0.146],[-0.762,-0.047,0.157],[-0.763,-0.241,0.157]],"col":[202,202,202]},{"pts":[[-0.763,-0.047,-0.146],[-0.762,-0.047,0.157],[0.953,-0.062,0.146]],"col":[202,202,202]},{"pts":[[0.952,-0.061,-0.157],[-0.763,-0.047,-0.146],[0.953,-0.062,0.146]],"col":[202,202,202]},{"pts":[[0.952,-0.061,-0.157],[0.95,-0.255,-0.158],[-0.763,-0.047,-0.146]],"col":[202,202,202]},{"pts":[[0.95,-0.255,-0.158],[-0.765,-0.241,-0.147],[-0.763,-0.047,-0.146]],"col":[202,202,202]},{"pts":[[0.288,0.133,-0.076],[0.048,0.04,-0.085],[0.194,0.134,-0.001]],"col":[120,64,0]},{"pts":[[0.048,0.04,-0.085],[0.049,0.135,-0.085],[0.194,0.134,-0.001]],"col":[120,64,0]},{"pts":[[0.575,0.036,-0.087],[0.048,0.04,-0.085],[0.288,0.133,-0.076]],"col":[120,64,0]},{"pts":[[0.575,0.036,-0.087],[0.288,0.133,-0.076],[0.382,0.132,-0.076]],"col":[120,64,0]},{"pts":[[0.575,0.036,-0.087],[0.432,0.132,-0.002],[0.576,0.036,0.082]],"col":[120,64,0]},{"pts":[[0.432,0.132,-0.002],[0.575,0.036,-0.087],[0.382,0.132,-0.076]],"col":[120,64,0]},{"pts":[[0.383,0.132,0.073],[0.576,0.036,0.082],[0.432,0.132,-0.002]],"col":[120,64,0]},{"pts":[[0.576,0.036,0.082],[0.288,0.133,0.074],[0.049,0.04,0.084]],"col":[120,64,0]},{"pts":[[0.288,0.133,0.074],[0.576,0.036,0.082],[0.383,0.132,0.073]],"col":[120,64,0]},{"pts":[[0.288,0.133,0.074],[0.194,0.134,-0.001],[0.049,0.04,0.084]],"col":[120,64,0]},{"pts":[[0.049,0.04,0.084],[0.194,0.134,-0.001],[0.05,0.135,0.084]],"col":[120,64,0]},{"pts":[[0.288,0.133,-0.076],[0.194,0.134,-0.001],[0.13,0.323,-0.0]],"col":[120,64,0]},{"pts":[[0.165,0.348,-0.075],[0.288,0.133,-0.076],[0.13,0.323,-0.0]],"col":[120,64,0]},{"pts":[[0.165,0.348,-0.075],[0.13,0.323,-0.0],[-0.137,0.405,0.001]],"col":[120,64,0]},{"pts":[[-0.137,0.435,-0.074],[0.165,0.348,-0.075],[-0.137,0.405,0.001]],"col":[120,64,0]},{"pts":[[-0.137,0.435,-0.074],[-0.137,0.405,0.001],[-0.322,0.327,0.001]],"col":[120,64,0]},{"pts":[[-0.357,0.352,-0.073],[-0.137,0.435,-0.074],[-0.322,0.327,0.001]],"col":[120,64,0]},{"pts":[[-0.357,0.352,-0.073],[-0.322,0.327,0.001],[-0.373,0.138,0.001]],"col":[120,64,0]},{"pts":[[-0.433,0.139,-0.073],[-0.357,0.352,-0.073],[-0.373,0.138,0.001]],"col":[120,64,0]},{"pts":[[0.382,0.132,-0.076],[0.288,0.133,-0.076],[0.165,0.348,-0.075]],"col":[120,64,0]},{"pts":[[0.235,0.392,-0.075],[0.382,0.132,-0.076],[0.165,0.348,-0.075]],"col":[120,64,0]},{"pts":[[0.235,0.392,-0.075],[0.165,0.348,-0.075],[-0.137,0.435,-0.074]],"col":[120,64,0]},{"pts":[[-0.137,0.504,-0.074],[0.235,0.392,-0.075],[-0.137,0.435,-0.074]],"col":[120,64,0]},{"pts":[[-0.137,0.504,-0.074],[-0.137,0.435,-0.074],[-0.357,0.352,-0.073]],"col":[120,64,0]},{"pts":[[-0.51,0.398,-0.073],[-0.137,0.504,-0.074],[-0.357,0.352,-0.073]],"col":[120,64,0]},{"pts":[[-0.51,0.398,-0.073],[-0.357,0.352,-0.073],[-0.433,0.139,-0.073]],"col":[120,64,0]},{"pts":[[-0.652,0.141,-0.072],[-0.51,0.398,-0.073],[-0.433,0.139,-0.073]],"col":[120,64,0]},{"pts":[[0.432,0.132,-0.002],[0.382,0.132,-0.076],[0.235,0.392,-0.075]],"col":[120,64,0]},{"pts":[[0.265,0.416,-0.001],[0.432,0.132,-0.002],[0.235,0.392,-0.075]],"col":[120,64,0]},{"pts":[[0.265,0.416,-0.001],[0.235,0.392,-0.075],[-0.137,0.504,-0.074]],"col":[120,64,0]},{"pts":[[-0.136,0.534,0.001],[0.265,0.416,-0.001],[-0.137,0.504,-0.074]],"col":[120,64,0]},{"pts":[[-0.136,0.534,0.001],[-0.137,0.504,-0.074],[-0.51,0.398,-0.073]],"col":[120,64,0]},{"pts":[[-0.54,0.423,0.002],[-0.136,0.534,0.001],[-0.51,0.398,-0.073]],"col":[120,64,0]},{"pts":[[-0.137,0.405,0.001],[-0.137,0.435,0.075],[-0.356,0.352,0.076]],"col":[120,64,0]},{"pts":[[-0.322,0.327,0.001],[-0.137,0.405,0.001],[-0.356,0.352,0.076]],"col":[120,64,0]},{"pts":[[0.383,0.132,0.073],[0.432,0.132,-0.002],[0.265,0.416,-0.001]],"col":[120,64,0]},{"pts":[[0.236,0.392,0.074],[0.383,0.132,0.073],[0.265,0.416,-0.001]],"col":[120,64,0]},{"pts":[[0.236,0.392,0.074],[0.265,0.416,-0.001],[-0.136,0.534,0.001]],"col":[120,64,0]},{"pts":[[-0.136,0.504,0.075],[0.236,0.392,0.074],[-0.136,0.534,0.001]],"col":[120,64,0]},{"pts":[[-0.136,0.504,0.075],[-0.136,0.534,0.001],[-0.54,0.423,0.002]],"col":[120,64,0]},{"pts":[[-0.51,0.398,0.076],[-0.136,0.504,0.075],[-0.54,0.423,0.002]],"col":[120,64,0]},{"pts":[[-0.373,0.138,0.001],[-0.322,0.327,0.001],[-0.433,0.139,0.076]],"col":[120,64,0]},{"pts":[[-0.322,0.327,0.001],[-0.356,0.352,0.076],[-0.433,0.139,0.076]],"col":[120,64,0]},{"pts":[[0.288,0.133,0.074],[0.383,0.132,0.073],[0.236,0.392,0.074]],"col":[120,64,0]},{"pts":[[0.166,0.348,0.074],[0.288,0.133,0.074],[0.236,0.392,0.074]],"col":[120,64,0]},{"pts":[[0.166,0.348,0.074],[0.236,0.392,0.074],[-0.136,0.504,0.075]],"col":[120,64,0]},{"pts":[[-0.137,0.435,0.075],[0.166,0.348,0.074],[-0.136,0.504,0.075]],"col":[120,64,0]},{"pts":[[-0.137,0.435,0.075],[-0.136,0.504,0.075],[-0.51,0.398,0.076]],"col":[120,64,0]},{"pts":[[-0.356,0.352,0.076],[-0.137,0.435,0.075],[-0.51,0.398,0.076]],"col":[120,64,0]},{"pts":[[-0.356,0.352,0.076],[-0.51,0.398,0.076],[-0.651,0.141,0.077]],"col":[120,64,0]},{"pts":[[-0.433,0.139,0.076],[-0.356,0.352,0.076],[-0.651,0.141,0.077]],"col":[120,64,0]},{"pts":[[0.194,0.134,-0.001],[0.288,0.133,0.074],[0.166,0.348,0.074]],"col":[120,64,0]},{"pts":[[0.13,0.323,-0.0],[0.194,0.134,-0.001],[0.166,0.348,0.074]],"col":[120,64,0]},{"pts":[[0.13,0.323,-0.0],[0.166,0.348,0.074],[-0.137,0.435,0.075]],"col":[120,64,0]},{"pts":[[-0.137,0.405,0.001],[0.13,0.323,-0.0],[-0.137,0.435,0.075]],"col":[120,64,0]},{"pts":[[0.578,0.319,-0.002],[0.578,0.369,0.073],[0.578,0.369,-0.076]],"col":[120,64,0]},{"pts":[[0.647,0.304,-0.002],[0.578,0.319,-0.002],[0.578,0.369,-0.076]],"col":[120,64,0]},{"pts":[[0.667,0.348,-0.077],[0.647,0.304,-0.002],[0.578,0.369,-0.076]],"col":[120,64,0]},{"pts":[[0.712,0.264,-0.002],[0.647,0.304,-0.002],[0.667,0.348,-0.077]],"col":[120,64,0]},{"pts":[[0.746,0.298,-0.077],[0.712,0.264,-0.002],[0.667,0.348,-0.077]],"col":[120,64,0]},{"pts":[[0.751,0.204,-0.003],[0.712,0.264,-0.002],[0.746,0.298,-0.077]],"col":[120,64,0]},{"pts":[[0.795,0.218,-0.077],[0.751,0.204,-0.003],[0.746,0.298,-0.077]],"col":[120,64,0]},{"pts":[[0.765,0.129,-0.003],[0.751,0.204,-0.003],[0.795,0.218,-0.077]],"col":[120,64,0]},{"pts":[[0.815,0.129,-0.077],[0.765,0.129,-0.003],[0.795,0.218,-0.077]],"col":[120,64,0]},{"pts":[[0.667,0.348,-0.077],[0.578,0.369,-0.076],[0.579,0.463,-0.076]],"col":[120,64,0]},{"pts":[[0.703,0.438,-0.077],[0.667,0.348,-0.077],[0.579,0.463,-0.076]],"col":[120,64,0]},{"pts":[[0.746,0.298,-0.077],[0.667,0.348,-0.077],[0.703,0.438,-0.077]],"col":[120,64,0]},{"pts":[[0.811,0.362,-0.077],[0.746,0.298,-0.077],[0.703,0.438,-0.077]],"col":[120,64,0]},{"pts":[[0.795,0.218,-0.077],[0.746,0.298,-0.077],[0.811,0.362,-0.077]],"col":[120,64,0]},{"pts":[[0.885,0.257,-0.078],[0.795,0.218,-0.077],[0.811,0.362,-0.077]],"col":[120,64,0]},{"pts":[[0.815,0.129,-0.077],[0.795,0.218,-0.077],[0.885,0.257,-0.078]],"col":[120,64,0]},{"pts":[[0.909,0.128,-0.078],[0.815,0.129,-0.077],[0.885,0.257,-0.078]],"col":[120,64,0]},{"pts":[[0.703,0.438,-0.077],[0.579,0.463,-0.076],[0.579,0.513,-0.002]],"col":[120,64,0]},{"pts":[[0.723,0.482,-0.002],[0.703,0.438,-0.077],[0.579,0.513,-0.002]],"col":[120,64,0]},{"pts":[[0.811,0.362,-0.077],[0.703,0.438,-0.077],[0.723,0.482,-0.002]],"col":[120,64,0]},{"pts":[[0.847,0.397,-0.003],[0.811,0.362,-0.077],[0.723,0.482,-0.002]],"col":[120,64,0]},{"pts":[[0.885,0.257,-0.078],[0.811,0.362,-0.077],[0.847,0.397,-0.003]],"col":[120,64,0]},{"pts":[[0.93,0.272,-0.003],[0.885,0.257,-0.078],[0.847,0.397,-0.003]],"col":[120,64,0]},{"pts":[[0.909,0.128,-0.078],[0.885,0.257,-0.078],[0.93,0.272,-0.003]],"col":[120,64,0]},{"pts":[[0.954,0.127,-0.003],[0.909,0.128,-0.078],[0.93,0.272,-0.003]],"col":[120,64,0]},{"pts":[[0.723,0.482,-0.002],[0.579,0.513,-0.002],[0.579,0.463,0.073]],"col":[120,64,0]},{"pts":[[0.703,0.438,0.072],[0.723,0.482,-0.002],[0.579,0.463,0.073]],"col":[120,64,0]},{"pts":[[0.847,0.397,-0.003],[0.723,0.482,-0.002],[0.703,0.438,0.072]],"col":[120,64,0]},{"pts":[[0.812,0.362,0.072],[0.847,0.397,-0.003],[0.703,0.438,0.072]],"col":[120,64,0]},{"pts":[[0.93,0.272,-0.003],[0.847,0.397,-0.003],[0.812,0.362,0.072]],"col":[120,64,0]},{"pts":[[0.886,0.257,0.071],[0.93,0.272,-0.003],[0.812,0.362,0.072]],"col":[120,64,0]},{"pts":[[0.954,0.127,-0.003],[0.93,0.272,-0.003],[0.886,0.257,0.071]],"col":[120,64,0]},{"pts":[[0.909,0.128,0.071],[0.954,0.127,-0.003],[0.886,0.257,0.071]],"col":[120,64,0]},{"pts":[[0.703,0.438,0.072],[0.579,0.463,0.073],[0.578,0.369,0.073]],"col":[120,64,0]},{"pts":[[0.668,0.348,0.072],[0.703,0.438,0.072],[0.578,0.369,0.073]],"col":[120,64,0]},{"pts":[[0.812,0.362,0.072],[0.703,0.438,0.072],[0.668,0.348,0.072]],"col":[120,64,0]},{"pts":[[0.747,0.298,0.072],[0.812,0.362,0.072],[0.668,0.348,0.072]],"col":[120,64,0]},{"pts":[[0.886,0.257,0.071],[0.812,0.362,0.072],[0.747,0.298,0.072]],"col":[120,64,0]},{"pts":[[0.796,0.218,0.072],[0.886,0.257,0.071],[0.747,0.298,0.072]],"col":[120,64,0]},{"pts":[[0.909,0.128,0.071],[0.886,0.257,0.071],[0.796,0.218,0.072]],"col":[120,64,0]},{"pts":[[0.815,0.128,0.072],[0.909,0.128,0.071],[0.796,0.218,0.072]],"col":[120,64,0]},{"pts":[[0.668,0.348,0.072],[0.578,0.369,0.073],[0.578,0.319,-0.002]],"col":[120,64,0]},{"pts":[[0.647,0.304,-0.002],[0.668,0.348,0.072],[0.578,0.319,-0.002]],"col":[120,64,0]},{"pts":[[0.747,0.298,0.072],[0.668,0.348,0.072],[0.647,0.304,-0.002]],"col":[120,64,0]},{"pts":[[0.712,0.264,-0.002],[0.747,0.298,0.072],[0.647,0.304,-0.002]],"col":[120,64,0]},{"pts":[[0.796,0.218,0.072],[0.747,0.298,0.072],[0.712,0.264,-0.002]],"col":[120,64,0]},{"pts":[[0.751,0.204,-0.003],[0.796,0.218,0.072],[0.712,0.264,-0.002]],"col":[120,64,0]},{"pts":[[0.815,0.128,0.072],[0.796,0.218,0.072],[0.751,0.204,-0.003]],"col":[120,64,0]},{"pts":[[0.765,0.129,-0.003],[0.815,0.128,0.072],[0.751,0.204,-0.003]],"col":[120,64,0]},{"pts":[[0.578,0.369,-0.076],[0.578,0.369,0.073],[0.579,0.463,0.073]],"col":[120,64,0]},{"pts":[[0.579,0.463,0.073],[0.579,0.463,-0.076],[0.578,0.369,-0.076]],"col":[120,64,0]},{"pts":[[0.579,0.463,-0.076],[0.579,0.463,0.073],[0.579,0.513,-0.002]],"col":[120,64,0]}];

const SNIPER_FACES = window.SNIPER_FACES = []
    .concat(makeCylX(-2.22, -0.36, -0.18, 0, 0.046, 8, [64, 72, 80]))
    .concat(makeCylX(-2.22, -2.06, -0.18, 0, 0.064, 8, [34, 38, 44]))
    .concat(makeCylX(-2.18, -2.14, -0.18, 0, 0.070, 8, [22, 26, 32]))
    .concat(makeCylX(-2.12, -2.08, -0.18, 0, 0.070, 8, [22, 26, 32]))
    .concat(makeBoreHoleX(-2.224, -0.18, 0, 0.036, 10, -1))
    .concat(makeBox(-0.96, -0.05, -0.14, -0.02, -0.068, 0.068, [92, 68, 46]))
    .concat(makeBox(-0.36, 0.56, -0.20, 0.14, -0.092, 0.00, [58, 66, 74]))
    .concat(makeBox(-0.36, 0.04, -0.20, 0.14, 0.00, 0.092, [58, 66, 74]))
    .concat(makeBox(0.04, 0.46, -0.095, 0.14, 0.00, 0.092, [58, 66, 74]))
    .concat(makeBox(0.04, 0.46, -0.20, -0.095, 0.00, 0.062, [100, 112, 124]).map(f => ({ ...f, isSniperRaceway: true, noStroke: true, depthBias: -0.002 })))
    .concat(makeBox(0.46, 0.58, -0.20, 0.14, 0.00, 0.092, [58, 66, 74]).map(f => ({ ...f, isSniperRearBridge: true, depthBias: -0.024 })))
    // v0.2.30 BETA Item 11: Continuous single-hull lofted Sniper Rifle stock (collar -> wrist -> Monte Carlo cheekpiece -> buttpad)
    .concat(makeBox(0.52, 0.60, -0.18, 0.14, -0.086, 0.086, [62, 70, 78]))
    .concat(makeBox(0.58, 0.82, -0.14, 0.20, -0.078, 0.078, [96, 62, 36]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x, y + (x - 0.58) * 0.14, z]) })))
    .concat(makeBox(0.80, 1.42, -0.18, 0.24, -0.084, 0.084, [106, 66, 38]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x, y + (x - 0.80) * 0.08, z]) })))
    .concat(makeBox(1.42, 1.48, -0.13, 0.29, -0.084, 0.084, [24, 26, 30]))
    .concat(makeBox(-0.30, -0.22, -0.32, -0.20, -0.055, 0.055, [48, 54, 62]))
    .concat(makeBox(0.24, 0.32, -0.32, -0.20, -0.055, 0.055, [48, 54, 62]))
    .concat(makeCylX(-0.62, -0.34, -0.34, 0, 0.072, 8, [46, 52, 58]))
    .concat(makeCylX(-0.34, 0.34, -0.34, 0, 0.044, 8, [52, 60, 68]))
    .concat(makeCylX(0.34, 0.54, -0.34, 0, 0.064, 8, [46, 52, 58]))
    .concat(makeCylX(-0.64, -0.60, -0.34, 0, 0.064, 8, [72, 232, 198]))
    .concat(makeBox(-0.04, 0.30, 0.12, 0.16, -0.068, 0.068, [6, 8, 12]))
    .concat(makeBox(-0.02, 0.28, 0.14, 0.52, -0.064, 0.064, [42, 46, 52]).map(f => ({ ...f, isSniperMagazine: true })))
    .concat(makeCylX(0.02, 0.24, 0.16, 0, 0.022, 8, [234, 179, 8]).map(f => ({ ...f, isSniperMagazine: true, isMagazineTopRound: true })))
    .concat(makeEjectionPortCutaway(0.04, 0.30, -0.185, -0.095, 0.093, { rightOnly: true, caliber: "7.62x51" }))
    .concat(makeCylX(0.06, 0.29, -0.14, 0.082, 0.024, 8, [207, 216, 224]).map(f => ({ ...f, isWeaponBolt: true, isSniperBolt: true, isDustCover: true, isRightSideDetail: true, isEjectionPort: true, detailOverlay: true, noStroke: false, isSteelEdge: true, portLayer: "bolt", depthBias: -0.028 })))
    .concat(makeBox(0.24, 0.28, -0.14, -0.02, 0.096, 0.176, [207, 214, 222]).map(f => ({ ...f, isWeaponBolt: true, isSniperBolt: true, isSniperBoltHandle: true, isDustCover: true, isRightSideDetail: true, noStroke: false, isSteelEdge: true, portLayer: "bolt", depthBias: -0.028 })))
    .concat(makeCylX(0.22, 0.30, -0.01, 0.184, 0.034, 8, [151, 162, 175]).map(f => ({ ...f, isWeaponBolt: true, isSniperBolt: true, isSniperBoltHandle: true, isDustCover: true, isRightSideDetail: true, noStroke: false, isSteelEdge: true, portLayer: "bolt", depthBias: -0.028 })));

const GRENADE_FACES = window.GRENADE_FACES = []
    .concat(makeCylX(-2.06, -0.56, -0.09, 0, 0.115, 8, [186, 196, 202]).map(f => ({ ...f, isGrenadeFront: true })))
    .concat(makeCylX(-2.08, -1.90, -0.09, 0, 0.128, 8, [120, 128, 134]).map(f => ({ ...f, isGrenadeFront: true })))
    .concat(makeCylX(-1.42, -1.30, -0.09, 0, 0.126, 8, [96, 104, 110]).map(f => ({ ...f, isGrenadeFront: true })))
    .concat(makeCylX(-0.92, -0.80, -0.09, 0, 0.126, 8, [96, 104, 110]).map(f => ({ ...f, isGrenadeFront: true })))
    .concat(makeCylX(-2.08, -2.02, -0.09, 0, 0.132, 10, [138, 148, 158]).map(f => ({ ...f, isGrenadeFront: true })))
    .concat(makeBoreHoleX(-2.082, -0.09, 0, 0.092, 10, -1).map(f => ({ ...f, isGrenadeFront: true })))
    .concat(makeBox(-1.26, -0.58, 0.04, 0.26, -0.105, 0.105, [112, 120, 128]).map(f => ({ ...f, isGrenadeFront: true })))
    .concat(makeBox(-0.62, 0.38, -0.395, -0.335, -0.075, 0.075, [52, 58, 64]).map(f => ({ ...f, isGrenadeFront: true })))
    .concat(makeCylX(-0.56, 0.34, -0.02, 0, 0.295, 10, [156, 166, 174]).map(f => ({ ...f, isGrenadeFront: true, isGrenadeDrum: true })))
    .concat(makeCylX(-0.58, -0.48, -0.02, 0, 0.312, 10, [88, 96, 104]).map(f => ({ ...f, isGrenadeFront: true, isGrenadeDrum: true })))
    .concat(makeCylX(0.26, 0.36, -0.02, 0, 0.312, 10, [88, 96, 104]).map(f => ({ ...f, isGrenadeFront: true, isGrenadeDrum: true })))
    .concat(makeDiscX(-0.56, -0.02, 0, 0.295, 10, -1, [118, 128, 136]).map(f => ({ ...f, isGrenadeFront: true, isGrenadeDrum: true })))
    .concat(_makeDrumRecesses(-0.563, -0.02, 0, 0.175, 0.065, -1).map(f => ({ ...f, isGrenadeFront: true, isGrenadeDrum: true, detailOverlay: true, isCylinderFrontCap: true, isCylinderRecess: true })))
    .concat(makeDiscX(0.34, -0.02, 0, 0.295, 10, 1, [118, 128, 136]).map(f => ({ ...f, isGrenadeFront: true, isGrenadeDrum: true })))
    .concat(_makeDrumRecesses(0.346, -0.02, 0, 0.175, 0.065, 1).map(f => ({ ...f, isGrenadeFront: true, isGrenadeDrum: true, detailOverlay: true, isCylinderRearCap: true, isCylinderRecess: true })))
    .concat((function () {
      const out = [];
      const S = GRENADE_SHELL_SPEC;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const cy = -0.02 + Math.cos(a) * 0.175, cz = Math.sin(a) * 0.175;
        const rTag = { isGrenadeFront: true, isGrenadeDrum: true, isDrumChamberRound: true, chamberIdx: i, detailOverlay: false, isCylinderRearCap: true };
        const fTag = { isGrenadeFront: true, isGrenadeDrum: true, isDrumChamberRound: true, chamberIdx: i, detailOverlay: false, isCylinderFrontCap: true };
        out.push(...makeDiscX(0.351, cy, cz, S.rimR, 8, 1, S.rimCol).map(f => ({ ...f, ...rTag })));
        out.push(...makeDiscX(0.355, cy, cz, S.primerR, 6, 1, S.primerCol).map(f => ({ ...f, ...rTag, isCylinderPrimer: true, isCylinderLivePrimer: true })));
        out.push(...makeDiscX(0.355, cy, cz, S.primerR, 6, 1, [34, 38, 44]).map(f => ({ ...f, ...rTag, isCylinderPrimer: true, isCylinderSpentPrimer: true })));
        out.push(...makeDiscX(-0.560, cy, cz, S.noseR, 8, -1, S.noseCol).map(f => ({ ...f, ...fTag, isCylinderFrontRecessed: true })));
        out.push(...makeDiscX(-0.5605, cy, cz, S.primerR, 6, -1, S.tipCol).map(f => ({ ...f, ...fTag, isCylinderPrimer: true, isCylinderFrontRecessed: true })));
      }
      return out;
    })())
    .concat((function () {
      const out = [];
      const cy = -0.02, r = 0.310, hw = (8 * Math.PI) / 180;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const y0 = cy + Math.cos(a - hw) * r, z0 = Math.sin(a - hw) * r;
        const y1 = cy + Math.cos(a + hw) * r, z1 = Math.sin(a + hw) * r;
        out.push({ pts: [[-0.46, y0, z0], [0.24, y0, z0], [0.24, y1, z1], [-0.46, y1, z1]], base: [42, 48, 56], col: [42, 48, 56], isGrenadeFront: true, isGrenadeDrum: true, isCylinderFlute: true, depthBias: -0.036 });
      }
      return out;
    })())
    // Stationary lower hinge knuckle (NOT tagged isGrenadeFront)
    .concat(makeBox(0.36, 0.44, 0.11, 0.19, -0.085, 0.085, [62, 68, 76]))
    // Angled pistol grip & rear stock
    .concat(makeBox(0.38, 0.68, 0.08, 0.56, -0.085, 0.085, [92, 100, 108]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x + (y - 0.08)*0.28, y, z]) })))
    .concat(makeBox(0.34, 1.48, -0.12, 0.22, -0.105, 0.105, [78, 86, 94]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x, y + (x - 0.34)*0.12, z]) })));

const ROCKET_FACES = window.ROCKET_FACES = []
    .concat(makeCylX(-2.05, 1.62, -0.06, 0, 0.185, 10, [88, 96, 106]))
    .concat(makeCylX(-2.22, -1.96, -0.06, 0, 0.215, 10, [54, 60, 68]))
    .concat(makeCylX(-2.24, -2.16, -0.06, 0, 0.228, 10, [74, 82, 92]))
    .concat(makeBoreHoleX(-2.242, -0.06, 0, 0.172, 10, -1))
    .concat(makeBox(1.46, 1.66, -0.275, -0.225, -0.055, 0.055, [74, 82, 92]))
    .concat(makeBox(1.56, 1.72, -0.275, -0.215, -0.045, 0.045, [104, 114, 126]).map(f => ({ ...f, isRocketBreech: true })))
    .concat(makeCylX(1.60, 1.68, -0.06, 0, 0.215, 12, [74, 82, 92]).map(f => ({ ...f, isRocketBreech: true })))
    .concat(makeCylX(1.62, 2.08, -0.06, 0, 0.265, 10, [54, 60, 68]).map(f => ({ ...f, isRocketBreech: true })))
    .concat(makeCylX(2.04, 2.10, -0.06, 0, 0.280, 10, [74, 82, 92]).map(f => ({ ...f, isRocketBreech: true })))
    .concat(makeBoreHoleX(2.102, -0.06, 0, 0.175, 10, 1, [8, 10, 12], [96, 106, 118]).map(f => ({ ...f, isRocketBreech: true })))
    .concat(makeBoreHoleX(1.622, -0.06, 0, 0.165, 10, 1, [8, 10, 12], [74, 82, 92]))
    .concat(makeBox(-0.48, 0.16, -0.34, -0.16, 0.12, 0.26, [48, 54, 62]))
    .concat(makeCylX(-0.54, -0.46, -0.25, 0.19, 0.065, 8, [72, 224, 188]))
    .concat(makeBox(-0.92, -0.68, 0.12, 0.62, -0.085, 0.085, [48, 54, 62]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x + (y - 0.12) * 0.18, y, z]) })))
    .concat(makeBox(-0.08, 0.18, 0.12, 0.64, -0.085, 0.085, [48, 54, 62]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x + (y - 0.12) * 0.22, y, z]) })));

const LASER_FACES = window.LASER_FACES = []
    .concat(makeBox(-1.82, -1.34, -0.22, 0.12, -0.18, 0.18, [202, 212, 218]))  // bulbous front emitter tip
    .concat(makeBox(-1.34, 0.72, -0.20, 0.10, -0.13, 0.13, [154, 164, 170]))   // slotted silver/grey housing
    .concat(makeBox(-0.78, 0.88, -0.38, -0.22, -0.08, 0.08, [120, 130, 136]))  // top rear scope
    .concat(makeBoreHoleX(-1.822, -0.05, 0, 0.092, 10, -1, [8, 28, 38], [56, 189, 248]))
    .concat(makeBox(0.24, 0.62, 0.10, 0.74, -0.11, 0.11, [94, 102, 108]).map(f => ({ ...f, pts: f.pts.map(([x,y,z]) => [x + (y - 0.10)*0.24, y, z]) })));

const GUN_SPECS = window.GUN_SPECS = [
    { nameHtml: "PP7<br>(SILENCED)", short: "PP7", title: "PP7 (SILENCED)", magMax: 7, resMax: 47, mag: 7, res: 47, ejectX: 0.05, ejectY: -0.170, ejectZ: 0.112, faces: PP7_FACES, tipX: -2.142, tipY: -0.11, ammoType: "pistol", isAuto: false, sfx: "pp7", scale: 54 },
    { nameHtml: "KF7<br>SOVIET", short: "KF7", title: "KF7 SOVIET", magMax: 30, resMax: 182, mag: 30, res: 182, ejectX: 0.29, ejectY: -0.570, ejectZ: 0.095, faces: KF7_FACES, tipX: -1.726, tipY: -0.44, ammoType: "rifle", isAuto: true, sfx: "ak", scale: 51 },
    { nameHtml: "DD44<br>DOSTOVEI", short: "DD44", title: "DD44 DOSTOVEI", magMax: 8, resMax: 92, mag: 8, res: 92, ejectX: 0.15, ejectY: -0.224, ejectZ: 0.120, faces: DD44_FACES, tipX: -1.302, tipY: -0.18, ammoType: "pistol", isAuto: false, sfx: "dd44", scale: 58 },
    { nameHtml: "COUGAR<br>MAGNUM", short: "MAGNUM", title: "COUGAR MAGNUM", magMax: 6, resMax: 48, mag: 6, res: 48, loadedChambers: [true, true, true, true, true, true], ejectX: 0.02, ejectY: 0.06, ejectZ: 0.34, faces: COUGAR_FACES, tipX: -1.902, tipY: -0.15, ammoType: "magnum", isAuto: false, sfx: "cougar", scale: 52 },
    { nameHtml: "KLOBB", short: "KLOBB", title: "KLOBB", magMax: 20, resMax: 100, mag: 20, res: 100, ejectX: 0.12, ejectY: -0.365, ejectZ: 0.266, faces: KLOBB_FACES, tipX: -1.277, tipY: -0.344, ammoType: "pistol", isAuto: true, sfx: "klobb", scale: 56 },
    { nameHtml: "PHANTOM", short: "PHNTM", title: "PHANTOM", magMax: 50, resMax: 100, mag: 50, res: 100, ejectX: 0.07, ejectY: -0.160, ejectZ: 0.122, faces: PHANTOM_FACES, tipX: -1.122, tipY: -0.15, ammoType: "pistol", isAuto: true, sfx: "ak", scale: 52 },
    { nameHtml: "RC-P90", short: "P90", title: "RC-P90", magMax: 80, resMax: 160, mag: 80, res: 160, ejectX: 0.19, ejectY: 0.145, ejectZ: 0.0, faces: RCP90_FACES, tipX: 1.527, tipY: -0.02, ammoType: "pistol", isAuto: true, sfx: "ak", scale: 50 },
    { nameHtml: "SHOTGUN", short: "SHTGN", title: "SHOTGUN", magMax: 5, resMax: 30, mag: 5, res: 30, ejectX: 0.38, ejectY: -0.10, ejectZ: 0.14, faces: SHOTGUN_FACES, tipX: -2.082, tipY: -0.14, ammoType: "shotgun", isAuto: false, sfx: "shotgun", scale: 48 },
    { nameHtml: "SNIPER<br>RIFLE", short: "SNIPR", title: "SNIPER RIFLE", magMax: 8, resMax: 40, mag: 8, res: 40, ejectX: 0.17, ejectY: -0.140, ejectZ: 0.098, faces: SNIPER_FACES, tipX: -2.224, tipY: -0.18, ammoType: "rifle", isAuto: false, sfx: "sniper", scale: 44 },
    { nameHtml: "GRENADE<br>LAUNCHER", short: "GRND", title: "GRENADE LAUNCHER", magMax: 6, resMax: 18, mag: 6, res: 18, loadedChambers: [true, true, true, true, true, true], ejectX: 0.45, ejectY: -0.08, ejectZ: 0.14, faces: GRENADE_FACES, tipX: -2.062, tipY: -0.09, ammoType: "grenade", isAuto: false, sfx: "grenade", scale: 48 },
    { nameHtml: "ROCKET<br>LAUNCHER", short: "RCKT", title: "ROCKET LAUNCHER", magMax: 1, resMax: 8, mag: 1, res: 8, faces: ROCKET_FACES, tipX: -2.222, tipY: -0.06, ammoType: "rocket", isAuto: false, sfx: "rocket", scale: 42 },
    { nameHtml: "MILITARY<br>LASER", short: "LASER", title: "MILITARY LASER", magMax: 999, resMax: 999, mag: 999, res: 999, faces: LASER_FACES, tipX: -1.822, tipY: -0.05, ammoType: "laser", isAuto: true, infinite: true, sfx: "laser", scale: 50 }
  ];

// v0.2.30 BETA: Geometry sanitizer (removes internal coplanar opposite-normal caps <= 0.002, subdivides large quads > 0.16)
function sanitizeWeaponMesh(faces) {
  if (!Array.isArray(faces)) return faces;
  const MAX_EDGE = 0.16;
  const MAX_DEPTH = 6;
  const out = [];
  const mid = (a, b) => [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  function emitSubdiv(f, depth) {
    if (!f || !Array.isArray(f.pts) || f.pts.length < 3) return;
    if (f.pts.length === 4 && depth < MAX_DEPTH) {
      const p = f.pts;
      const e01 = dist(p[0], p[1]), e12 = dist(p[1], p[2]);
      const e23 = dist(p[2], p[3]), e30 = dist(p[3], p[0]);
      const maxU = Math.max(e01, e23), maxV = Math.max(e12, e30);
      if (Math.max(maxU, maxV) > MAX_EDGE) {
        if (maxU >= maxV) {
          const m01 = mid(p[0], p[1]), m23 = mid(p[2], p[3]);
          emitSubdiv({ ...f, isSubdivided: true, pts: [p[0], m01, m23, p[3]] }, depth + 1);
          emitSubdiv({ ...f, isSubdivided: true, pts: [m01, p[1], p[2], m23] }, depth + 1);
        } else {
          const m12 = mid(p[1], p[2]), m30 = mid(p[3], p[0]);
          emitSubdiv({ ...f, isSubdivided: true, pts: [p[0], p[1], m12, m30] }, depth + 1);
          emitSubdiv({ ...f, isSubdivided: true, pts: [m30, m12, p[2], p[3]] }, depth + 1);
        }
        return;
      }
    }
    out.push(f);
  }
  for (let i = 0; i < faces.length; i++) emitSubdiv(faces[i], 0);
  return out;
}
window.sanitizeWeaponMesh = sanitizeWeaponMesh;
if (Array.isArray(window.GUN_SPECS)) {
  window.GUN_SPECS.forEach(function (g) {
    if (g && Array.isArray(g.faces)) g.faces = sanitizeWeaponMesh(g.faces);
  });
}




/* === v0.2.30 BETA: Extracted 3D Engine Modules (moved from app.js) === */

const AMMO_SVGS = window.AMMO_SVGS = {
    pistol: '<svg viewBox="0 0 12 22" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="pTipG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#8b1e1e"/><stop offset="40%" stop-color="#ff6b6b"/><stop offset="100%" stop-color="#6e1414"/></linearGradient><linearGradient id="pCaseG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#8a6016"/><stop offset="38%" stop-color="#fae090"/><stop offset="100%" stop-color="#6e4b10"/></linearGradient></defs><path d="M6 1.5 C3.4 1.5 2.4 4.2 2.4 8.2 L9.6 8.2 C9.6 4.2 8.6 1.5 6 1.5 Z" fill="url(#pTipG)"/><rect x="2.1" y="8.2" width="7.8" height="10.4" rx="0.4" fill="url(#pCaseG)"/><rect x="2.6" y="18.6" width="6.8" height="1.1" fill="#5e400c"/><rect x="1.8" y="19.7" width="8.4" height="1.4" rx="0.3" fill="url(#pCaseG)"/></svg>',
    magnum: '<svg viewBox="0 0 12 28" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="mTipG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#6b7280"/><stop offset="35%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#4b5563"/></linearGradient><linearGradient id="mCaseG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#8c5e17"/><stop offset="35%" stop-color="#fde49c"/><stop offset="100%" stop-color="#704a10"/></linearGradient></defs><path d="M6 1.2 C3.4 1.6 2.6 5.2 2.6 9.8 L9.4 9.8 C9.4 5.2 8.6 1.6 6 1.2 Z" fill="url(#mTipG)"/><rect x="2.3" y="9.8" width="7.4" height="14.8" fill="url(#mCaseG)"/><rect x="1.5" y="24.6" width="9" height="2.2" rx="0.4" fill="url(#mCaseG)"/></svg>',
    rifle: '<svg viewBox="0 0 12 34" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rTipG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#6b7280"/><stop offset="32%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#4b5563"/></linearGradient><linearGradient id="rCaseG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#8c5e17"/><stop offset="30%" stop-color="#fde49c"/><stop offset="100%" stop-color="#704a10"/></linearGradient></defs><path d="M6 0.6 C4.7 3.2 3.7 7.1 3.55 11.4 L8.45 11.4 C8.3 7.1 7.3 3.2 6 0.6 Z" fill="url(#rTipG)"/><path d="M3.45 12.2 L8.55 12.2 L8.65 14.9 L10.05 17.6 L10.35 30.8 L1.65 30.8 L1.95 17.6 L3.35 14.9 Z" fill="url(#rCaseG)"/><rect x="1.55" y="31.95" width="8.9" height="1.45" rx="0.3" fill="url(#rCaseG)"/></svg>',
    shotgun: '<svg viewBox="0 0 14 28" xmlns="http://www.w3.org/2000/svg"><rect x="2.5" y="2" width="9" height="17" rx="0.8" fill="#dc2626" stroke="#7f1d1d" stroke-width="0.6"/><rect x="4.5" y="2" width="2.2" height="17" fill="rgba(255,255,255,0.22)"/><rect x="2.2" y="19" width="9.6" height="6.2" fill="#eab308"/><rect x="1.5" y="25.2" width="11" height="1.8" rx="0.4" fill="#ca8a04"/></svg>',
    grenade: '<svg viewBox="0 0 16 28" xmlns="http://www.w3.org/2000/svg"><path d="M8 1.5 C3.5 1.5 2 5.5 2 10 L14 10 C14 5.5 12.5 1.5 8 1.5 Z" fill="#9ca3af"/><rect x="2" y="10" width="12" height="3" fill="#4b5563"/><rect x="1.6" y="13" width="12.8" height="11.5" fill="#d4a017"/><rect x="1.2" y="24.5" width="13.6" height="2" rx="0.4" fill="#a16207"/></svg>',
    rocket: '<svg viewBox="0 0 16 32" xmlns="http://www.w3.org/2000/svg"><polygon points="8,1 13,12 3,12" fill="#cbd5e1"/><rect x="5" y="12" width="6" height="14" fill="#6b7280"/><polygon points="2,26 5,20 5,26" fill="#4b5563"/><polygon points="14,26 11,20 11,26" fill="#4b5563"/><rect x="4.5" y="26" width="7" height="4" fill="#f97316"/></svg>',
    laser: '<svg viewBox="0 0 14 28" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="8" height="22" rx="2" fill="#0f172a" stroke="#38bdf8" stroke-width="1.4"/><polygon points="7.8,7 4.2,15 7.2,15 6.2,21 9.8,13 6.8,13" fill="#38bdf8"/></svg>'
  };

window._jchLastMuzzleTipFn = function (gSpec) {
    const W = 352, H = 300;
    const _ejScMult = (typeof window.getGunScaleMult === "function" && gSpec) ? window.getGunScaleMult(gSpec.title) : 1.0;
    const scale = ((gSpec && gSpec.scale) ? gSpec.scale : 48) * _ejScMult;
    const yaw = (typeof window._jchPp7Yaw === "number") ? window._jchPp7Yaw : 0;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const tiltX = 0.10, cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);
    const fov = 5.2;
    const rec = (typeof pp7Recoil === "number") ? pp7Recoil : 0;
    const gt = gSpec && gSpec.title ? String(gSpec.title).toUpperCase() : "";
    const isSlide = gt.indexOf("PP7") !== -1 || gt.indexOf("DD44") !== -1;
    const recoilShift = isSlide ? (rec * 0.10) : (rec * 0.32);
    function pr(px, py, pz) {
      const rx = (px + recoilShift) * cosY - pz * sinY;
      const rz0 = (px + recoilShift) * sinY + pz * cosY;
      const ry = (py - rec * 0.08) * cosX - rz0 * sinX;
      const rz = (py - rec * 0.08) * sinX + rz0 * cosX;
      const p = fov / Math.max(0.8, fov + rz + 2.5);
      return { x: W / 2 + rx * scale * p, y: H / 2 - 6 + ry * scale * p, z: rz, p: p };
    }
    const tx = gSpec ? gSpec.tipX : -1.6;
    const ty = gSpec ? gSpec.tipY : -0.10;
    const tip = pr(tx, ty, 0);
    const tipAhead = pr(tx + (tx > 0 ? 0.5 : -0.5), ty, 0);
    const dx = tipAhead.x - tip.x, dy = tipAhead.y - tip.y;
    const len = Math.max(0.001, Math.hypot(dx, dy));
    return { tip, tipAhead, ux: dx / len, uy: dy / len };
  };

/* 3D Cylindrical Casings, Projectiles & Smoke Engine */
(function () {
  "use strict";
  const _casings = [];
  const MAX_CASINGS = 10;
  // v0.2.30 BETA: Clear all active smoke puffs, casings, projectiles & tracers on weapon switch
  window.clearWeaponVfx = function () { _casings.length = 0; };

  const _SHELL_DIMS = {
    pistol:  { casingLen: 0.19, diam: 0.084, baseScale: 52 },
    magnum:  { casingLen: MAGNUM_ROUND_SPEC.casingLen, diam: MAGNUM_ROUND_SPEC.r * 2, baseScale: 52 },
    rifle:   { casingLen: 0.26, diam: 0.088, baseScale: 52 },
    shotgun: { casingLen: 0.26, diam: 0.108, baseScale: 52 },
    grenade: { casingLen: GRENADE_SHELL_SPEC.casingLen, diam: GRENADE_SHELL_SPEC.r * 2, baseScale: 48 }
  };

  function _pushItem(c) {
    if (!c || !Number.isFinite(c.x) || !Number.isFinite(c.y) || !Number.isFinite(c.vx) || !Number.isFinite(c.vy)) return;
    const isShell = c.kind === "shell";
    const cap = isShell ? 24 : 12;
    let countSame = 0;
    for (let i = 0; i < _casings.length; i++) {
      if ((_casings[i].kind === "shell") === isShell) countSame++;
    }
    while (countSame >= cap) {
      const idx = _casings.findIndex(x => (x.kind === "shell") === isShell);
      if (idx === -1) break;
      _casings.splice(idx, 1);
      countSame--;
    }
    _casings.push(c);
  }

  window.ejectGunCasing = function (gunTitleOrIdx, opts) {
    const forceReload = !!(opts && opts.forceReloadCasing);
    let _idx = (typeof window._jchActiveGunIdx === "number") ? window._jchActiveGunIdx : 0;
    let gSpec = (window.GUN_SPECS && window.GUN_SPECS[_idx]) ? window.GUN_SPECS[_idx] : null;
    if (typeof gunTitleOrIdx === "number" && window.GUN_SPECS && window.GUN_SPECS[gunTitleOrIdx]) {
      _idx = gunTitleOrIdx;
      gSpec = window.GUN_SPECS[_idx];
    } else if (typeof gunTitleOrIdx === "string" && window.GUN_SPECS) {
      const needle = gunTitleOrIdx.replace(/<[^>]+>/g, " ").trim().toUpperCase();
      const found = window.GUN_SPECS.findIndex(function (x) {
        return String(x.title || "").replace(/<[^>]+>/g, " ").trim().toUpperCase() === needle;
      });
      if (found >= 0) { _idx = found; gSpec = window.GUN_SPECS[found]; }
    }
    const gTitle = String((gSpec && gSpec.title) || gunTitleOrIdx || "").replace(/<[^>]+>/g, " ").trim().toUpperCase();
    const isCougar = gTitle.indexOf("COUGAR") !== -1 || gTitle.indexOf("MAGNUM") !== -1;
    const isGrenade = gTitle.indexOf("GRENADE") !== -1;
    const isRocket = gTitle.indexOf("ROCKET") !== -1;
    const isLaser = gTitle.indexOf("LASER") !== -1 || (gSpec && gSpec.ammoType === "laser");

    if (isLaser) return 0;
    if (forceReload && !isCougar && !isGrenade) return 0;
    if (isCougar && !forceReload) return 0;
    if (isRocket && forceReload) return 0;

    const _gunScaleMult = (typeof window.getGunScaleMult === "function" && gSpec) ? window.getGunScaleMult(gSpec.title) : 1.0;
    const scale = ((gSpec && gSpec.scale) ? gSpec.scale : 52) * _gunScaleMult;
    const W = 352, H = 300;
    const yaw = (typeof window._jchPp7Yaw === "number") ? window._jchPp7Yaw : 0;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const tiltX = 0.10, cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);
    const fov = 5.8;

    function proj3d(px, py, pz) {
      const rx = px * cosY - pz * sinY;
      const rz0 = px * sinY + pz * cosY;
      const ry = py * cosX - rz0 * sinX;
      const rz = py * sinX + rz0 * cosX;
      const p = fov / Math.max(2.6, fov + rz + 3.4);
      return { x: (W / 2) + rx * scale * p, y: (H / 2 - 6) + ry * scale * p, z: rz, p: p };
    }

    const _mTipX = (gSpec && typeof gSpec.tipX === "number") ? gSpec.tipX : -2.22;
    const _mTipY = (gSpec && typeof gSpec.tipY === "number") ? gSpec.tipY : -0.06;
    const pFront = proj3d(_mTipX, _mTipY, 0);
    const pRear  = proj3d(_mTipX + 4.30, _mTipY, 0);
    const dx = pFront.x - pRear.x;
    const dy = pFront.y - pRear.y;
    const dz = pFront.z - pRear.z;
    const len = Math.hypot(dx, dy);
    const ux = len >= 0.001 ? dx / len : -1;
    const uy = len >= 0.001 ? dy / len : 0;
    const gunAngle = Math.atan2(dy, dx);
    const pitch3d = Math.atan2(dz, Math.max(0.001, len));

    if (isRocket) {
      // Front-only Rocket Launcher projectile (0 rear backblast puffs) w/ z3d
      _pushItem({
        kind: "projectile", projType: "rocket",
        x: pFront.x, y: pFront.y, z3d: pFront.z,
        vx: ux * 4.4, vy: uy * 4.4, g: 0,
        projScale: Math.max(0.4, (scale / 52) * pFront.p),
        rot: gunAngle, pitch3d: pitch3d, vr: 0,
        life: 1, decay: 0.036, emitTick: 0
      });
      return 1;
    }

    if (isGrenade && !forceReload) {
      // v0.2.30 BETA Item 3: Barrel-aligned 40mm grenade trajectory w/ z3d & extended arc
      const _grTipX = (gSpec && typeof gSpec.tipX === "number") ? gSpec.tipX : -2.062;
      const _grTipY = (gSpec && typeof gSpec.tipY === "number") ? gSpec.tipY : -0.09;
      const pGF = proj3d(_grTipX, _grTipY, 0);
      const pGR = proj3d(_grTipX + 2.412, _grTipY, 0);
      const gdx = pGF.x - pGR.x, gdy = pGF.y - pGR.y;
      const gLen = Math.hypot(gdx, gdy);
      const gux = gLen >= 0.001 ? gdx / gLen : -1;
      const guy = gLen >= 0.001 ? gdy / gLen : 0;
      const guz = (pGF.z - pGR.z) / Math.max(0.1, Math.hypot(gdx, gdy, pGF.z - pGR.z));
      const gx0 = Math.max(64, Math.min(W - 64, pGF.x));
      const gy0 = Math.max(68, Math.min(H * 0.55, pGF.y));
      const vx = gux * 1.45;
      const vy = guy * 0.55 - 1.85;
      _pushItem({
        kind: "projectile", projType: "grenade",
        x: gx0, y: gy0, z3d: pGF.z,
        vx: vx, vy: vy, vz: guz * 0.05, g: 0.155, bounceCount: 0,
        projScale: Math.max(0.4, (scale / 48) * pGF.p),
        rot: Math.atan2(vy, vx), pitch3d: pitch3d, vr: 0,
        life: 1, decay: 0.014, emitTick: 0
      });
      return 1;
    }

    if (isGrenade && forceReload) {
      // v0.2.30 BETA: Chamber-aligned 40mm shell ejection from each swung-out drum bore along rear +X axis
      const dim = _SHELL_DIMS.grenade;
      const gCnt = Math.max(1, Math.min(6, (opts && opts.count) || 1));
      const baseGrA = window._jchGrenadeDrumAngle || 0;
      const tiltRad = -0.78;
      const tCos = Math.cos(tiltRad), tSin = Math.sin(tiltRad);
      const rear0 = proj3d(0.351, -0.02, 0);
      const rear1 = proj3d(0.851, -0.02, 0);
      const rx = rear1.x - rear0.x, ry = rear1.y - rear0.y;
      const rL = Math.max(0.001, Math.hypot(rx, ry));
      const bUx = rx / rL, bUy = ry / rL;
      const _grSlots = (Array.isArray(opts && opts.firedSlots) && opts.firedSlots.length) ? opts.firedSlots : Array.from({ length: gCnt }, (_, idx) => idx);
      for (let i = 0; i < _grSlots.length; i++) {
        const slotIdx = _grSlots[i];
        const a = baseGrA + ((slotIdx / 6) * Math.PI * 2);
        const dy = Math.cos(a) * 0.175, dz = Math.sin(a) * 0.175;
        const hx = 0.351 - 0.38, hy = (-0.02 + dy) - 0.15;
        const wx = 0.38 + hx * tCos - hy * tSin;
        const wy = 0.15 + hx * tSin + hy * tCos;
        const bore = proj3d(wx, wy, dz);
        const grW = dim.casingLen * scale * bore.p;
        const grH = dim.diam * scale * bore.p;
        _pushItem({
          kind: "shell", ammoType: "grenade",
          x: Math.max(36, Math.min(316, bore.x)),
          y: Math.max(40, Math.min(260, bore.y)), z3d: bore.z,
          vx: bUx * (1.35 + i * 0.06),
          vy: bUy * 1.15 - 0.35,
          g: 0.09,
          w: grW, h: grH,
          rot: Math.atan2(bUy, bUx), vrot: (Math.random() - 0.5) * 0.18,
          pitch3d: pitch3d, vpitch: (Math.random() - 0.5) * 0.14,
          life: 1, decay: 0.0085, _clinked: false
        });
      }
      return gCnt;
    }

    // v0.2.30 BETA Section 7: True 3D right-side outward normal + exact open ejection ports
    const r0 = proj3d(0, 0, 0);
    const r1 = proj3d(0, 0, 1);
    const rdx = r1.x - r0.x, rdy = r1.y - r0.y, rdz = r1.z - r0.z;
    const rLen = Math.max(0.001, Math.hypot(rdx, rdy, rdz));
    const rUx = rdx / rLen, rUy = rdy / rLen, rUz = rdz / rLen;

    const _ejNow = Date.now();
    const _ejSlEl = window._jchSlideRecoilStart ? (_ejNow - window._jchSlideRecoilStart) : 9999;
    let _slideOffX = (gSpec && gSpec.mag === 0) ? 0.46 : 0;
    if (_ejSlEl >= 0 && _ejSlEl < 170) {
      _slideOffX = Math.max(_slideOffX, _ejSlEl < 35 ? (_ejSlEl / 35) * 0.46 : (1 - (_ejSlEl - 35) / 135) * 0.46);
    }
    let portPos = gSpec && typeof gSpec.ejectX === "number" ? [gSpec.ejectX + _slideOffX, gSpec.ejectY, gSpec.ejectZ] : [-0.02 + _slideOffX, -0.302, 0.045];
    let shellType = "pistol";
    let isBottomChute = false;
    if (isCougar && forceReload) {
      // v0.2.30 BETA: Chamber-aligned .357 brass ejection from each swung-out cylinder bore along rear +X axis
      const dim = _SHELL_DIMS.magnum;
      const count = Math.max(1, Math.min(6, (opts && opts.count) || 1));
      const baseMgA = window._jchMagnumCylAngle || 0;
      const rear0 = proj3d(0.292, -0.04, 0.34);
      const rear1 = proj3d(0.792, -0.04, 0.34);
      const rx = rear1.x - rear0.x, ry = rear1.y - rear0.y;
      const rL = Math.max(0.001, Math.hypot(rx, ry));
      const bUx = rx / rL, bUy = ry / rL;
      const _mgSlots = (Array.isArray(opts && opts.firedSlots) && opts.firedSlots.length) ? opts.firedSlots : Array.from({ length: count }, (_, idx) => idx);
      for (let i = 0; i < _mgSlots.length; i++) {
        const slotIdx = _mgSlots[i];
        const a = baseMgA + ((slotIdx / 6) * Math.PI * 2);
        const cy = -0.04 + Math.cos(a) * 0.105 + 0.12;
        const cz = Math.sin(a) * 0.105 + 0.34;
        const bore = proj3d(0.292, cy, cz);
        const mgW = dim.casingLen * scale * bore.p;
        const mgH = dim.diam * scale * bore.p;
        _pushItem({
          kind: "shell", ammoType: "magnum",
          x: Math.max(36, Math.min(316, bore.x)),
          y: Math.max(40, Math.min(260, bore.y)), z3d: bore.z,
          vx: bUx * (1.28 + i * 0.05),
          vy: bUy * 1.10 - 0.30,
          g: 0.155,
          w: mgW, h: mgH,
          rot: Math.atan2(bUy, bUx), vrot: (Math.random() - 0.5) * 0.22,
          pitch3d: pitch3d, vpitch: (Math.random() - 0.5) * 0.16,
          life: 1, decay: 0.008, _clinked: false
        });
      }
      return count;
    }
    if (isCougar) {
      portPos = [0.02, 0.060, 0.340]; shellType = "magnum";
    } else if (gTitle.indexOf("DD44") !== -1) {
      portPos = gSpec && typeof gSpec.ejectX === "number" ? [gSpec.ejectX + _slideOffX, gSpec.ejectY, gSpec.ejectZ] : [-0.53 + _slideOffX, -0.367, 0.052]; shellType = "pistol";
    } else if (gTitle.indexOf("KLOBB") !== -1) {
      portPos = [0.06, -0.365, 0.285]; shellType = "pistol";
    } else if (gTitle.indexOf("KF7") !== -1) {
      portPos = [0.62, -0.600, 0.238]; shellType = "rifle";
    } else if (gTitle.indexOf("PHANTOM") !== -1) {
      portPos = [0.05, -0.160, 0.135]; shellType = "pistol";
    } else if (gTitle.indexOf("P90") !== -1) {
      portPos = [0.18, 0.160, 0]; shellType = "pistol"; isBottomChute = true;
    } else if (gTitle.indexOf("SHOTGUN") !== -1) {
      portPos = [0.12, -0.110, 0.130]; shellType = "shotgun";
    } else if (gTitle.indexOf("SNIPER") !== -1) {
      portPos = [0.17, -0.140, 0.140]; shellType = "rifle";
    }

    const _liveEj = (typeof window._jchLastEjectPortFn === "function") ? window._jchLastEjectPortFn() : null;
    const pRaw = (_liveEj && Number.isFinite(_liveEj.x) && Number.isFinite(_liveEj.y))
      ? { x: _liveEj.x, y: _liveEj.y, z: _liveEj.z || 0, p: _liveEj.p || 1 }
      : proj3d(portPos[0], portPos[1], portPos[2]);
    const portX = Math.max(36, Math.min(316, pRaw.x));
    const portY = Math.max(40, Math.min(260, pRaw.y));
    const dim = _SHELL_DIMS[shellType];
    const count = isCougar ? Math.max(1, Math.min(6, (opts && opts.count) || 1)) : 1;

    for (let i = 0; i < count; i++) {
      _pushItem({
        kind: "shell", ammoType: shellType,
        x: portX + (i - (count - 1) / 2) * 3.5, y: portY - 1.5, z3d: pRaw.z,
        vx: isBottomChute ? (rUx * 0.30) : (rUx * 1.55),
        vy: isBottomChute ? 2.15 : (rUy * 1.55 - 1.75),
        vz: isBottomChute ? (rUz * 0.05) : (rUz * 0.14),
        g: 0.155,
        w: dim.casingLen * scale * pRaw.p, h: dim.diam * scale * pRaw.p,
        rot: gunAngle, vrot: (Math.random() - 0.5) * 0.24,
        pitch3d: pitch3d, vpitch: (Math.random() - 0.5) * 0.16,
        life: 1, decay: 0.008, _clinked: false
      });
    }
    return count;
  };

  window.spawnMuzzleSmokeWisp = function (gSpec, opts) {
    const isHeat = !!(opts && opts.isHeat);
    if (!gSpec) return 0;
    if (!isHeat && (gSpec.ammoType === "laser" || gSpec.short === "LASER")) return 0;
    const heatScale = (opts && typeof opts.heatScale === "number") ? opts.heatScale : 1;
    const scale = gSpec.scale || 42;
    const W = 352, H = 300;
    const yaw = (typeof window._jchPp7Yaw === "number") ? window._jchPp7Yaw : 0;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const tiltX = 0.10, cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);
    const fov = 5.8;
    function proj3d(px, py, pz) {
      const rx = px * cosY - pz * sinY;
      const rz0 = px * sinY + pz * cosY;
      const ry = py * cosX - rz0 * sinX;
      const rz = py * sinX + rz0 * cosX;
      const p = fov / Math.max(2.6, fov + rz + 3.4);
      return { x: (W / 2) + rx * scale * p, y: (H / 2 - 6) + ry * scale * p, z: rz };
    }
    const pTip = proj3d(gSpec.tipX || -1.6, gSpec.tipY || -0.12, 0);
    const pBack = proj3d((gSpec.tipX || -1.6) + 1.0, gSpec.tipY || -0.12, 0);
    const dLen = Math.hypot(pTip.x - pBack.x, pTip.y - pBack.y);
    const ux = dLen >= 0.001 ? (pTip.x - pBack.x) / dLen : -1;
    const n = isHeat ? 1 : (Math.random() < 0.5 ? 1 : 2);
    const alpha = isHeat ? (0.36 * heatScale).toFixed(2) : "0.42";
    for (let i = 0; i < n; i++) {
      _pushItem({
        kind: "smoke", followTip: true, driftX: 0, driftY: 0,
        x: pTip.x, y: pTip.y, z3d: pTip.z,
        vx: ux * (isHeat ? 0.12 : 0.22) + (Math.random() - 0.5) * 0.18,
        vy: (isHeat ? -0.44 : -0.36) - Math.random() * 0.14,
        g: 0, r: isHeat ? 2.2 : 2.0, rMax: isHeat ? 6.0 : 5.2, grow: 0.14, rot: 0, vr: 0,
        life: 1, decay: isHeat ? 0.032 : 0.048,
        fill: "rgba(218, 232, 222, " + alpha + ")"
      });
    }
    return n;
  };
  window._jchGetActiveCasingCountV59 = function () { return _casings.length; };
  window._jchGetActiveCasingsV88 = function () { return _casings; };

  function _drawCylindricalShell(ctx, c) {
    const w = c.w || 12, h = c.h || 5.5;
    const effLen = Math.max(h * 0.55, w * Math.abs(Math.cos(c.pitch3d || 0)));
    const capRx = Math.max(1.4, (h * 0.5) * Math.abs(Math.sin(c.pitch3d || 0.35)));
    const x0 = -effLen / 2, y0 = -h / 2;
    const at = c.ammoType || "pistol";

    if (at === "shotgun") {
      const brassW = effLen * 0.32;
      const gBrass = ctx.createLinearGradient(0, y0, 0, y0 + h);
      gBrass.addColorStop(0, "#fde047"); gBrass.addColorStop(1, "#ca8a04");
      ctx.fillStyle = gBrass;
      ctx.fillRect(x0, y0, brassW, h);
      const gHull = ctx.createLinearGradient(0, y0, 0, y0 + h);
      gHull.addColorStop(0, "#f87171"); gHull.addColorStop(0.5, "#dc2626"); gHull.addColorStop(1, "#7f1d1d");
      ctx.fillStyle = gHull;
      ctx.fillRect(x0 + brassW, y0, effLen - brassW, h);
      // Rear brass rim disc
      ctx.fillStyle = "#eab308";
      ctx.beginPath(); ctx.ellipse(x0, 0, capRx, h * 0.54, 0, 0, Math.PI * 2); ctx.fill();
      // Elliptical open mouth
      ctx.fillStyle = "#111827";
      ctx.beginPath(); ctx.ellipse(x0 + effLen, 0, capRx * 0.9, h * 0.44, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, effLen, h);
      return;
    }

    if (at === "rifle") {
      const bodyW = effLen * 0.65, shW = effLen * 0.15, neckH = h * 0.64;
      const gR = ctx.createLinearGradient(0, y0, 0, y0 + h);
      gR.addColorStop(0, "#fef9c3"); gR.addColorStop(0.45, "#facc15"); gR.addColorStop(1, "#854d0e");
      ctx.fillStyle = gR;
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x0 + bodyW, y0); ctx.lineTo(x0 + bodyW + shW, -neckH / 2);
      ctx.lineTo(x0 + effLen, -neckH / 2); ctx.lineTo(x0 + effLen, neckH / 2);
      ctx.lineTo(x0 + bodyW + shW, neckH / 2); ctx.lineTo(x0 + bodyW, y0 + h); ctx.lineTo(x0, y0 + h);
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#111827"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "#ca8a04";
      ctx.beginPath(); ctx.ellipse(x0, 0, capRx, h * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#111827";
      ctx.beginPath(); ctx.ellipse(x0 + effLen, 0, capRx * 0.72, neckH * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      return;
    }

    const _shadeRgb = (rgb, mult) => "rgb(" + Math.min(255, Math.round(rgb[0] * mult)) + "," + Math.min(255, Math.round(rgb[1] * mult)) + "," + Math.min(255, Math.round(rgb[2] * mult)) + ")";
    if (at === "magnum") {
      const MS = MAGNUM_ROUND_SPEC;
      const gM = ctx.createLinearGradient(0, y0, 0, y0 + h);
      gM.addColorStop(0, _shadeRgb(MS.brassCol, 1.18));
      gM.addColorStop(0.5, _shadeRgb(MS.brassCol, 0.95));
      gM.addColorStop(1, _shadeRgb(MS.brassCol, 0.68));
      ctx.fillStyle = gM; ctx.fillRect(x0, y0, effLen, h);
      ctx.fillStyle = _shadeRgb(MS.rimCol, 0.95);
      ctx.fillRect(x0, y0, effLen * MS.rimFrac, h);
      ctx.beginPath(); ctx.ellipse(x0, 0, capRx * (MS.rimR / MS.r), h * 0.5 * (MS.rimR / MS.r), 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = _shadeRgb(MS.tipCol, 0.9);
      ctx.beginPath(); ctx.ellipse(x0 + effLen, 0, capRx * 0.9, h * 0.44, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(88, 130, 96, 0.3)"; ctx.lineWidth = 0.9; ctx.strokeRect(x0, y0, effLen, h);
      return;
    }

    if (at === "grenade") {
      const GS = GRENADE_SHELL_SPEC;
      const gG = ctx.createLinearGradient(0, y0, 0, y0 + h);
      gG.addColorStop(0, _shadeRgb(GS.brassCol, 1.15));
      gG.addColorStop(0.5, _shadeRgb(GS.brassCol, 0.95));
      gG.addColorStop(1, _shadeRgb(GS.brassCol, 0.68));
      ctx.fillStyle = gG; ctx.fillRect(x0, y0, effLen, h);
      ctx.fillStyle = _shadeRgb(GS.rimCol, 0.95);
      ctx.fillRect(x0, y0, effLen * GS.rimFrac, h);
      ctx.fillStyle = _shadeRgb(GS.bandCol, 0.95);
      ctx.fillRect(x0 + effLen * GS.bandStartFrac, y0, effLen * GS.bandWidthFrac, h);
      ctx.fillStyle = _shadeRgb(GS.rimCol, 0.95);
      ctx.beginPath(); ctx.ellipse(x0, 0, capRx * (GS.rimR / GS.r), h * 0.5 * (GS.rimR / GS.r), 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(24, 28, 32, 0.88)";
      ctx.beginPath(); ctx.ellipse(x0 + effLen, 0, capRx * 0.92, h * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(88, 130, 96, 0.3)"; ctx.lineWidth = 0.9; ctx.strokeRect(x0, y0, effLen, h);
      return;
    }

    // Default: pistol (#fef08a -> #eab308 -> #713f12)
    const gP = ctx.createLinearGradient(0, y0, 0, y0 + h);
    gP.addColorStop(0, "#fef08a"); gP.addColorStop(0.45, "#eab308"); gP.addColorStop(1, "#713f12");
    ctx.fillStyle = gP; ctx.fillRect(x0, y0, effLen, h);
    ctx.fillStyle = "#5e400c"; ctx.fillRect(x0 + 1.5, y0 + 0.4, 1.2, h - 0.8);
    ctx.fillStyle = "#eab308";
    ctx.beginPath(); ctx.ellipse(x0, 0, capRx, h * 0.53, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.beginPath(); ctx.ellipse(x0 + effLen, 0, capRx * 0.88, h * 0.44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#111827"; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, effLen, h);
  }

  window._jchRenderCasings = function (ctx, W, H, dt, passFilter, centerZ, liveTip) {
    if (!ctx || !_casings.length) return;
    const doPhysics = (passFilter !== "front");
    const step = Math.min(2.5, (dt || 0.0166) * 60);
    const czRef = (typeof centerZ === "number") ? centerZ : 0;
    for (let i = _casings.length - 1; i >= 0; i--) {
      const c = _casings[i];
      if (!c || !Number.isFinite(c.x) || !Number.isFinite(c.y) || !Number.isFinite(c.vx) || !Number.isFinite(c.vy) || !Number.isFinite(c.life)) {
        _casings.splice(i, 1); continue;
      }
      if (doPhysics) {
        if (c.followTip === true && liveTip && Number.isFinite(liveTip.x) && Number.isFinite(liveTip.y)) {
          c.driftX = (Number.isFinite(c.driftX) ? c.driftX : 0) + c.vx * step;
          c.driftY = (Number.isFinite(c.driftY) ? c.driftY : 0) + c.vy * step;
          c.x = liveTip.x + c.driftX;
          c.y = liveTip.y + c.driftY;
          if (Number.isFinite(liveTip.z)) c.z3d = liveTip.z;
        } else {
        c.x += c.vx * step;
        c.y += c.vy * step;
        c.z3d = (Number.isFinite(c.z3d) ? c.z3d : 0) + (Number.isFinite(c.vz) ? c.vz : 0) * step;
        if (c.kind === "projectile" && c.projType === "grenade") {
          c.x = Math.max(W * 0.15, Math.min(W * 0.85, c.x));
          const bc = c.bounceCount || 0;
          if (bc >= 2 && c.y >= H * 0.72) {
            c.y = H * 0.72;
            c.vy = 0;
            c.vx *= 0.82;
            c.vr *= 0.82;
          } else if (bc < 2 && c.y >= H * 0.72) {
            c.y = H * 0.72;
            c.vy = bc === 0 ? -2.75 : -1.65;
            c.vx *= 0.55;
            c.vr = (c.vx >= 0 ? 0.16 : -0.16);
            c.bounceCount = bc + 1;
            _pushItem({ kind: "smoke", x: c.x, y: c.y + 2, z3d: c.z3d || 0, vx: 0, vy: -0.25, g: 0, r: 3.5, rMax: 9.0, grow: 0.35, rot: 0, vr: 0, life: 0.85, decay: 0.05, fill: "rgba(210, 224, 214, 0.55)" });
            if (typeof window.playCasingGroundClink === "function") { try { window.playCasingGroundClink("grenade"); } catch (_) {} }
          }
        }
        }
        c.vy += (Number.isFinite(c.g) ? c.g : 0.085) * step;
        if (c.kind === "shell" && !c._clinked && c.y >= H * 0.80) {
          c.y = H * 0.80; c.vy = -1.35; c.vx *= 0.65; c._clinked = true;
          if (typeof window.playCasingGroundClink === "function") {
            try { window.playCasingGroundClink(c.ammoType || "pistol"); } catch (_) {}
          }
        }
      }

      if (c.kind === "projectile") {
        if (c.projType === "grenade" && (c.bounceCount || 0) > 0) {
          c.rot = (Number.isFinite(c.rot) ? c.rot : 0) + (Number.isFinite(c.vr) ? c.vr : 0.14) * step;
        } else {
          c.rot = Math.atan2(c.vy, c.vx);
        }
        c.emitTick = (c.emitTick || 0) + step;
        if (c.emitTick >= 1.1) {
          c.emitTick = 0;
          const isRkt = c.projType === "rocket";
          const _ux = Math.cos(c.rot), _uy = Math.sin(c.rot);
          _pushItem({
            kind: "smoke",
            x: c.x - _ux * 6, y: c.y - _uy * 6,
            vx: -_ux * 0.25, vy: -_uy * 0.25, g: 0,
            r: 3.2, rMax: isRkt ? 8.2 : 8.0, grow: 0.30, rot: 0, vr: 0,
            life: 1, decay: 0.068,
            fill: isRkt ? "rgba(254, 240, 138, 0.90)" : "rgba(235, 242, 238, 0.85)"
          });
        }
      } else {
        c.rot = (Number.isFinite(c.rot) ? c.rot : 0) + (Number.isFinite(c.vrot) ? c.vrot : 0) * step;
        c.pitch3d = (Number.isFinite(c.pitch3d) ? c.pitch3d : 0) + (Number.isFinite(c.vpitch) ? c.vpitch : 0) * step;
      }

      if (c.grow && Number.isFinite(c.grow)) {
        c.r = Math.max(0.5, Math.min(10, Math.min(c.rMax || 8.5, (Number.isFinite(c.r) ? c.r : 3.2) + c.grow * step)));
      }
      if (doPhysics) {
        c.life -= (Number.isFinite(c.decay) ? c.decay : 0.025) * step;
        if (!Number.isFinite(c.x) || !Number.isFinite(c.y) || c.life <= 0 || c.y > H + 32 || c.x < -80 || c.x > W + 80) {
          if (c.kind === "projectile" && c.projType === "grenade" && Number.isFinite(c.x) && Number.isFinite(c.y)) {
            // v0.2.30 BETA: Grenade detonation fireball + smoke burst + explosion sound
            const ex = Math.max(24, Math.min(W - 24, c.x));
            const ey = Math.max(24, Math.min(H - 18, c.y));
            const ez = Number.isFinite(c.z3d) ? c.z3d : 0;
            for (let p = 0; p < 10; p++) {
              const ang = (Math.PI * 2 * p) / 10 + (Math.random() - 0.5) * 0.35;
              const spd = 0.7 + Math.random() * 1.9;
              const isFire = p % 2 === 0;
              _pushItem({
                kind: "smoke", x: ex, y: ey, z3d: ez,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.85, g: isFire ? -0.01 : 0.02,
                r: isFire ? 6.5 : 5.0, rMax: isFire ? 18.0 : 16.0, grow: isFire ? 0.9 : 0.6,
                rot: 0, vr: 0, life: isFire ? 0.95 : 1.0, decay: isFire ? 0.055 : 0.032,
                fill: isFire ? (p % 4 === 0 ? "rgba(254, 240, 138, 0.95)" : "rgba(249, 115, 22, 0.90)") : "rgba(75, 85, 99, 0.72)"
              });
            }
            if (typeof window.playExplosionBoom === "function") {
              try { window.playExplosionBoom(); } catch (_) {}
            }
          }
          _casings.splice(i, 1); continue;
        }
      }
      // Item 9: True 3D Z-depth occlusion pass filtering
      const _cz = (typeof c.z3d === "number") ? c.z3d : -0.5;
      if (passFilter === "back" && _cz <= czRef) continue;
      if (passFilter === "front" && _cz > czRef) continue;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot || 0);
      if (c.kind === "smoke") {
        ctx.fillStyle = c.fill || "rgba(235, 242, 238, 0.85)";
        ctx.beginPath(); ctx.arc(0, 0, c.r || 4, 0, Math.PI * 2); ctx.fill();
      } else if (c.kind === "projectile") {
        const pScale = Math.max(0.55, Math.abs(Math.cos(c.pitch3d || 0)));
        const _livePs = (typeof c.projScale === "number" && c.projScale > 0) ? c.projScale : 1;
        ctx.scale(pScale * _livePs, _livePs);
        if (c.projType === "rocket") {
          // Item 11: Unified rocket silhouette matching makeRocketAmmoMesh3D & AMMO_SVGS.rocket
          ctx.fillStyle = "#f97316";
          ctx.fillRect(-14, -2.8, 4.5, 5.6);
          ctx.fillStyle = "#4b5563";
          ctx.beginPath(); ctx.moveTo(-9.5, -3.2); ctx.lineTo(-10.5, -6.4); ctx.lineTo(-4.5, -3.2); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-9.5, 3.2); ctx.lineTo(-10.5, 6.4); ctx.lineTo(-4.5, 3.2); ctx.closePath(); ctx.fill();
          const gB = ctx.createLinearGradient(0, -3.2, 0, 3.2);
          gB.addColorStop(0, "#9ca3af"); gB.addColorStop(0.5, "#6b7280"); gB.addColorStop(1, "#374151");
          ctx.fillStyle = gB; ctx.fillRect(-9.5, -3.2, 14, 6.4);
          ctx.fillStyle = "#cbd5e1";
          ctx.beginPath(); ctx.moveTo(4.5, -3.2); ctx.lineTo(12.5, 0); ctx.lineTo(4.5, 3.2); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#111827"; ctx.lineWidth = 0.9; ctx.strokeRect(-9.5, -3.2, 14, 6.4);
        } else {
          const gW = ctx.createLinearGradient(0, -4.2, 0, 4.2);
          gW.addColorStop(0, "#e5e7eb"); gW.addColorStop(0.5, "#9ca3af"); gW.addColorStop(1, "#374151");
          ctx.fillStyle = gW;
          ctx.beginPath(); ctx.arc(2.5, 0, 4.2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-5, 4.2); ctx.lineTo(-5, -4.2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#4b5563"; ctx.fillRect(-5, -4.2, 4, 8.4);
          ctx.strokeStyle = "#111827"; ctx.lineWidth = 1; ctx.stroke();
        }
      } else {
        _drawCylindricalShell(ctx, c);
      }
      ctx.restore();
    }
  };
})();

/* 2-Level Full-Screen Weapon Settings & Live Octagonal Preview Engine */
(function () {
  const SPIN_KEY = "jarvis_command_hub_pp7_spin_on_v1";
  const SCALE_KEY = "jch_gun_scale_map_v1";
  const VOL_KEY = "jch_gun_fx_vols_v56";

  // Initialize auto-spin preference
  try {
    const savedSpin = localStorage.getItem(SPIN_KEY);
    window.pp7SpinEnabled = (savedSpin === null) ? true : (savedSpin === "1" || savedSpin === "true");
  } catch (_) {
    window.pp7SpinEnabled = true;
  }

  function loadJson(k) {
    try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (_) { return {}; }
  }
  function saveJson(k, obj) {
    try { localStorage.setItem(k, JSON.stringify(obj || {})); } catch (_) {}
  }

  // v0.2.30 BETA: Single source of truth for per-weapon scale persistence (jch_gun_scale_map_v1)
  window.getGunScaleMap = function () {
    return loadJson(SCALE_KEY);
  };
  window.getGunScaleMult = function (gunTitle) {
    const map = loadJson(SCALE_KEY);
    const v = Number(map[String(gunTitle || "")]);
    if (Number.isFinite(v) && v >= 50 && v <= 225) return v / 100;
    return 1.0;
  };
  window.setGunScalePct = function (gunTitle, pct) {
    const map = loadJson(SCALE_KEY);
    const clamped = Math.max(50, Math.min(225, Math.round(Number(pct) || 100)));
    map[String(gunTitle || "")] = clamped;
    saveJson(SCALE_KEY, map);
    if (typeof window.renderPp73D === "function") { try { window.renderPp73D(); } catch (_) {} }
    return clamped;
  };
  window.resetAllGunScales = function () {
    saveJson(SCALE_KEY, {});
    if (typeof window.renderPp73D === "function") { try { window.renderPp73D(); } catch (_) {} }
  };

  function getVolPct(gunTitle) {
    if (typeof window.getGunFxVolume === "function") {
      return Math.round(window.getGunFxVolume(gunTitle) * 100);
    }
    const map = loadJson(VOL_KEY);
    const v = Number(map[String(gunTitle || "")]);
    return Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 85;
  }
  function setVolPct(gunTitle, pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    if (typeof window.setGunFxVolume === "function") {
      window.setGunFxVolume(gunTitle, clamped / 100);
    } else {
      const map = loadJson(VOL_KEY);
      map[String(gunTitle || "")] = clamped;
      saveJson(VOL_KEY, map);
    }
    return clamped;
  }

  function syncSpinUI() {
    const cb = document.getElementById("qwSubSpinToggle");
    if (cb) cb.checked = window.pp7SpinEnabled !== false;
  }

  function buildWeaponList() {
    const grid = document.getElementById("qwWeaponListGrid");
    if (!grid) return;
    const guns = Array.isArray(window.GUN_SPECS) ? window.GUN_SPECS : [];
    grid.innerHTML = "";
    guns.forEach(function (g, idx) {
      const scalePct = Math.round(window.getGunScaleMult(g.title) * 100);
      const volPct = getVolPct(g.title);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "weapon-settings-card";
      card.setAttribute("data-weapon-idx", String(idx));
      card.innerHTML =
        '<span class="wsc-title">' + String(g.title || "WEAPON").replace(/</g, "&lt;") + '</span>' +
        '<span class="wsc-meta">Scale ' + scalePct + '% &bull; Vol ' + volPct + '%</span>';
      card.addEventListener("click", function () {
        openWeaponDetail(idx);
      });
      grid.appendChild(card);
    });
  }

  // Live octagonal CRT preview canvas state (rAF gated strictly to #subpageWeaponDetail.open)
  let _pvIdx = 0;
  let _pvYaw = -0.35;
  let _pvVel = 0;
  let _pvDrag = false;
  let _pvLastX = 0;
  let _pvMoved = false;
  let _pvFlash = 0;
  let _pvRaf = null;
  let _pvLastT = 0;

  function drawPreviewFrame() {
    const cv = document.getElementById("qwWeaponPreviewCanvas");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    // Subtle CRT scanlines
    ctx.fillStyle = "rgba(78, 245, 110, 0.035)";
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

    const guns = Array.isArray(window.GUN_SPECS) ? window.GUN_SPECS : [];
    const g = guns[_pvIdx];
    if (!g) return;
    const scaleMult = window.getGunScaleMult(g.title);
    const faces = Array.isArray(g.faces) ? g.faces : [];
    const baseScale = (g.scale || 48) * scaleMult;
    const cosY = Math.cos(_pvYaw), sinY = Math.sin(_pvYaw);
    const cosX = Math.cos(0.10), sinX = Math.sin(0.10);
    const fov = 5.2;

    const proj = faces.map(function (f) {
      if (!f || !Array.isArray(f.pts) || f.pts.length < 3) return null;
      const pts = f.pts.map(function (p) {
        const x1 = p[0] * cosY - p[2] * sinY;
        const z1 = p[0] * sinY + p[2] * cosY;
        const y2 = p[1] * cosX - z1 * sinX;
        const z2 = p[1] * sinX + z1 * cosX;
        const s = fov / Math.max(0.6, fov + z2);
        return { x: W / 2 + x1 * baseScale * s, y: H / 2 - 4 + y2 * baseScale * s, z: z2, rx: x1, ry: y2 };
      });
      const ux = pts[1].rx - pts[0].rx, uy = pts[1].ry - pts[0].ry;
      const vx = pts[2].rx - pts[0].rx, vy = pts[2].ry - pts[0].ry;
      const nz = ux * vy - uy * vx;
      if (nz <= 0.0005 && !f.doubleSided) return null;
      const avgZ = pts.reduce(function (acc, p) { return acc + p.z; }, 0) / pts.length;
      const col = f.col || f.base || [140, 155, 165];
      const light = Math.max(0.45, Math.min(1.42, 0.85 + nz * 0.5));
      return { pts: pts, avgZ: avgZ, r: Math.min(255, Math.round(col[0] * light)), g: Math.min(255, Math.round(col[1] * light)), b: Math.min(255, Math.round(col[2] * light)) };
    }).filter(Boolean);
    proj.sort(function (a, b) { return b.avgZ - a.avgZ; });
    proj.forEach(function (f) {
      ctx.beginPath();
      ctx.moveTo(f.pts[0].x, f.pts[0].y);
      for (let i = 1; i < f.pts.length; i++) ctx.lineTo(f.pts[i].x, f.pts[i].y);
      ctx.closePath();
      ctx.fillStyle = "rgb(" + f.r + "," + f.g + "," + f.b + ")";
      ctx.fill();
    });

    if (_pvFlash > 0.02) {
      const grad = ctx.createRadialGradient(W * 0.25, H * 0.48, 2, W * 0.25, H * 0.48, 42 * _pvFlash);
      grad.addColorStop(0, "rgba(255,255,240," + _pvFlash + ")");
      grad.addColorStop(0.5, "rgba(255,190,60," + (_pvFlash * 0.7) + ")");
      grad.addColorStop(1, "rgba(255,120,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(W * 0.25, H * 0.48, 42 * _pvFlash, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function tickPreview(now) {
    const det = document.getElementById("subpageWeaponDetail");
    if (!det || !det.classList.contains("open")) {
      _pvRaf = null;
      return;
    }
    const dt = _pvLastT ? Math.min(0.05, (now - _pvLastT) / 1000) : 0.016;
    _pvLastT = now;
    if (!_pvDrag) {
      _pvYaw += _pvVel * dt;
      _pvVel *= Math.pow(0.08, dt);
      const _nowPv = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
      const _pvHold = (_nowPv - Math.max(window.lastWeaponFireTimestamp || 0, window.lastWeaponInteractTimestamp || 0)) < 5000;
      if (!_pvHold && window.pp7SpinEnabled !== false && Math.abs(_pvVel) < 0.08) {
        _pvYaw += dt * 0.85;
      }
    }
    if (_pvFlash > 0) _pvFlash = Math.max(0, _pvFlash - dt * 5.2);
    drawPreviewFrame();
    _pvRaf = requestAnimationFrame(tickPreview);
  }

  function startPreviewLoop() {
    if (_pvRaf) return;
    _pvLastT = 0;
    _pvRaf = requestAnimationFrame(tickPreview);
  }

  function openWeaponList() {
    window.openWeaponList = openWeaponList;
    buildWeaponList();
    const listEl = document.getElementById("subpageWeaponList");
    const detEl = document.getElementById("subpageWeaponDetail");
    if (detEl) { detEl.classList.remove("open"); detEl.setAttribute("aria-hidden", "true"); }
    if (listEl) { listEl.classList.add("open"); listEl.setAttribute("aria-hidden", "false"); }
  }
  window.openWeaponList = openWeaponList;

  function openWeaponDetail(idx) {
    const guns = Array.isArray(window.GUN_SPECS) ? window.GUN_SPECS : [];
    if (!guns[idx]) return;
    _pvIdx = idx;
    const g = guns[idx];
    if (typeof window.setQwatchGunIndex === "function") {
      try { window.setQwatchGunIndex(idx); } catch (_) {}
    }
    const titleEl = document.getElementById("qwWeaponDetailTitle");
    if (titleEl) titleEl.textContent = g.title;

    const scSlider = document.getElementById("qwWeaponScaleSlider");
    const scVal = document.getElementById("qwWeaponScaleVal");
    const scPct = Math.round(window.getGunScaleMult(g.title) * 100);
    if (scSlider) scSlider.value = String(scPct);
    if (scVal) scVal.textContent = scPct + "%";

    const vSlider = document.getElementById("qwWeaponVolSlider");
    const vVal = document.getElementById("qwWeaponVolVal");
    const vPct = getVolPct(g.title);
    if (vSlider) vSlider.value = String(vPct);
    if (vVal) vVal.textContent = vPct + "%";

    const listEl = document.getElementById("subpageWeaponList");
    const detEl = document.getElementById("subpageWeaponDetail");
    if (listEl) { listEl.classList.remove("open"); listEl.setAttribute("aria-hidden", "true"); }
    if (detEl) { detEl.classList.add("open"); detEl.setAttribute("aria-hidden", "false"); }
    startPreviewLoop();
  }

  function wireWeaponSettings() {
    syncSpinUI();
    const spinCb = document.getElementById("qwSubSpinToggle");
    if (spinCb && !spinCb.dataset.v113) {
      spinCb.dataset.v113 = "1";
      spinCb.addEventListener("change", function () {
        window.pp7SpinEnabled = !!spinCb.checked;
        try { localStorage.setItem(SPIN_KEY, window.pp7SpinEnabled ? "1" : "0"); } catch (_) {}
      });
    }
    const openBtn = document.getElementById("openWeaponListBtn");
    if (openBtn && !openBtn.dataset.v113) {
      openBtn.dataset.v113 = "1";
      openBtn.addEventListener("click", openWeaponList);
    }
    const backList = document.getElementById("weaponListBackBtn");
    if (backList && !backList.dataset.v113) {
      backList.dataset.v113 = "1";
      backList.addEventListener("click", function () {
        const listEl = document.getElementById("subpageWeaponList");
        if (listEl) { listEl.classList.remove("open"); listEl.setAttribute("aria-hidden", "true"); }
      });
    }
    const backDet = document.getElementById("weaponDetailBackBtn");
    if (backDet && !backDet.dataset.v113) {
      backDet.dataset.v113 = "1";
      backDet.addEventListener("click", openWeaponList);
    }
    const resetAll = document.getElementById("resetAllWeaponScalesBtn");
    if (resetAll && !resetAll.dataset.v113) {
      resetAll.dataset.v113 = "1";
      resetAll.addEventListener("click", function () {
        window.resetAllGunScales();
        buildWeaponList();
        if (typeof window.renderPp73D === "function") window.renderPp73D();
        if (typeof window.showToast === "function") window.showToast("ALL WEAPON SCALES RESET TO 100%");
      });
    }
    const scSlider = document.getElementById("qwWeaponScaleSlider");
    const scVal = document.getElementById("qwWeaponScaleVal");
    if (scSlider && !scSlider.dataset.v113) {
      scSlider.dataset.v113 = "1";
      scSlider.addEventListener("input", function () {
        const guns = Array.isArray(window.GUN_SPECS) ? window.GUN_SPECS : [];
        const g = guns[_pvIdx];
        if (!g) return;
        const pct = window.setGunScalePct(g.title, scSlider.value);
        if (scVal) scVal.textContent = pct + "%";
        drawPreviewFrame();
        if (typeof window.renderPp73D === "function") window.renderPp73D();
      });
    }
    const scReset = document.getElementById("qwWeaponScaleResetBtn");
    if (scReset && !scReset.dataset.v113) {
      scReset.dataset.v113 = "1";
      scReset.addEventListener("click", function () {
        const guns = Array.isArray(window.GUN_SPECS) ? window.GUN_SPECS : [];
        const g = guns[_pvIdx];
        if (!g) return;
        window.setGunScalePct(g.title, 100);
        if (scSlider) scSlider.value = "100";
        if (scVal) scVal.textContent = "100%";
        drawPreviewFrame();
        if (typeof window.renderPp73D === "function") window.renderPp73D();
      });
    }
    const vSlider = document.getElementById("qwWeaponVolSlider");
    const vVal = document.getElementById("qwWeaponVolVal");
    if (vSlider && !vSlider.dataset.v113) {
      vSlider.dataset.v113 = "1";
      vSlider.addEventListener("input", function () {
        const guns = Array.isArray(window.GUN_SPECS) ? window.GUN_SPECS : [];
        const g = guns[_pvIdx];
        if (!g) return;
        const pct = setVolPct(g.title, vSlider.value);
        if (vVal) vVal.textContent = pct + "%";
      });
    }
    const testBtn = document.getElementById("qwWeaponTestShotBtn");
    if (testBtn && !testBtn.dataset.v113) {
      testBtn.dataset.v113 = "1";
      testBtn.addEventListener("click", function () {
        _pvFlash = 1.0;
        if (typeof window.fireActiveQwatchGun === "function") {
          try { window.fireActiveQwatchGun(); } catch (_) {}
        }
      });
    }
    const cv = document.getElementById("qwWeaponPreviewCanvas");
    if (cv && !cv.dataset.v113) {
      cv.dataset.v113 = "1";
      cv.addEventListener("pointerdown", function (e) {
        window.lastWeaponInteractTimestamp = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
        _pvDrag = true;
        _pvMoved = false;
        _pvLastX = e.clientX;
        try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      });
      cv.addEventListener("pointermove", function (e) {
        if (!_pvDrag) return;
        window.lastWeaponInteractTimestamp = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
        const dx = e.clientX - _pvLastX;
        if (Math.abs(dx) > 3) _pvMoved = true;
        _pvLastX = e.clientX;
        _pvYaw += dx * 0.015;
        _pvVel = dx * 0.14;
      });
      cv.addEventListener("pointerup", function () {
        window.lastWeaponInteractTimestamp = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
        _pvDrag = false;
        if (!_pvMoved) {
          _pvFlash = 1.0;
          if (typeof window.fireActiveQwatchGun === "function") {
            try { window.fireActiveQwatchGun(); } catch (_) {}
          }
        }
      });
      cv.addEventListener("pointercancel", function () { _pvDrag = false; });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wireWeaponSettings);
  } else {
    wireWeaponSettings();
  }
})();
