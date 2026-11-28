# SmartRoute AI

**Hybrid Machine Learning and Combinatorial Optimization for Intelligent Logistics**

SmartRoute AI combines travel-time prediction with Google OR-Tools
for capacitated vehicle routing. The existing FastAPI and React workflow
generates synthetic data, trains candidate models, solves a CVRP and
displays the resulting routes on a map. This release covers the Phase 1 audit
and corrections in the roadmap.

Route costs are estimated under a fixed hour, weekday, traffic level and
weather scenario. Geographic distances are Haversine great-circle distances.
The map illustrates visit order with geographic segments.

[SmartRoute AI 2.0 roadmap](ROADMAP.md)

## Project Architecture

```text
                    ┌─────────────────────┐
                    │ Historical Data     │
                    │ (Synthetic Gen)     │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │ Machine Learning    │
                    │ Prediction Engine   │
                    │ (selected model)     │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │ Optimization Engine │
                    │ (Google OR-Tools)   │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │ Interactive Map     │
                    │ (React Leaflet)     │
                    └─────────────────────┘
```

## Features
- **Machine Learning**: Predicts travel time given geographic distance, time of day, weather, and traffic.
- **Optimization**: Solves the CVRP using a Guided Local Search metaheuristic to minimize total predicted travel time for the configured scenario.
- **Interactive UI**: A unified dashboard built with React and Tailwind CSS that allows end-to-end data generation, training, and route visualization.
- **Deployment**: Fully dockerized backend (FastAPI) and frontend (Vite).

## Installation & Running

Ensure you have Docker and Docker Compose installed. 

1. Clone or navigate to the repository.
2. Start the services using Docker:
   ```bash
   docker compose up --build
   ```
3. Access the frontend at `http://localhost:5173`.
4. Access the API documentation at `http://localhost:8000/docs`.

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
  certifies checked feasibility for the returned routes. The phase 1 API
  does not claim an optimality proof.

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
