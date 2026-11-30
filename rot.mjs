// Facelet 3D coordinates, from cube.mjs's net convention.
const FACES = 'URFDLB';
function pos(face, r, c) {
  switch (face) {
    case 'U': return [c - 1, 1, r - 1];
    case 'R': return [1, 1 - r, 1 - c];
    case 'F': return [c - 1, 1 - r, 1];
    case 'D': return [c - 1, -1, 1 - r];
    case 'L': return [-1, 1 - r, c - 1];
    case 'B': return [1 - c, 1 - r, -1];
  }
}
function normal(face) {
  return { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] }[face];
}
const idx = new Map();
for (let f = 0; f < 6; f++) {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const p = pos(FACES[f], r, c), n = normal(FACES[f]);
    idx.set(`${p}|${n}`, 9 * f + 3 * r + c);
  }
}
function makePerm(rot) {
  const perm = new Array(54);
  for (let f = 0; f < 6; f++) {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const p = pos(FACES[f], r, c), n = normal(FACES[f]);
      const p2 = rot(p), n2 = rot(n);
      const j = idx.get(`${p2}|${n2}`);
      if (j === undefined) throw new Error('no target for ' + FACES[f] + r + c);
      perm[j] = 9 * f + 3 * r + c;
    }
  }
  return perm;
}
// faceAt[g] = old face now at position g; colorMap sigma(f) = position face f rotates to.
// sigma and faceAt are inverses of each other.
function faceMaps(rot) {
  const faceAt = {}, sigma = {};
  for (const f of FACES) {
    const n2 = rot(normal(f));
    const g = FACES[['0,1,0', '1,0,0', '0,0,1', '0,-1,0', '-1,0,0', '0,0,-1'].indexOf(String(n2))];
    faceAt[g] = f; // old face f is now at position g
    sigma[f] = g;  // face f rotates to position g
  }
  return { faceAt, sigma };
}
const Rx90 = ([x, y, z]) => [x, -z, y];   // U->F, F->D, D->B, B->U (FB axis becomes UD)
const Rz90 = ([x, y, z]) => [-y, x, z];   // R->U, U->L, L->D, D->R (RL axis becomes UD)
const ID = ([x, y, z]) => [x, y, z];
function makeRot(name, rot) {
  const { faceAt, sigma } = faceMaps(rot);
  return { name, perm: makePerm(rot), faceAt, sigma };
}
export const ROTS = [makeRot('UD', ID), makeRot('FB', Rx90), makeRot('RL', Rz90)];
// Rotate + relabel colors so the result is a valid cube string (centers U,R,F,D,L,B).
export function rotateFacelets(s, R) {
  const a = new Array(54);
  for (let j = 0; j < 54; j++) a[j] = R.sigma[s[R.perm[j]]];
  return a.join('');
}
export function unrotateMoves(moves, R) {
  return moves.map((m) => FACES.indexOf(R.faceAt[FACES[(m / 3) | 0]]) * 3 + (m % 3));
}
