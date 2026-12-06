"""Karar katmanı. Brain arayüzü sabit; içi değiştirilebilir.

Gelecek: aynı arayüzü uygulayan öğrenen politikalar (ör. Q-learning) veya
sinir ağı tabanlı karar modülleri eklenebilir.
"""
from __future__ import annotations

from typing import Protocol

from digicat.intent import Intent
from digicat.perception import Observation
from digicat.world import ObjectKind


class Brain(Protocol):
    def decide(self, obs: Observation) -> Intent: ...


class UtilityBrain:
    """Basit fayda (utility) tabanlı kural sistemi. Öğrenme içermez."""

    HYSTERESIS = 0.1  # niyetler arasında titremeyi azaltır

    def scores(self, obs: Observation) -> dict[Intent, float]:
        s = obs.state
        sees = {k: obs.nearest(k) is not None for k in ObjectKind}

        eat = 1.5 * s["hunger"] if sees[ObjectKind.FOOD] else 0.0
        play = s["curiosity"] * (0.5 + 0.5 * s["energy"]) if sees[ObjectKind.TOY] else 0.0
        rest = (1.4 * (1.0 - s["energy"]) + 0.4 * s["stress"]) * \
            (1.0 if sees[ObjectKind.REST] else 0.5)

        # Görmediği bir ihtiyaç varsa keşfetmeye yönelir.
        unmet = 0.0
        if not sees[ObjectKind.FOOD]:
            unmet = max(unmet, s["hunger"])
        if not sees[ObjectKind.REST]:
            unmet = max(unmet, 1.0 - s["energy"])
        explore = 0.15 + 0.6 * s["curiosity"] + 0.5 * unmet

        scores = {Intent.EAT: eat, Intent.PLAY: play, Intent.REST: rest, Intent.EXPLORE: explore}
        if obs.current_intent in scores:
            scores[obs.current_intent] += self.HYSTERESIS
        return scores

    def decide(self, obs: Observation) -> Intent:
        scores = self.scores(obs)
        return max(scores, key=scores.get)  # eşitlikte sıralama deterministik
