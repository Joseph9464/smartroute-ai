import logging
from functools import lru_cache, partial

import pandas as pd
from fastapi import APIRouter, HTTPException

from app.schemas.optimization import (
    OptimizationRequest,
    OptimizationResponse,
    WorkspaceRequest,
    WorkspaceResponse,
)
from app.services.dataset_service import build_synthetic_data
from app.services.ml_service import fit_models, predict_travel_times_bulk
from app.services.optimization_service import run_optimization

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/run", response_model=OptimizationResponse)
def optimize(req: OptimizationRequest):
    try:
        response = run_optimization(req)
        return response
    except Exception as e:
        logger.exception("VRP optimization failed")
        raise HTTPException(status_code=500, detail=f"Optimization failed: {str(e)}")


@router.post("/workspace", response_model=WorkspaceResponse)
def optimize_workspace(req: WorkspaceRequest):
    try:
        if req.customers is None:
            customers = build_synthetic_data(req.num_customers, seed=req.seed)[
                "customers"
            ]
        else:
            ids = {customer.customer_id for customer in req.customers}
            depots = [
                customer for customer in req.customers if customer.customer_id == 0
            ]
            if len(ids) != len(req.customers) or not depots or depots[0].demand != 0:
                raise ValueError(
                    "Use unique customer IDs and one depot with ID 0 and zero demand."
                )
            customers = pd.DataFrame(
                [customer.model_dump() for customer in req.customers]
            ).sort_values("customer_id", kind="stable")

        model, metrics = workspace_model()
        result = run_optimization(
            req,
            customers=customers,
            predict=partial(predict_travel_times_bulk, model=model),
        )
        distance_gain = (
            100
            * (result.baseline_distance - result.total_distance)
            / result.baseline_distance
            if result.baseline_distance
            else None
        )
        return WorkspaceResponse(
            **result.model_dump(),
            travel_time_model=metrics.best_model,
            customer_count=len(customers) - 1,
            distance_improvement=distance_gain,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Workspace optimization failed")
        raise HTTPException(
            status_code=500, detail="Optimization failed. Please retry."
        ) from exc


@lru_cache(maxsize=1)
def workspace_model():
    deliveries = build_synthetic_data(40, seed=42)["deliveries"]
    return fit_models(deliveries)
