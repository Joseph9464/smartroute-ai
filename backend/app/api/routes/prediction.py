from fastapi import APIRouter

from app.schemas.prediction import (
    MultiModelTrainingResponse,
    PredictionRequest,
    PredictionResponse,
)
from app.services.ml_service import predict_travel_time, train_model

router = APIRouter()


@router.post("/train", response_model=MultiModelTrainingResponse)
def train():
    metrics = train_model()
    return metrics


@router.post("/predict", response_model=PredictionResponse)
def predict(req: PredictionRequest):
    time = predict_travel_time(req)
    return PredictionResponse(predicted_travel_time=time)
