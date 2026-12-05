"""Kedinin iç durumu (dürtüler) ve konumu."""
from __future__ import annotations

from dataclasses import dataclass, field


def _clamp(v: float) -> float:
    return max(0.0, min(1.0, v))


@dataclass
class CatState:
    hunger: float = 0.3     # 1 = çok aç
    energy: float = 0.8     # 1 = enerjik
    curiosity: float = 0.5  # 1 = yeni uyaran arıyor
    stress: float = 0.1     # 1 = çok stresli

    def clamp(self) -> None:
        self.hunger = _clamp(self.hunger)
        self.energy = _clamp(self.energy)
        self.curiosity = _clamp(self.curiosity)
        self.stress = _clamp(self.stress)

    def snapshot(self) -> dict[str, float]:
        return {"hunger": self.hunger, "energy": self.energy,
                "curiosity": self.curiosity, "stress": self.stress}

    def wellbeing(self) -> float:
        """Skaler 'iyi olma' ölçüsü (yüksek = iyi). Ödül sinyali için temel."""
        return -(self.hunger + (1.0 - self.energy) + self.stress + 0.5 * self.curiosity)


@dataclass
class Cat:
    x: float
    y: float
    speed: float = 110.0
    state: CatState = field(default_factory=CatState)
