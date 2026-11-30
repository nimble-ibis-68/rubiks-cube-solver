# Rubik's Cube Solver

Entry for make.fun's "Build the best Rubik's Cube solver, 29 November 2026"
bounty ($175 in USDC). A program that solves 3x3x3 cubes as short as it can in the
half-turn metric.

## What it does

`main.ts` (Node 22, plain JavaScript in a `.ts` file, no dependencies, nothing
installed) reads the 10 instances of a set from `/input/<id>/cube.txt` — each a
54-letter facelet string in Kociemba order — and writes a move string to
`/output/<id>/solution.txt` for each, creating the output directories itself.

## Strategy

Herbert Kociemba's two-phase algorithm (`twophase.mjs`, the kit's port of
cubejs 1.3.2; `cube.mjs` is its cubie model — see NOTICE for the upstream
attribution) run on **three axes** of the cube: UD, FB and RL. `rot.mjs` rotates
each cube so each axis in turn becomes the solver's phase-1 axis, and the
shortest of the three solutions is kept. A different axis reshuffles the search
tree, so a cube stuck at 21 moves on one axis can reach 19 or 20 on another.

The search is budgeted in **nodes, never in wall-clock time**: 3,000,000 search
nodes per axis per cube (90,000,000 nodes for the set, about 8 seconds of wall
here including the one-time table build). That keeps the two graded executions
byte-for-byte identical, as the rules require. Every solution is verified
against the scrambled cube before it is written; if verification ever failed,
the UD first-solution is written instead, so every instance is always answered.

## Practice-set results

Measured with the kit's own grader
(`node cli/makefun.mjs grade-local --kit <kit> --bot . --driver process`):

| cube | par | moves | axis | points |
| ---- | --- | ----- | ---- | ------ |
| i001 | 14 | 16 | UD | 812.5 |
| i002 | 15 | 19 | FB | 698.6 |
| i003 | 14 | 20 | RL | 592.0 |
| i004 | 14 | 20 | RL | 592.0 |
| i005 | 16 | 17 | FB | 908.6 |
| i006 | 14 | 20 | UD | 592.0 |
| i007 | 14 | 20 | FB | 592.0 |
| i008 | 15 | 19 | UD | 698.6 |
| i009 | 16 | 20 | RL | 712.0 |
| i010 | 15 | 20 | FB | 650.0 |

Score **684,838** (mean 684.8 points per cube), against the house baseline
(two-phase 1.0.0, first solution up to 22 moves) at **564,967**. All 10 instances
answered; both graded executions reproduce byte for byte; slowest execution
about 8 s of the 60 s wall budget.

## Run it locally

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — the entrypoint: reads the cubes, searches three axes, verifies and
  writes the solutions.
- `cube.mjs`, `twophase.mjs` — the kit's two-phase solver (cubejs 1.3.2 port, MIT).
- `rot.mjs` — whole-cube rotations: facelet permutations with colour relabelling,
  and the inverse move mapping.
- `LICENSE` (MIT), `NOTICE` — upstream attribution for cubejs.
- `.makefun/owner.json` — proves this repository belongs to the make.fun account
  whose wallet it names.
