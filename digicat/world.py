"""Sanal ortam: mama, oyuncak ve dinlenme alanı nesneleri."""
from __future__ import annotations

import math
import random
from dataclasses import dataclass
from enum import Enum


class ObjectKind(str, Enum):
    FOOD = "food"
    TOY = "toy"
    REST = "rest"


@dataclass
class WorldObject:
    id: int
    kind: ObjectKind
    x: float
    y: float
    amount: float = 1.0  # yalnızca mama için anlamlı


class World:
    def __init__(self, width: int, height: int, rng: random.Random | None = None,
                 populate: bool = True) -> None:
        self.width = width
        self.height = height
        self.rng = rng or random.Random()
        self.objects: list[WorldObject] = []
        self._next_id = 0
        if populate:
            for kind, n in ((ObjectKind.FOOD, 2), (ObjectKind.TOY, 2), (ObjectKind.REST, 1)):
                for _ in range(n):
                    self.add(kind, *self.random_point())

    def random_point(self, margin: float = 40.0) -> tuple[float, float]:
        return (self.rng.uniform(margin, self.width - margin),
                self.rng.uniform(margin, self.height - margin))

    def add(self, kind: ObjectKind, x: float, y: float) -> WorldObject:
        obj = WorldObject(self._next_id, kind, x, y)
        self._next_id += 1
        self.objects.append(obj)
        return obj

    def get(self, obj_id: int) -> WorldObject | None:
        return next((o for o in self.objects if o.id == obj_id), None)

    def within(self, x: float, y: float, radius: float) -> list[WorldObject]:
        return [o for o in self.objects if math.hypot(o.x - x, o.y - y) <= radius]

    def respawn(self, obj: WorldObject) -> None:
        """Tükenen mamayı yeni bir konumda yenile."""
        obj.x, obj.y = self.random_point()
        obj.amount = 1.0
