from typing import List

from pydantic import BaseModel, Field


class PredictionRequest(BaseModel):
    distance: float = Field(ge=0, le=20100, allow_inf_nan=False)
    hour: int
    day_of_week: int
    traffic_level: str
    weather: str


class PredictionResponse(BaseModel):
    predicted_travel_time: float


class TrainingMetrics(BaseModel):
    mae: float
    rmse: float
    r2: float
    model_name: str
    training_time: float = 0.0
    inference_time: float = 0.0


class MultiModelTrainingResponse(BaseModel):
    models: List[TrainingMetrics]
    best_model: str
    test_metrics: TrainingMetrics
