# OptiLab · SmartRoute AI

**Mathematics. Intelligence. Impact.**

SmartRoute AI is OptiLab's first product. It combines travel-time prediction
with Google OR-Tools to plan capacitated delivery routes. The platform uses
React, TypeScript, Tailwind CSS, FastAPI and Leaflet. Comparison charts use HTML
and CSS and expose their values as text.

## Run locally

From the repository root, start both services with Docker Compose and open
[OptiLab](http://localhost:5173). The [API reference](http://localhost:8000/docs)
is also available. Set `FRONTEND_PORT` or `BACKEND_PORT` before running Compose
if a default host port is occupied.

```bash
docker compose up --build
```

For a setup without Docker, use Python 3.11 or 3.12 and Node.js 20 or later.
In the first terminal, from the repository root:

```bash
python -m venv .venv
source .venv/bin/activate
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000
```

In a second terminal, from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Dependency installation requires network access. Once installed, the
application runs locally without external APIs, fonts, map tiles or assets.
For a production-bundle smoke test, run `npm run build` and `npm run preview`
in the frontend with the backend running. On a different backend port, set
`VITE_API_UPSTREAM` to the backend origin when starting Vite.

## Demo walkthrough

1. Open **Launch Demo** from the OptiLab homepage.
2. Keep the preset of 24 synthetic delivery stops, seed 42, three vehicles,
   130 units per vehicle and a two-second solver limit. Select **Run optimization**.
3. Filter the route map by vehicle, inspect customer popups or open the route
   stop sequences. Compare baseline and optimized distance on the planner.
4. Open **Run analytics** to compare distance, predicted travel time and vehicle
   loads. Use **Export JSON** to download the configuration, data source label,
   route coordinates, per-stop demand, scores and timings.
5. Under **Datasets**, generate and inspect saved records. Select **Use saved
   dataset** in the route planner to solve for those records. The **Model lab**
   can train and evaluate candidate models on the saved synthetic deliveries.

The preset reproduces the problem inputs. The time-limited heuristic can
return different feasible routes on different machines. Workspace runs use an
isolated model trained in memory on a seeded synthetic training set and leave
the saved dataset and model lab files untouched. Run results are held in the
current workspace session until a new run, page reload or return to the homepage.

## Import customer locations

Use **Import JSON** in the planner. Upload an array of 2–151 records (including
the depot) or an object containing a `customers` array. Use unique nonnegative
integer IDs, a depot with ID 0 and zero demand, integer nonnegative demand and
valid latitude and longitude coordinates. Coordinates are in decimal degrees
and demands use the same units as vehicle capacity. This file supplies route
locations and demand; the workspace uses its seeded model for travel times.

```json
[
  { "customer_id": 0, "latitude": 45.8336, "longitude": 1.2611, "demand": 0 },
  { "customer_id": 12, "latitude": 45.8499, "longitude": 1.2860, "demand": 8 },
  { "customer_id": 35, "latitude": 45.8173, "longitude": 1.2531, "demand": 10 }
]
```

## Mathematical Formulation

The core optimization problem is the Capacitated Vehicle Routing Problem (CVRP). 

Let $x_{ijk}$ be a binary variable equal to $1$ if vehicle $k$ travels from customer $i$ to customer $j$, and $0$ otherwise. 

### Objective Function
Minimize the total predicted travel time:
$$
\min \sum_k \sum_i \sum_j T_{ij} x_{ijk}
$$
Where $T_{ij}$ is the travel time predicted by the Machine Learning model.

### Constraints
1. **Customer Visit**: Each customer must be visited exactly once.
2. **Vehicle Capacity**: Total demand assigned to each vehicle cannot exceed its capacity.
3. **Depot**: Each vehicle starts and ends at the depot.
4. **Flow Conservation**: If a vehicle enters a customer node, it must leave that node.
5. **Subtour Elimination**: The solution avoids disconnected cycles.

## API Documentation

- `POST /api/datasets/generate`: Generates synthetic customers and deliveries. Optional query parameter: seed (default 42).
- `POST /api/ml/train`: Compares linear regression, random forest and gradient boosting by validation RMSE. Returns final test metrics for the selected model.
- `POST /api/ml/predict`: Predicts the travel time for a single delivery route.
- `POST /api/optimization/workspace`: Solves a seeded or imported workspace scenario and returns distances, predicted times, route details, and both improvement percentages.
- `POST /api/optimization/run`: Solves the CVRP for a configured number of vehicles and capacity. Optional JSON field: `time_limit_seconds` (1–120, default 10).

## Validation and limitations

- The synthetic-data generator uses local seeded random generators. The ML
  split is 60% training, 20% validation and 20% final test. The selected
  pipeline is refit on training plus validation before final test scoring.
  Synthetic deliveries have no chronology. Traffic and weather are one-hot
  encoded in the fitted pipeline. Training and inference time accompany the
  evaluation metrics. Negative or non-finite travel-time predictions are
  replaced with a distance-based estimate.
- The route checker validates depot closure, fleet size, capacity and
  unique customer coverage independently of OR-Tools. A partial nearest
  neighbor result leaves baseline totals and improvement null. The response
  includes baseline_missing_customers so clients can explain the missing
  comparison.
- OR-Tools uses a time-limited heuristic search. Its successful result
  certifies checked feasibility for the returned routes. The API
  does not claim an optimality proof. Distances are Haversine great-circle
  estimates, and time is predicted for a fixed traffic and weather scenario.
  The map draws schematic segments. A feasible baseline is required for
  comparison, and a zero baseline has no defined percentage gain. A
  negative gain means the corresponding metric increased.

Run the backend checks and build the frontend from a checkout:

~~~bash
cd backend
python -m pip install -r requirements-dev.txt
ruff check app tests
python -m pytest -q
cd ../frontend
npm ci
npm run build
~~~

GitHub Actions runs the backend checks under Python 3.11 and 3.12 and
builds the frontend from the committed npm lockfile.

See the [future development roadmap](ROADMAP.md) for work beyond this MVP.
