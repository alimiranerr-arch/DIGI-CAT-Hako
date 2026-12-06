"""DIGI-CAT Etap 2: açıklanabilir, işlevsel dijital kedi beyni prototipi.

Bu model gerçek kedi connectome'unun birebir kopyası değildir. Bilinen
işlevsel sistemlerden esinlenen, LIF nüfusları, homeostatik dürtüler,
ilişkisel hafıza, ödül-modülasyonlu plastisite ve uyku pekiştirmesi içeren
araştırma amaçlı bir hesaplamalı modeldir.
"""
from __future__ import annotations

from dataclasses import dataclass
import json
import os
import random
from typing import Any

from digicat.intent import Intent
from digicat.perception import Observation
from digicat.world import ObjectKind

REGIONS = (
    "visual_cortex", "auditory_cortex", "somatosensory_cortex",
    "olfactory_bulb", "hippocampus", "amygdala", "hypothalamus",
    "prefrontal_cortex", "basal_ganglia", "motor_cortex", "brainstem",
    "sleep_system",
)

# Directed, normalized functional links. These are a transparent prototype
# graph, not measured feline anatomical connection strengths.
CONNECTOME = {
    "visual_cortex": {"hippocampus": .42, "amygdala": .18, "prefrontal_cortex": .24},
    "auditory_cortex": {"amygdala": .30, "hippocampus": .35, "prefrontal_cortex": .22},
    "somatosensory_cortex": {"motor_cortex": .45, "hippocampus": .20, "amygdala": .16},
    "olfactory_bulb": {"hippocampus": .40, "hypothalamus": .28, "amygdala": .22},
    "hippocampus": {"prefrontal_cortex": .36, "amygdala": .20},
    "amygdala": {"hypothalamus": .34, "brainstem": .25, "prefrontal_cortex": .20},
    "hypothalamus": {"brainstem": .34, "basal_ganglia": .30, "sleep_system": .20},
    "prefrontal_cortex": {"basal_ganglia": .42, "motor_cortex": .22},
    "basal_ganglia": {"motor_cortex": .50, "brainstem": .20},
    "motor_cortex": {"somatosensory_cortex": .18},
    "brainstem": {"sleep_system": .15},
    "sleep_system": {"hippocampus": .25, "prefrontal_cortex": .12},
}

@dataclass
class LIFCell:
    voltage: float = 0.0
    threshold: float = 1.0
    tau: float = .035
    refractory: float = 0.0

    def step(self, current: float, dt: float) -> bool:
        self.refractory = max(0.0, self.refractory - dt)
        if self.refractory > 0:
            return False
        self.voltage += (-self.voltage + max(0.0, current)) * dt / self.tau
        if self.voltage >= self.threshold:
            self.voltage = 0.0
            self.refractory = .025
            return True
        return False

@dataclass
class BrainState:
    hunger: float = .28
    thirst: float = .18
    energy: float = .82
    curiosity: float = .55
    stress: float = .10
    comfort: float = .72
    social_need: float = .35
    sleep_pressure: float = .12

    def clamp(self) -> None:
        for key in self.__dataclass_fields__:
            setattr(self, key, max(0.0, min(1.0, getattr(self, key))))

    def as_dict(self) -> dict[str, float]:
        return {k: float(getattr(self, k)) for k in self.__dataclass_fields__}

class CognitiveBrain:
    """Çok bölgeli, LIF + homeostaz + hafıza + pekiştirmeli öğrenme modeli."""

    ACTIONS = (Intent.EAT, Intent.PLAY, Intent.REST, Intent.EXPLORE)
    DT = .01

    def __init__(self, seed: int = 17, neurons_per_action: int = 16, state_path: str | None = None) -> None:
        self.rng = random.Random(seed)
        self.state = BrainState()
        self.regions = {name: 0.0 for name in REGIONS}
        self.connections = {src: dict(dst) for src, dst in CONNECTOME.items()}
        self.populations = {
            action: [LIFCell(threshold=.88 + i * .012) for i in range(neurons_per_action)]
            for action in self.ACTIONS
        }
        self.weights = {a.value: {f: self._initial_weight(a, f) for f in self.FEATURES}
                        for a in self.ACTIONS}
        self.values = {a.value: 0.0 for a in self.ACTIONS}
        # Slowly adapting temperament traits (0..1), not fixed labels.
        self.personality = {"playful": .50, "curious": .55, "calm": .50, "cautious": .25}
        self.personality_rate = .015
        # Context-specific habits grow with repeated rewarding outcomes.
        self.habits: dict[str, float] = {}
        self.habit_rate = .12
        self.short_term: list[dict[str, Any]] = []
        self.long_term: list[dict[str, Any]] = []
        self.last_features: dict[str, float] = {}
        # Keep the feature trace belonging to the action episode that is
        # currently running. Simulation closes an old episode immediately
        # after asking for the next action, so retain the old trace by action.
        self.active_trace: tuple[str, dict[str, float]] | None = None
        self.pending_traces: dict[str, dict[str, float]] = {}
        self.last_spikes: dict[str, int] = {}
        self.last_action: Intent | None = None
        self.last_reward = 0.0
        self.last_prediction_error = 0.0
        # Sensory buffers retain brief stimuli and decay over time instead of
        # being overwritten by the next decision cycle.
        self.sensory_inputs = {
            "visual_cortex": 0.0,
            "auditory_cortex": 0.0,
            "somatosensory_cortex": 0.0,
            "olfactory_bulb": 0.0,
        }
        self.learning_rate = .035
        self.consolidations = 0
        self.state_path = state_path
        self.load_error: str | None = None
        if self.state_path:
            self.load_state()

    FEATURES = ("hunger", "thirst", "low_energy", "curiosity", "stress",
                "food_visible", "toy_visible", "rest_visible", "novelty", "social", "sleep_pressure")

    @staticmethod
    def _initial_weight(action: Intent, feature: str) -> float:
        table = {
            Intent.EAT: {"hunger": .90, "thirst": .55, "food_visible": .85},
            Intent.PLAY: {"curiosity": .65, "toy_visible": .80, "low_energy": -.30, "stress": -.22},
            Intent.REST: {"low_energy": .90, "stress": .35, "rest_visible": .55, "sleep_pressure": .5},
            Intent.EXPLORE: {"curiosity": .70, "novelty": .55, "low_energy": -.20},
        }
        return table.get(action, {}).get(feature, .04)

    def _encode(self, obs: Observation) -> dict[str, float]:
        s = obs.state
        seen = {k: obs.nearest(k) is not None for k in ObjectKind}
        features = {
            "hunger": self.state.hunger if "hunger" not in s else float(s["hunger"]),
            "thirst": self.state.thirst,
            "low_energy": 1.0 - float(s.get("energy", self.state.energy)),
            "curiosity": float(s.get("curiosity", self.state.curiosity)),
            "stress": float(s.get("stress", self.state.stress)),
            "food_visible": float(seen[ObjectKind.FOOD]),
            "toy_visible": float(seen[ObjectKind.TOY]),
            "rest_visible": float(seen[ObjectKind.REST]),
            "novelty": min(1.0, len(obs.percepts) / 5.0),
            "social": self.state.social_need,
            "sleep_pressure": self.state.sleep_pressure,
        }
        return {k: max(0.0, min(1.0, v)) for k, v in features.items()}

    def _propagate_regions(self, f: dict[str, float]) -> None:
        sensory = {
            "visual_cortex": max(f["food_visible"], f["toy_visible"], f["rest_visible"], f["novelty"], self.sensory_inputs["visual_cortex"]),
            "auditory_cortex": max(self.regions["auditory_cortex"] * .82, self.sensory_inputs["auditory_cortex"]),
            "somatosensory_cortex": max(self.regions["somatosensory_cortex"] * .82, self.sensory_inputs["somatosensory_cortex"]),
            "olfactory_bulb": max(f["food_visible"] * .75, self.sensory_inputs["olfactory_bulb"]),
            "hippocampus": self.regions["hippocampus"] * .88,
            "amygdala": max(f["stress"], f["novelty"] * .35),
            "hypothalamus": max(f["hunger"], f["thirst"], f["low_energy"]),
            "prefrontal_cortex": f["curiosity"] * .45,
            "basal_ganglia": .1,
            "motor_cortex": .05,
            "brainstem": max(f["stress"] * .25, f["low_energy"] * .3),
            "sleep_system": max(self.state.sleep_pressure, f["low_energy"] * .55),
        }
        next_values = dict(sensory)
        for src, links in self.connections.items():
            for dst, weight in links.items():
                next_values[dst] = next_values.get(dst, 0.0) + self.regions[src] * weight * .18
        self.regions = {k: max(0.0, min(1.0, v)) for k, v in next_values.items()}
        for key in self.sensory_inputs:
            self.sensory_inputs[key] *= .72

    def _context_key(self, f: dict[str, float]) -> str:
        # Coarse bins allow generalization rather than memorizing exact floats.
        return "|".join(str(min(3, int(v * 4))) for v in
                        (f["hunger"], f["low_energy"], f["curiosity"],
                         f["stress"], f["food_visible"], f["toy_visible"]))

    def _recall_value(self, features: dict[str, float], action: str) -> float:
        """Benzer anıları, özellik yakınlığına göre ağırlıklı olarak geri çağır."""
        context = self._context_key(features)
        candidates: list[tuple[float, float]] = []
        for memory in self.long_term:
            if memory.get("action") != action:
                continue
            stored = memory.get("features")
            if isinstance(stored, dict) and stored:
                keys = [key for key in features if key in stored]
                if not keys:
                    continue
                distance = sum(abs(features[key] - float(stored[key])) for key in keys) / len(keys)
                similarity = max(0.0, 1.0 - distance)
            else:
                similarity = 1.0 if memory.get("context") == context else 0.0
            if similarity >= .35:
                candidates.append((similarity, float(memory.get("value", 0.0))))
        if not candidates:
            return 0.0
        candidates.sort(key=lambda item: item[0], reverse=True)
        nearest = candidates[:8]
        total = sum(similarity ** 2 for similarity, _ in nearest)
        return sum((similarity ** 2) * value for similarity, value in nearest) / total

    def _recall_emotion(self, features: dict[str, float], action: str) -> float:
        """Benzer deneyimlerin olumlu/olumsuz duygusal izini geri çağır."""
        context = self._context_key(features)
        candidates: list[tuple[float, float]] = []
        for memory in self.long_term:
            if memory.get("action") != action:
                continue
            stored = memory.get("features")
            if isinstance(stored, dict) and stored:
                keys = [key for key in features if key in stored]
                if not keys:
                    continue
                distance = sum(abs(features[key] - float(stored[key])) for key in keys) / len(keys)
                similarity = max(0.0, 1.0 - distance)
            else:
                similarity = 1.0 if memory.get("context") == context else 0.0
            if similarity >= .35:
                emotion = float(memory.get("emotion", memory.get("value", 0.0)))
                candidates.append((similarity, max(-1.0, min(1.0, emotion))))
        if not candidates:
            return 0.0
        nearest = sorted(candidates, key=lambda item: item[0], reverse=True)[:8]
        total = sum(similarity ** 2 for similarity, _ in nearest)
        return sum((similarity ** 2) * emotion for similarity, emotion in nearest) / total

    def _habit_key(self, features: dict[str, float], action: str) -> str:
        return action + "|" + self._context_key(features)

    def _habit_bias(self, features: dict[str, float], action: str) -> float:
        """Yakın bağlamlardaki alışkanlıkları da benzerlik oranında kullan."""
        current = [min(3, int(features[key] * 4)) for key in
                   ("hunger", "low_energy", "curiosity", "stress",
                    "food_visible", "toy_visible")]
        candidates: list[tuple[float, float]] = []
        for key, strength in self.habits.items():
            parts = key.split("|")
            if len(parts) != 7 or parts[0] != action:
                continue
            try:
                stored = [int(value) for value in parts[1:]]
            except ValueError:
                continue
            if any(value < 0 or value > 3 for value in stored):
                continue
            distance = sum(abs(a - b) for a, b in zip(current, stored)) / 18.0
            similarity = max(0.0, 1.0 - distance)
            if similarity >= .55 and strength > 0:
                candidates.append((similarity, strength))
        nearest = sorted(candidates, key=lambda item: item[0], reverse=True)[:12]
        total = sum(similarity ** 2 for similarity, _ in nearest)
        recalled = (sum(similarity ** 2 * strength for similarity, strength in nearest) / total
                    if total else 0.0)
        return .18 * recalled * (nearest[0][0] if nearest else 0.0)

    def _update_habit(self, features: dict[str, float], action: str, reward: float) -> None:
        key = self._habit_key(features, action)
        old = self.habits.get(key, 0.0)
        self.habits[key] = max(0.0, min(1.0, old + self.habit_rate * reward))
        if len(self.habits) > 256:
            weakest = min(self.habits, key=self.habits.get)
            del self.habits[weakest]

    def _personality_bias(self, action: str):
        p = self.personality
        biases = {
            Intent.PLAY.value: (p["playful"] - .5) * .22 - p["cautious"] * .04,
            Intent.EXPLORE.value: (p["curious"] - .5) * .22 - p["cautious"] * .06,
            Intent.REST.value: (p["calm"] - .5) * .16 + p["cautious"] * .025,
            Intent.EAT.value: 0.0,
        }
        return biases.get(action, 0.0)

    def _adapt_personality(self, action: str, reward: float) -> None:
        """Davranışların sonuçlarına göre mizacı küçük adımlarla güncelle."""
        rate = self.personality_rate
        if action == Intent.PLAY.value:
            self.personality["playful"] += rate * reward
        elif action == Intent.EXPLORE.value:
            self.personality["curious"] += rate * reward
        elif action == Intent.REST.value:
            self.personality["calm"] += rate * reward
        self.personality["cautious"] += rate * (-reward)
        for trait in self.personality:
            self.personality[trait] = max(0.0, min(1.0, self.personality[trait]))

    def decide(self, obs: Observation) -> Intent:
        self.update_homeostasis(.5)
        f = self._encode(obs)
        self.last_features = f
        self._propagate_regions(f)
        currents: dict[Intent, float] = {}
        for action in self.ACTIONS:
            learned = self.values[action.value]
            associative = sum(self.weights[action.value][k] * v for k, v in f.items())
            remembered = self._recall_value(f, action.value)
            emotional = self._recall_emotion(f, action.value)
            currents[action] = max(0.0, .12 + associative + .18 * learned + .22 * remembered + .10 * emotional + self._personality_bias(action.value) + self._habit_bias(f, action.value))
        spikes = {a: 0 for a in self.ACTIONS}
        for _ in range(50):
            for action, cells in self.populations.items():
                for cell in cells:
                    if cell.step(currents[action], self.DT):
                        spikes[action] += 1
        self.last_spikes = {a.value: n for a, n in spikes.items()}
        # Basal ganglia competition: spike activity with utility tie-break.
        chosen = max(self.ACTIONS, key=lambda a: (spikes[a], currents[a]))
        # Preserve the previous action's sensory context before replacing it.
        # The simulation may close that previous episode just after this call.
        if self.active_trace is not None:
            old_action, old_features = self.active_trace
            self.pending_traces[old_action] = dict(old_features)
        self.active_trace = (chosen.value, dict(f))
        self.last_action = chosen
        self.regions["basal_ganglia"] = min(1.0, spikes[chosen] / max(1, len(self.populations[chosen]) * 5))
        self.regions["motor_cortex"] = min(1.0, currents[chosen] / 2.5)
        self.short_term.append({"context": self._context_key(f), "features": f,
                                "action": chosen.value, "time": len(self.short_term)})
        self.short_term = self.short_term[-128:]
        return chosen

    def learn(self, experience: Any) -> None:
        """Ödül-modülasyonlu iz-plastisitesi: iyi sonuç veren bağları güçlendir."""
        action = str(experience.intent)
        if action not in self.weights:
            return
        reward = max(-1.0, min(1.0, float(experience.reward)))
        self.last_reward = reward
        # Dopamine-like reward prediction error: learn what was better or
        # worse than expected, rather than reinforcing every positive outcome.
        prediction = self.values[action]
        prediction_error = max(-1.0, min(1.0, reward - prediction))
        self.last_prediction_error = prediction_error
        self._adapt_personality(action, prediction_error)
        # Prefer the trace captured when this action episode was active.
        # Falling back to last_features keeps the standalone learn() API useful.
        features = self.pending_traces.pop(action, None) or self.last_features or {}
        self._update_habit(features, action, prediction_error)
        for name, value in features.items():
            old = self.weights[action].get(name, 0.0)
            delta = self.learning_rate * prediction_error * value
            self.weights[action][name] = max(-1.0, min(1.5, old + delta))
        self.values[action] = max(-1.0, min(1.0, prediction + .08 * prediction_error))
        record = {"context": self._context_key(features) if features else "",
                  "action": action, "value": reward, "emotion": reward,
                  "emotional_arousal": abs(reward), "features": dict(features)}
        self.long_term.append(record)
        self.long_term = self.long_term[-512:]

    def stimulate(self, channel: str, intensity: float = .5) -> None:
        """Deney düzeneğinde ses/dokunma/koku gibi duyusal uyaran ekler."""
        v = max(0.0, min(1.0, intensity))
        target = {"visual": "visual_cortex", "sound": "auditory_cortex",
                  "touch": "somatosensory_cortex", "smell": "olfactory_bulb"}.get(channel)
        if target:
            self.sensory_inputs[target] = min(1.0, self.sensory_inputs[target] + v)
            self.regions[target] = min(1.0, self.regions[target] + v)

    def update_homeostasis(self, dt: float, active: bool = True, sleeping: bool = False) -> None:
        if not active:
            return
        self.state.hunger = min(1.0, self.state.hunger + .0018 * dt)
        self.state.thirst = min(1.0, self.state.thirst + .0024 * dt)
        self.state.energy = max(0.0, self.state.energy - (.0008 if not sleeping else -.004) * dt)
        self.state.curiosity = min(1.0, self.state.curiosity + .001 * dt)
        self.state.sleep_pressure = min(1.0, self.state.sleep_pressure + .0012 * dt)
        if sleeping:
            self.state.stress = max(0.0, self.state.stress - .006 * dt)
            self.state.sleep_pressure = max(0.0, self.state.sleep_pressure - .01 * dt)
        self.state.clamp()

    def consolidate_sleep(self, replay_count: int = 24) -> int:
        """Kısa süreli izleri tekrar oynatıp daha kalıcı anı ağına aktar."""
        if not self.short_term:
            return 0
        selected = self.short_term[-max(1, replay_count):]
        for item in selected:
            self.long_term.append({**item, "value": self.values.get(item["action"], 0.0),
                                   "consolidated": True, "emotion": item.get("emotion", item.get("value", 0.0)),
                                   "emotional_arousal": item.get("emotional_arousal", abs(item.get("value", 0.0)))})
        self.long_term = self.long_term[-512:]
        self.consolidations += 1
        # Slow synaptic homeostasis: gently prevent unbounded potentiation.
        for action_weights in self.weights.values():
            for key, value in action_weights.items():
                action_weights[key] = value * .999
        return len(selected)

    def save_state(self) -> None:
        """Öğrenilmiş ağırlıkları ve uzun süreli izleri sürümlü JSON'a kaydet."""
        if not self.state_path:
            return
        data = {"version": 1, "weights": self.weights, "values": self.values,
                "long_term": self.long_term[-512:], "consolidations": self.consolidations,
                "personality": dict(self.personality), "habits": dict(self.habits)}
        temp = self.state_path + ".tmp"
        with open(temp, "w", encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False)
        os.replace(temp, self.state_path)

    def load_state(self) -> None:
        if not self.state_path or not os.path.exists(self.state_path):
            return
        try:
            with open(self.state_path, encoding="utf-8") as handle:
                data = json.load(handle)
            if data.get("version") != 1:
                raise ValueError("desteklenmeyen beyin durumu sürümü")
            for action in self.ACTIONS:
                key = action.value
                if key in data.get("weights", {}):
                    for feature in self.FEATURES:
                        value = float(data["weights"][key].get(feature, self.weights[key][feature]))
                        self.weights[key][feature] = max(-1.0, min(1.5, value))
                    self.values[key] = max(-1.0, min(1.0, float(data.get("values", {}).get(key, 0.0))))
            self.long_term = list(data.get("long_term", []))[-512:]
            self.consolidations = max(0, int(data.get("consolidations", 0)))
            for trait in self.personality:
                if trait in data.get("personality", {}):
                    self.personality[trait] = max(0.0, min(1.0, float(data["personality"][trait])))
            self.habits = {str(k): max(0.0, min(1.0, float(v)))
                           for k, v in data.get("habits", {}).items() if isinstance(v, (int, float))} 
            self.habits = dict(sorted(self.habits.items(), key=lambda item: item[1], reverse=True)[:256])
        except (OSError, ValueError, TypeError, KeyError) as exc:
            self.load_error = str(exc)
            try:
                os.replace(self.state_path, self.state_path + ".corrupt")
            except OSError:
                pass

    def snapshot(self) -> dict[str, Any]:
        return {
            "regions": dict(self.regions),
            "spikes": dict(self.last_spikes),
            "weights": {a: dict(w) for a, w in self.weights.items()},
            "state": self.state.as_dict(),
            "memories": len(self.long_term),
            "short_term_traces": len(self.short_term),
            "consolidations": self.consolidations,
            "last_action": self.last_action.value if self.last_action else None,
            "last_reward": self.last_reward,
            "last_prediction_error": self.last_prediction_error,
            "positive_memories": sum(1 for m in self.long_term if float(m.get("emotion", m.get("value", 0.0))) > .1),
            "negative_memories": sum(1 for m in self.long_term if float(m.get("emotion", m.get("value", 0.0))) < -.1),
            "personality": dict(self.personality),
            "habits": len(self.habits),
        }
