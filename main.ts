// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261129.
//
// Strategy: Herbert Kociemba's two-phase algorithm (twophase.mjs, the kit's port of
// cubejs 1.3.2; cube.mjs is its cubie model) run on three axes of the cube — UD, FB
// and RL (rot.mjs rotates the cube so each axis becomes the solver's phase-1 axis) —
// keeping the shortest solution found. A different axis reshuffles the search tree,
// so a cube that is stuck at 21 moves on one axis can reach 19 or 20 on another.
//
// The search is budgeted in nodes, never in wall-clock time: each axis gets a fixed
// 3,000,000 search nodes per cube, so the two graded executions answer byte for byte
// alike, as the rules require. The program reads no clock, no environment value other
// than the input/output directories the harness sets, and nothing outside /bot,
// /input and /output. A solution is verified against the scrambled cube before it is
// written; if verification ever failed, the UD first-solution is written instead, so
// every instance is always answered.
//
// Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
// Graded run (as the server grades the dev phase):
//   node cli/makefun.mjs grade-local --kit <kit> --bot . --driver process
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTS, rotateFacelets, unrotateMoves } from './rot.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
/** Search nodes per axis per cube: three axes, ten cubes, about 8 s of wall here. */
const NODES_PER_AXIS = 3000000;

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const original = Cube.fromFacelets(facelets);
  if (original === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  for (const R of ROTS) {
    const cube = Cube.fromFacelets(rotateFacelets(facelets, R));
    if (cube === null) throw new Error(`${id}: rotation names no cube`);
    let r = solve(cube, { maxLength: 22, nodes: NODES_PER_AXIS, first: false });
    if (r.moves === null) r = solve(cube, { maxLength: 22, first: true });
    if (r.moves === null) throw new Error(`${id}: no solution on ${R.name}`);
    const moves = unrotateMoves(r.moves, R);
    if (best === null || moves.length < best.length) best = moves;
  }
  // Verify before writing: the moves must solve the scrambled cube as given.
  const solved = original.clone().apply(best).isSolved();
  if (!solved) {
    const r = solve(original, { maxLength: 22, first: true });
    if (r.moves === null || !original.clone().apply(r.moves).isSolved()) throw new Error(`${id}: no verified solution`);
    best = r.moves;
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
