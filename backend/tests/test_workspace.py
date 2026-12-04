import pytest
from app.main import app
from app.services import dataset_service, ml_service
from fastapi.testclient import TestClient

DEMO = {
    "number_of_vehicles": 3,
    "vehicle_capacity": 130,
    "num_customers": 24,
    "seed": 42,
    "time_limit_seconds": 1,
}


@pytest.fixture
def api(tmp_path, monkeypatch):
    monkeypatch.setattr(dataset_service, "DATA_DIR", tmp_path)
    monkeypatch.setattr(ml_service, "MODEL_PATH", tmp_path / "model.joblib")
    yield TestClient(app)
    assert not list(tmp_path.iterdir()), (
        "Workspace runs must leave saved data and models untouched"
    )


def test_demo_costs_and_route_coverage(api):
    response = api.post("/api/optimization/workspace", json=DEMO)
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["customer_count"] == 24
    assert 0 < len(result["routes"]) <= 3
    assert sum(route["total_distance"] for route in result["routes"]) == pytest.approx(
        result["total_distance"]
    )
    assert sum(route["total_time"] for route in result["routes"]) == pytest.approx(
        result["total_predicted_time"]
    )
    assert result["baseline_distance"] > 0
    assert result["distance_improvement"] == pytest.approx(
        100 * (1 - result["total_distance"] / result["baseline_distance"])
    )
    assert result["improvement"] == pytest.approx(
        100 * (1 - result["total_predicted_time"] / result["baseline_time"])
    )
    customers = []
    for route in result["routes"]:
        stops = route["route"]
        assert stops[0]["customer_id"] == stops[-1]["customer_id"] == 0
        assert route["total_demand"] <= DEMO["vehicle_capacity"]
        customers.extend(point["customer_id"] for point in stops[1:-1])
    assert sorted(customers) == list(range(1, 25))


def test_imports_nonconsecutive_ids_and_reorders_depot(api):
    response = api.post(
        "/api/optimization/workspace",
        json={
            **DEMO,
            "number_of_vehicles": 1,
            "customers": [
                {"customer_id": 25, "latitude": 48.8, "longitude": 2.4, "demand": 1},
                {"customer_id": 0, "latitude": 48.9, "longitude": 2.3, "demand": 0},
            ],
        },
    )
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["customer_count"] == 1
    assert [point["customer_id"] for point in result["routes"][0]["route"]] == [
        0,
        25,
        0,
    ]


def test_rejects_duplicate_ids_and_infeasible_capacity(api):
    depot = {"customer_id": 0, "latitude": 48.9, "longitude": 2.3, "demand": 0}
    duplicate = api.post(
        "/api/optimization/workspace", json={**DEMO, "customers": [depot, depot]}
    )
    assert duplicate.status_code == 422
    assert "unique customer IDs" in duplicate.json()["detail"]
    infeasible = api.post(
        "/api/optimization/workspace",
        json={**DEMO, "number_of_vehicles": 1, "vehicle_capacity": 1},
    )
    assert infeasible.status_code == 422
    assert "fleet capacity" in infeasible.json()["detail"]
