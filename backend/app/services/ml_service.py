"""Train and serve travel-time regressors with isolated model selection."""

import os
from pathlib import Path
from time import perf_counter

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import OneHotEncoder

from app.schemas.prediction import (
    MultiModelTrainingResponse,
    PredictionRequest,
    TrainingMetrics,
)

BASE_DIR = Path(__file__).resolve().parents[2]
IS_VERCEL = os.environ.get("VERCEL") == "1"
MODEL_DIR = Path("/tmp/models") if IS_VERCEL else BASE_DIR / "models"
DATA_DIR = Path("/tmp/data") if IS_VERCEL else BASE_DIR / "data"
MODEL_PATH = MODEL_DIR / "best_model.joblib"
FALLBACK_MODEL_PATH = BASE_DIR / "models" / "best_model.joblib"
OLD_FALLBACK_MODEL_PATH = BASE_DIR / "models" / "trained_model.joblib"
CATEGORIES = ["traffic_level", "weather"]
FEATURES = ["distance", "hour", "day_of_week", *CATEGORIES]
TRAFFIC_MAP = {"Low": 0, "Medium": 1, "High": 2}
WEATHER_MAP = {"Sunny": 0, "Cloudy": 1, "Rainy": 2}
_cached_model = None


def _predictions(model, features: pd.DataFrame) -> np.ndarray:
    predictions = np.asarray(model.predict(features), dtype=float)
    fallback = features["distance"].to_numpy(dtype=float) * 1.5
    return np.where(
        np.isfinite(predictions) & (predictions >= 0), predictions, fallback
    )


def _metrics(name, model, features, target, training_time) -> TrainingMetrics:
    started = perf_counter()
    preds = _predictions(model, features)
    return TrainingMetrics(
        model_name=name,
        mae=mean_absolute_error(target, preds),
        rmse=float(np.sqrt(mean_squared_error(target, preds))),
        r2=r2_score(target, preds),
        training_time=training_time,
        inference_time=perf_counter() - started,
    )


def train_model(*, seed: int = 42) -> MultiModelTrainingResponse:
    data_path = DATA_DIR / "synthetic_data.csv"
    if not data_path.exists():
        data_path = BASE_DIR / "data" / "synthetic_data.csv"
    if not data_path.exists():
        raise FileNotFoundError("Data file not found. Generate synthetic data first.")
    best_model, metrics = fit_models(pd.read_csv(data_path), seed=seed)
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(best_model, MODEL_PATH)
    global _cached_model
    _cached_model = best_model
    return metrics


def fit_models(
    data: pd.DataFrame, *, seed: int = 42
) -> tuple[Pipeline, MultiModelTrainingResponse]:
    if len(data) < 10:
        raise ValueError(
            "At least ten delivery records are required for train/validation/test."
        )

    development, test = train_test_split(data, test_size=0.2, random_state=seed)
    train, validation = train_test_split(development, test_size=0.25, random_state=seed)
    target = "historical_travel_time"
    candidates = {
        "Linear Regression": LinearRegression(),
        "Random Forest": RandomForestRegressor(n_estimators=100, random_state=seed),
        "Gradient Boosting": GradientBoostingRegressor(
            n_estimators=100, random_state=seed
        ),
    }
    models, results = {}, []
    for name, estimator in candidates.items():
        encoding = ColumnTransformer(
            [
                (
                    "categorical",
                    OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                    CATEGORIES,
                )
            ],
            remainder="passthrough",
        )
        model = make_pipeline(encoding, estimator)
        started = perf_counter()
        model.fit(train[FEATURES], train[target])
        results.append(
            _metrics(
                name,
                model,
                validation[FEATURES],
                validation[target],
                perf_counter() - started,
            )
        )
        models[name] = model

    best_name = min(results, key=lambda result: result.rmse).model_name
    best_model = models[best_name]
    started = perf_counter()
    best_model.fit(development[FEATURES], development[target])
    final = _metrics(
        best_name,
        best_model,
        test[FEATURES],
        test[target],
        perf_counter() - started,
    )
    return best_model, MultiModelTrainingResponse(
        models=results, best_model=best_name, test_metrics=final
    )


def get_model():
    global _cached_model
    if _cached_model is None:
        for path in (MODEL_PATH, FALLBACK_MODEL_PATH, OLD_FALLBACK_MODEL_PATH):
            if path.exists():
                _cached_model = joblib.load(path)
                break
        else:
            raise FileNotFoundError("Model not trained yet.")
    return _cached_model


def predict_travel_time(req: PredictionRequest) -> float:
    return predict_travel_times_bulk([req])[0]


def predict_travel_times_bulk(
    reqs: list[PredictionRequest], *, model=None
) -> list[float]:
    if not reqs:
        return []
    if model is None:
        model = get_model()
    features = pd.DataFrame([req.model_dump() for req in reqs], columns=FEATURES)
    if not isinstance(model, Pipeline):
        # Older model artifacts used numeric codes.
        features["traffic_level"] = features["traffic_level"].map(TRAFFIC_MAP).fillna(1)
        features["weather"] = features["weather"].map(WEATHER_MAP).fillna(0)
    return _predictions(model, features).tolist()
