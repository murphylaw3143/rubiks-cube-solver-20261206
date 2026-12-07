// Whole-cube rotations for the solver: trying the two-phase search with a
// different pair of opposite faces as the U/D axis often finds a shorter
// solution, because phase 1 orients everything relative to U/D and gathers
// the middle-slice edges. Written for this entry.
//
// A rotation is a 3x3 signed-permutation matrix on (x, y, z) with x = R,
// y = U, z = F. Facelet positions come from the kit's net layout: each face
// is read row by row as seen from outside, U up for R, F, L and B, F at the
// bottom of U's picture and at the top of D's. A rotation moves a sticker
// from one spatial position to another and relabels its colour letter by the
// same face permutation, so the rotated facelet string stays a valid cube
// (its centres still name their own faces). A solution move on rotated face
// g turns the original face the rotation brought there.

const FACES = 'URFDLB';

// Per face: outward normal, picture-down direction, picture-right direction.
const FACEGEO = {
  U: { n: [0, 1, 0], row: [0, 0, 1], col: [1, 0, 0] },
  R: { n: [1, 0, 0], row: [0, -1, 0], col: [0, 0, -1] },
  F: { n: [0, 0, 1], row: [0, -1, 0], col: [1, 0, 0] },
  D: { n: [0, -1, 0], row: [0, 0, -1], col: [1, 0, 0] },
  L: { n: [-1, 0, 0], row: [0, -1, 0], col: [0, 0, 1] },
  B: { n: [0, 0, -1], row: [0, -1, 0], col: [-1, 0, 0] },
};

// Facelet index -> { pos, n } in 3D, built from the net layout above.
const GEO = [];
for (let fi = 0; fi < 6; fi++) {
  const g = FACEGEO[FACES[fi]];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      GEO.push({
        pos: [0, 1, 2].map((k) => g.n[k] + (r - 1) * g.row[k] + (c - 1) * g.col[k]),
        n: g.n,
      });
    }
  }
}
const keyOf = (pos, n) => pos.join(',') + '|' + n.join(',');
const INDEX = new Map(GEO.map((g, i) => [keyOf(g.pos, g.n), i]));
const applyM = (M, v) => [0, 1, 2].map((i) => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
const faceAt = (n) => FACES[[0, 1, 2, 3, 4, 5].find((k) => FACEGEO[FACES[k]].n.join(',') === n.join(','))];

function buildRotation(name, M) {
  // perm[j] = source index whose sticker lands at target index j.
  const perm = new Array(54);
  for (let i = 0; i < 54; i++) {
    perm[INDEX.get(keyOf(applyM(M, GEO[i].pos), applyM(M, GEO[i].n)))] = i;
  }
  // inv[g] = original face that the rotation brought to face g.
  // letters[f] = new name of old face f's colour.
  const inv = {};
  const letters = {};
  for (const f of FACES) {
    const moved = faceAt(applyM(M, FACEGEO[f].n));
    inv[moved] = f;
    letters[f] = moved;
  }
  return { name, M, perm, inv, letters };
}

/** The three axes: U/D as-is, R/L as the axis, F/B as the axis. */
export const ROTATIONS = [
  buildRotation('UD', [[1, 0, 0], [0, 1, 0], [0, 0, 1]]),
  buildRotation('RL', [[0, -1, 0], [1, 0, 0], [0, 0, 1]]),
  buildRotation('FB', [[1, 0, 0], [0, 0, 1], [0, -1, 0]]),
];

/** The facelet string of the cube rotated by `rot`. */
export function rotateFacelets(s, rot) {
  return rot.perm.map((src) => rot.letters[s[src]]).join('');
}

/** Map move numbers found on the rotated cube back to the original cube. */
export function unrotateMoves(moves, rot) {
  return moves.map((m) => FACES.indexOf(rot.inv[FACES[(m / 3) | 0]]) * 3 + (m % 3));
}
