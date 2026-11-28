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
