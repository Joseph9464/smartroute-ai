"""Check routes independently of the solvers that produced them."""

from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass


@dataclass(frozen=True)
class RouteCheck:
    """Unserved node indices and constraint violations."""

    missing: tuple[int, ...]
    violations: tuple[str, ...]

    @property
    def feasible(self) -> bool:
        return not self.missing and not self.violations


def validate_routes(
    routes: Sequence[Sequence[int]],
    demands: Sequence[int],
    capacity: int,
    fleet_size: int,
) -> RouteCheck:
    """Audit depot-based capacitated routes with node zero as depot."""
    errors = []
    visits: Counter[int] = Counter()
    if len(routes) > fleet_size:
        errors.append("fleet_size")
    for route in routes:
        if len(route) < 2 or route[0] != 0 or route[-1] != 0:
            errors.append("depot")
            continue
        customers = route[1:-1]
        if any(not 0 < node < len(demands) for node in customers):
            errors.append("invalid_customer")
            continue
        visits.update(customers)
        if sum(demands[node] for node in customers) > capacity:
            errors.append("capacity")
    if any(count > 1 for count in visits.values()):
        errors.append("duplicate_visit")
    return RouteCheck(
        tuple(sorted(set(range(1, len(demands))) - visits.keys())),
        tuple(dict.fromkeys(errors)),
    )
