# SmartRoute AI 2.0 roadmap

| Phase | Priority | Validation gate |
| --- | --- | --- |
| 1. Audit and corrections | Block misleading baseline gains, ML leakage, invalid arc costs and unreproducible inputs | Test partial coverage, seed repeatability, geographic distances, prediction fallback and training |
| 2. Scientific engine | Shared instances, solver results and independent validator | Check structural, cost, capacity and temporal feasibility |
| 3. Exact optimization | TSP, CVRP and VRPTW with Pyomo/HiGHS | Hand-computed optima, subtour elimination, valid LP bounds and explicit termination |
| 4. Heuristics and metaheuristics | Savings, insertion, local search and simulated annealing | Verify every accepted move and handle asymmetric arc costs |
| 5. Public benchmarks | TSPLIB, CVRPLIB and Solomon import | Verify source provenance, rounding and objective conventions before comparison |
| 6. Predict-then-optimize | Compare distance, rule-based and learned planning costs | Use shared held-out realized travel times and report prediction and decision metrics |
| 7. Web integration | Extend FastAPI and existing React interface | Preserve the existing flow, verify algorithm comparison and exports |
| 8. Final validation | CI, benchmark rerun, frontend build and Docker check | Archive measured evidence and distinguish unverified checks |
| 9. Documentation | Mathematical notes, notebooks, report and portfolio | Compile PDFs and validate all documented commands |

## Baseline audit

The existing UI generates data, fits travel-time regressors, calls OR-Tools
for a capacitated plan, and displays routes and a nearest-neighbor comparison.
The optimizer uses a fixed travel scenario and the map draws geometric
segments. Neither serves as an online traffic feed or road router.
Nearest neighbor can stop early under fleet limits. Generated coordinate
distances and paired training examples used inconsistent Euclidean
approximations and uncontrolled random streams. Model selection reused
the test split, used ordinal codes for weather, and depended on the older
scikit-learn squared-loss metric API. Existing tests cover generation and
an aggregate-capacity error, without checking route coverage or inference.


## Phase 1 verification

The existing API paths and map workflow remain in place. Baseline totals
and improvement are nullable when the baseline is incomplete. The
frontend displays the reason and suppresses the comparison. Phase 1
tests cover a four-customer case in which nearest neighbor misses one
customer while OR-Tools finds a complete plan. Tests also exercise
dataset generation, three-way ML evaluation and prediction through FastAPI.
The frontend compiles against a committed npm lockfile. Docker Compose
configuration was validated separately.
