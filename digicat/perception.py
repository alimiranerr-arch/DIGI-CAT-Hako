"""Algı katmanı: kedi dünyayı yalnızca görüş yarıçapı içinden 'görür'.

Karar modülleri World'e doğrudan değil, Observation'a bağlıdır; böylece
ileride sensör gürültüsü, sinir ağı girdisi vb. buraya eklenebilir.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

from .cat import Cat
from .intent import Intent
from .world import ObjectKind, World


@dataclass(frozen=True)
class Percept:
    obj_id: int
    kind: ObjectKind
    x: float
    y: float
    distance: float


@dataclass(frozen=True)
class Observation:
    position: tuple[float, float]
    state: dict[str, float]
    percepts: tuple[Percept, ...]
    current_intent: Intent | None = None

    def nearest(self, kind: ObjectKind) -> Percept | None:
        candidates = [p for p in self.percepts if p.kind == kind]
        return min(candidates, key=lambda p: p.distance) if candidates else None


def perceive(cat: Cat, world: World, radius: float,
             current_intent: Intent | None = None) -> Observation:
    percepts = tuple(
        Percept(o.id, o.kind, o.x, o.y, math.hypot(o.x - cat.x, o.y - cat.y))
        for o in world.within(cat.x, cat.y, radius)
    )
    return Observation((cat.x, cat.y), cat.state.snapshot(), percepts, current_intent)
