[![Bounty](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![Rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/murphylaw3143/rubiks-cube-solver-20261206/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![Reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/murphylaw3143/rubiks-cube-solver-20261206/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)

# Rubik's Cube solver

A deterministic Kociemba two-phase solver for make.fun's
[Build the best Rubik's Cube solver, 6 December 2026](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
bounty ($150 USDC).

The house baseline takes the first solution of at most 22 moves. This entry
searches for shorter ones: it solves every cube on three axes (U/D, R/L, F/B
as the phase-1 axis, via whole-cube rotations), keeps the shortest solution,
then keeps trying one move shorter until no axis finds one within the node
budget or 18 moves is reached. The search counts nodes, never the clock, so
two executions write the same bytes. Practice score 687,710 on the kit's
practice set, against the house baseline's 585,405.

## Run

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` at the repository root reads `/input/<id>/cube.txt` and writes
`/output/<id>/solution.txt` for each instance.

## Files

- `main.ts` — the driver: three-axis search, node-budgeted improvement ladder.
- `rotate.mjs` — whole-cube rotations (axis changes for the two-phase search).
- `twophase.mjs`, `cube.mjs` — the two-phase engine and cube model from the
  competition kit (MIT, derived from cubejs 1.3.2; see `NOTICE`).
- `LICENSE`, `NOTICE` — MIT licence and upstream attribution.
