import math

import pandas as pd
import pytest
from app.main import app
from app.optimization.validation import validate_routes
from app.services import dataset_service, ml_service, optimization_service
from app.services.geography import haversine_km
from fastapi.testclient import TestClient


@pytest.fixture
def api(tmp_path, monkeypatch):
    monkeypatch.setattr(dataset_service, "DATA_DIR", tmp_path)
    monkeypatch.setattr(ml_service, "DATA_DIR", tmp_path)
    monkeypatch.setattr(ml_service, "MODEL_PATH", tmp_path / "model.joblib")
    monkeypatch.setattr(ml_service, "_cached_model", None)
    return TestClient(app)


def test_reproducible_data_and_training_api(api):
    for _ in range(2):
        assert (
            api.post("/api/datasets/generate?num_customers=20&seed=17").status_code
            == 200
        )
        retrieved = api.get("/api/datasets/").json()
        if _ == 0:
            first = retrieved
        else:
            assert retrieved == first
    assert len(first["customers"]) == 21

    response = api.post("/api/ml/train")
    assert response.status_code == 200, response.text
    metrics = response.json()
    winner = min(metrics["models"], key=lambda row: row["rmse"])
    assert (
        metrics["best_model"]
        == winner["model_name"]
        == metrics["test_metrics"]["model_name"]
    )
    assert math.isfinite(metrics["test_metrics"]["rmse"])
    request = {
        "distance": 3,
        "hour": 10,
        "day_of_week": 2,
        "traffic_level": "Medium",
        "weather": "Rainy",
    }
    result = api.post("/api/ml/predict", json=request)
    assert result.status_code == 200
    assert result.json()["predicted_travel_time"] >= 0


def test_haversine_known_distance_and_invalid_predictions(monkeypatch):
    assert haversine_km(0, 0, 0, 1) == pytest.approx(111.195, abs=0.001)
    assert haversine_km(10, 20, 10, 20) == 0
    data = pd.DataFrame({"latitude": [0, 0], "longitude": [0, 1]})
    monkeypatch.setattr(
        optimization_service, "predict_travel_times_bulk", lambda _: [-1.0, math.nan]
    )
    times, distances = optimization_service.calculate_distance_matrix(data)
    assert times[0][1] == times[1][0] > 0
    assert distances[0][1] == pytest.approx(111.195, abs=0.001)


def test_independent_route_checker():
    demands = [0, 4, 4, 6, 6]
    assert validate_routes([[0, 1, 3, 0], [0, 2, 4, 0]], demands, 10, 2).feasible
    incomplete = validate_routes([[0, 1, 2, 0], [0, 3, 0]], demands, 10, 2)
    assert not incomplete.feasible
    assert incomplete.missing == (4,)
    assert (
        "duplicate_visit" in validate_routes([[0, 1, 1, 0]], demands, 10, 2).violations
    )
    assert "capacity" in validate_routes([[0, 3, 4, 0]], demands, 10, 2).violations
    assert "depot" in validate_routes([[1, 3, 0]], demands, 10, 2).violations


def test_incomplete_baseline_never_reports_improvement(api, monkeypatch):
    customers = pd.DataFrame(
        {
            "customer_id": [0, 11, 12, 13, 14],
            "latitude": [0] * 5,
            "longitude": [0, 1, 2, 3, 4],
            "demand": [0, 4, 4, 6, 6],
        }
    )
    matrix = [[abs(i - j) for j in range(5)] for i in range(5)]
    monkeypatch.setattr(optimization_service, "get_customers", lambda: customers)
    monkeypatch.setattr(
        optimization_service, "calculate_distance_matrix", lambda _: (matrix, matrix)
    )
    response = api.post(
        "/api/optimization/run",
        json={
            "number_of_vehicles": 2,
            "vehicle_capacity": 10,
            "time_limit_seconds": 1,
        },
    )
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["baseline_missing_customers"] == [14]
    assert result["baseline_time"] is None
    assert result["improvement"] is None
    assert sorted(
        point["customer_id"]
        for route in result["routes"]
        for point in route["route"][1:-1]
    ) == [11, 12, 13, 14]
