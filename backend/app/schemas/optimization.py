from typing import List

from pydantic import BaseModel, Field


class OptimizationRequest(BaseModel):
    number_of_vehicles: int = Field(gt=0)
    vehicle_capacity: int = Field(gt=0)
    objective: str = "minimize_travel_time"
    time_limit_seconds: int = Field(default=10, ge=1, le=120)


class RoutePoint(BaseModel):
    customer_id: int
    latitude: float
    longitude: float
    demand: int
    arrival_time: float


class VehicleRoute(BaseModel):
    vehicle_id: int
    route: List[RoutePoint]
    total_distance: float
    total_time: float
    total_demand: int


class OptimizationResponse(BaseModel):
    status: str
    total_distance: float
    total_predicted_time: float
    improvement: float | None
    routes: List[VehicleRoute]
    baseline_distance: float | None = None
    baseline_time: float | None = None
    baseline_missing_customers: list[int] = Field(default_factory=list)
    optimization_time: float = 0.0


class CustomerInput(BaseModel):
    customer_id: int = Field(strict=True, ge=0, le=2_147_483_647)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    demand: int = Field(strict=True, ge=0, le=1_000_000)


class WorkspaceRequest(OptimizationRequest):
    number_of_vehicles: int = Field(ge=1, le=50)
    vehicle_capacity: int = Field(ge=1, le=1_000_000)
    num_customers: int = Field(default=24, ge=1, le=150)
    seed: int = Field(default=42, ge=0, le=2_147_483_647)
    customers: list[CustomerInput] | None = Field(
        default=None, min_length=2, max_length=151
    )


class WorkspaceResponse(OptimizationResponse):
    travel_time_model: str
    customer_count: int
    distance_improvement: float | None
