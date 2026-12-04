import os
import random
from pathlib import Path

import numpy as np
import pandas as pd

from app.services.geography import haversine_km

# Manhattan bounding box approximately
MIN_LAT, MAX_LAT = 40.70, 40.85
MIN_LON, MAX_LON = -74.02, -73.93

TRAFFIC_FACTORS = {"Low": 1.0, "Medium": 1.3, "High": 1.8}
WEATHER_FACTORS = {"Sunny": 1.0, "Cloudy": 1.1, "Rainy": 1.3}

BASE_DIR = Path(__file__).resolve().parent.parent.parent
IS_VERCEL = os.environ.get("VERCEL") == "1"

DATA_DIR = Path("/tmp/data") if IS_VERCEL else BASE_DIR / "data"
FALLBACK_DATA_DIR = BASE_DIR / "data"


def build_synthetic_data(num_customers: int, *, seed: int) -> dict[str, pd.DataFrame]:
    """Generate synthetic dataset for customers and historical deliveries."""

    rng = random.Random(seed)
    noise = np.random.default_rng(seed)

    # Depot is always customer_id 0
    customers = []

    for i in range(num_customers + 1):
        lat = rng.uniform(MIN_LAT, MAX_LAT)
        lon = rng.uniform(MIN_LON, MAX_LON)
        demand = 0 if i == 0 else rng.randint(1, 20)

        customers.append(
            {
                "customer_id": i,
                "latitude": lat,
                "longitude": lon,
                "demand": demand,
            }
        )

    df_customers = pd.DataFrame(customers)

    # Generate historical deliveries for ML training
    deliveries = []
    for _ in range(num_customers * 10):  # 10 records per customer for training
        c1 = rng.choice(customers)
        c2 = rng.choice(customers)
        if c1["customer_id"] == c2["customer_id"]:
            continue

        distance_km = haversine_km(
            c1["latitude"], c1["longitude"], c2["latitude"], c2["longitude"]
        )

        hour = rng.randint(6, 22)
        day = rng.randint(0, 6)

        # Traffic depends slightly on hour
        if hour in [7, 8, 9, 16, 17, 18]:
            traffic = rng.choices(["Medium", "High"], weights=[0.4, 0.6])[0]
        else:
            traffic = rng.choices(["Low", "Medium", "High"], weights=[0.6, 0.3, 0.1])[0]

        weather = rng.choices(["Sunny", "Cloudy", "Rainy"], weights=[0.6, 0.3, 0.1])[0]

        # Base time assuming 40 km/h average speed in city
        base_time = (distance_km / 40.0) * 60.0  # in minutes

        travel_time = base_time * TRAFFIC_FACTORS[traffic] * WEATHER_FACTORS[weather]
        travel_time += noise.normal(0, 0.1 * travel_time)  # 10% noise

        deliveries.append(
            {
                "distance": distance_km,
                "hour": hour,
                "day_of_week": day,
                "traffic_level": traffic,
                "weather": weather,
                "historical_travel_time": max(1.0, travel_time),
            }
        )

    df_deliveries = pd.DataFrame(deliveries)

    return {"customers": df_customers, "deliveries": df_deliveries}


def generate_synthetic_data(
    num_customers: int = 50, filename: str = "synthetic_data.csv", *, seed: int = 42
) -> dict[str, pd.DataFrame]:
    result = build_synthetic_data(num_customers, seed=seed)
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    result["customers"].to_csv(str(DATA_DIR / "customers.csv"), index=False)
    result["deliveries"].to_csv(str(DATA_DIR / filename), index=False)

    return result


def get_customers() -> pd.DataFrame:
    path = DATA_DIR / "customers.csv"
    if path.exists():
        return pd.read_csv(str(path))
    fallback = FALLBACK_DATA_DIR / "customers.csv"
    if fallback.exists():
        return pd.read_csv(str(fallback))
    return pd.DataFrame()
