// Rubik's Cube solver for make.fun's "Build the best Rubik's Cube solver,
// 6 December 2026" bounty (rubiks-cube-solver-01-run-20261206).
//
// Strategy: Kociemba's two-phase algorithm (the kit's MIT-licensed
// two-phase engine, cube.mjs + twophase.mjs, derived from cubejs), driven
// harder than the house baseline. The baseline takes the first solution of
// at most 22 moves; this driver searches for shorter ones: it solves every
// cube on three axes (U/D, R/L, F/B as the phase-1 axis — a rotation often
// finds a shorter two-phase solution), keeps the shortest solution found,
// then keeps trying one move shorter until no axis finds one within the node
// budget or the floor of 18 moves is reached.
//
// Deterministic: the search counts nodes, never the clock, and the node
// budget is fixed work shared across the whole set, so two executions write
// the same bytes. The set is budgeted at 320,000,000 search nodes, about 13
// seconds on the machine it was tuned on, inside the 60-second wall. Every
// cube is always answered: the first-solution pass runs before any
// improvement work, and a cube no search solves gets an empty (valid,
// zero-point) answer rather than failing the run.
//
// Layout: main.ts at the repository root, run as `node /bot/main.ts` on
// Node 22. Instances are read from /input/<id>/cube.txt (or
// $MAKEFUN_INPUT_DIR) and answers written to /output/<id>/solution.txt (or
// $MAKEFUN_OUTPUT_DIR), creating the output directories as needed. /output
// itself is never removed, renamed or recreated: only entries inside it are
// cleared at startup.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTATIONS, rotateFacelets, unrotateMoves } from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Nodes allowed per single search attempt, and for the whole set. The set
// budget keeps the slowest execution well inside the 60-second wall even if
// the final set is harder and the server sandbox runs slower than here.
const CAP = 8_000_000;
const BUDGET = 320_000_000;
// Do not chase solutions shorter than this many moves.
const FLOOR = 18;
// First-solution pass: at most 22 moves, as the house baseline answers.
const FIRST_MAX = 22;

/** Shared node accounting for the whole set. */
const state = { spent: 0, budget: BUDGET };

/** Solve one cube; returns { moves, axis } with the shortest moves found. */
function solveCube(facelets) {
  const orig = Cube.fromFacelets(facelets);
  if (orig === null) return null;
  const axes = ROTATIONS.map((rot) => ({
    rot,
    cube: Cube.fromFacelets(rotateFacelets(facelets, rot)),
  }));
  let best = null;
  let bestAxis = 0;

  // First pass: a valid solution on every axis, shortest wins. This runs
  // before any improvement work, so every cube is answered even if the
  // node budget runs out later.
  for (let a = 0; a < axes.length; a++) {
    const { moves, nodes } = solve(axes[a].cube, { maxLength: FIRST_MAX, first: true, nodes: CAP });
    state.spent += nodes;
    if (moves && (best === null || moves.length < best.length)) {
      best = moves;
      bestAxis = a;
    }
  }
  // Last resort if no axis found a first solution: one long search on the
  // cube as given (the first pass needs at most a few million nodes on
  // ordinary scrambles, so this is not expected to run).
  if (best === null) {
    const { moves, nodes } = solve(orig, { maxLength: FIRST_MAX, first: true, nodes: 50_000_000 });
    state.spent += nodes;
    if (moves) {
      best = moves;
      bestAxis = -1;
    }
  }
  if (best === null) return null;

  // Improve: try one move shorter, best axis first, then the others. A rung
  // ends at the first axis that finds a shorter solution; when no axis does
  // within its node cap, shorter solutions are out of reach and we stop.
  while (best.length > FLOOR && state.spent < state.budget) {
    const target = best.length - 1;
    const order = bestAxis < 0 ? [0, 1, 2] : [bestAxis, 0, 1, 2].filter((v, i, arr) => arr.indexOf(v) === i);
    let improved = false;
    for (const a of order) {
      if (state.spent >= state.budget) break;
      const { moves, nodes } = solve(axes[a].cube, {
        maxLength: target,
        first: true,
        nodes: Math.min(CAP, state.budget - state.spent),
      });
      state.spent += nodes;
      if (!moves) continue;
      // The mapped-back solution must solve the original cube.
      const back = unrotateMoves(moves, axes[a].rot);
      if (!orig.clone().apply(back).isSolved()) continue;
      best = moves;
      bestAxis = a;
      improved = true;
      break;
    }
    if (!improved) break;
  }
  const axisName = bestAxis < 0 ? 'UD' : axes[bestAxis].rot.name;
  return { moves: bestAxis < 0 ? best : unrotateMoves(best, axes[bestAxis].rot), axis: axisName };
}

function main() {
  mkdirSync(O, { recursive: true });
  // Clear only the entries inside /output, never /output itself.
  for (const entry of readdirSync(O)) {
    rmSync(join(O, entry), { recursive: true, force: true });
  }
  initTables();
  for (const id of readdirSync(I).sort()) {
    let line = '\n';
    try {
      const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
      const before = state.spent;
      const result = solveCube(facelets);
      if (result) {
        line = result.moves.map(moveName).join(' ') + '\n';
        console.log(`${id}: ${result.moves.length} moves via ${result.axis} (${(state.spent - before).toLocaleString('en-US')} nodes)`);
      } else {
        console.log(`${id}: no solution found`);
      }
    } catch (err) {
      console.log(`${id}: error ${err instanceof Error ? err.message : err}`);
    }
    mkdirSync(join(O, id), { recursive: true });
    writeFileSync(join(O, id, 'solution.txt'), line);
  }
  console.log(`total nodes: ${state.spent.toLocaleString('en-US')} of ${state.budget.toLocaleString('en-US')}`);
}

main();
