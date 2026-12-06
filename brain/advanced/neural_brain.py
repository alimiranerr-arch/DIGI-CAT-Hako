"""DIGI-CAT v0.2: basit LIF (Leaky Integrate-and-Fire) karar ağı.

Bu, biyolojik bir kedi beyninin modeli değildir. Dört davranış nüfusundan
oluşan, açıklanabilir ve deterministik bir oyuncak sinir ağıdır.
"""
from __future__ import annotations

from dataclasses import dataclass

from brain.advanced.brain import Brain
from digicat.intent import Intent
from digicat.perception import Observation
from digicat.world import ObjectKind


@dataclass
class LIFNeuron:
    """Boyutsuz bir LIF nöronu; SI birimleriyle biyofiziksel model değildir."""
    threshold: float = 1.0
    tau: float = 0.04
    reset: float = 0.0
    voltage: float = 0.0

    def step(self, current: float, dt: float) -> bool:
        self.voltage += (-(self.voltage - self.reset) + current) * (dt / self.tau)
        if self.voltage >= self.threshold:
            self.voltage = self.reset
            return True
        return False


class LIFBrain(Brain):
    """Dört çıktı nüfuslu küçük LIF ağı.

    Girdiler: açlık, enerji, merak, stres ve yakındaki mama/oyuncak/dinlenme.
    Çıktılar: EAT, PLAY, REST, EXPLORE. Ağırlıklar v0.2'de sabittir;
    çevrimiçi öğrenme henüz uygulanmamıştır.
    """
    DT = 0.01
    DURATION = 0.5
    POPULATION_SIZE = 8

    def __init__(self) -> None:
        self.populations = {
            intent: [LIFNeuron(threshold=0.82 + i * 0.035) for i in range(self.POPULATION_SIZE)]
            for intent in (Intent.EAT, Intent.PLAY, Intent.REST, Intent.EXPLORE)
        }
        self.last_activity: dict[str, int] = {}
        self.last_inputs: dict[str, float] = {}

    def _encode(self, obs: Observation) -> dict[str, float]:
        s = obs.state
        return {
            "hunger": s["hunger"],
            "energy": s["energy"],
            "curiosity": s["curiosity"],
            "stress": s["stress"],
            "food": float(obs.nearest(ObjectKind.FOOD) is not None),
            "toy": float(obs.nearest(ObjectKind.TOY) is not None),
            "rest": float(obs.nearest(ObjectKind.REST) is not None),
        }

    def _currents(self, x: dict[str, float]) -> dict[Intent, float]:
        # Ağırlıklar el ile belirlenmiş başlangıç parametreleridir.
        return {
            Intent.EAT: 0.08 + 1.15*x["hunger"] + 0.75*x["food"],
            Intent.PLAY: 0.05 + 0.85*x["curiosity"] + 0.35*x["energy"] + 0.65*x["toy"],
            Intent.REST: 0.08 + 0.95*(1.0-x["energy"]) + 0.30*x["stress"] + 0.45*x["rest"],
            Intent.EXPLORE: 0.18 + 0.55*x["curiosity"] + 0.35*x["hunger"]*(1.0-x["food"]),
        }

    def decide(self, obs: Observation) -> Intent:
        inputs = self._encode(obs)
        currents = self._currents(inputs)
        counts = {intent: 0 for intent in self.populations}
        steps = round(self.DURATION / self.DT)
        for _ in range(steps):
            for intent, neurons in self.populations.items():
                current = currents[intent]
                for neuron in neurons:
                    if neuron.step(current, self.DT):
                        counts[intent] += 1

        self.last_inputs = inputs
        self.last_activity = {intent.value: count for intent, count in counts.items()}
        # Spike sayısı birincil çıktı; eşitlikte ortalama akım deterministik bağ çözer.
        return max(self.populations, key=lambda intent: (counts[intent], currents[intent]))
