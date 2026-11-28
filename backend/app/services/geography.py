"""Great-circle distances for geographic coordinates."""

from math import asin, cos, radians, sin, sqrt


def haversine_km(lat_a: float, lon_a: float, lat_b: float, lon_b: float) -> float:
    """Return the great-circle distance in kilometers, excluding road geometry."""
    phi_a, phi_b = radians(lat_a), radians(lat_b)
    half_lat = (phi_b - phi_a) / 2
    half_lon = radians(lon_b - lon_a) / 2
    square = sin(half_lat) ** 2 + cos(phi_a) * cos(phi_b) * sin(half_lon) ** 2
    return 6371.0088 * 2 * asin(sqrt(min(1, max(0, square))))
