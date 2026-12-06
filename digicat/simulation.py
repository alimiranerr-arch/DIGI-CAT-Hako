"""Başsız (headless) simülasyon çekirdeği. Pygame'e bağımlı DEĞİL; test edilebilir."""
from __future__ import annotations

import math
import random

from .brain import Brain, UtilityBrain
from .cat import Cat
from .config import Config
from .intent import Intent
from .memory import Experience, MemoryStore
from .perception import perceive
from .world import ObjectKind, World

_INTENT_KIND = {Intent.EAT: ObjectKind.FOOD, Intent.PLAY: ObjectKind.TOY, Intent.REST: ObjectKind.REST}


class Simulation:
    def __init__(self, config: Config | None = None, world: World | None = None,
                 cat: Cat | None = None, brain: Brain | None = None,
                 memory: MemoryStore | None = None) -> None:
        self.cfg = config or Config()
        self.rng = random.Random(self.cfg.seed)
        self.world = world or World(self.cfg.width, self.cfg.height, self.rng)
        self.cat = cat or Cat(self.cfg.width / 2, self.cfg.height / 2, self.cfg.cat_speed)
        self.brain: Brain = brain or UtilityBrain()
        self.memory = memory if memory is not None else MemoryStore(
            None, self.cfg.max_episodes, self.cfg.autosave_every)

        self.time = 0.0
        self.intent: Intent | None = None
        self._since_decision = 0.0
        self._wander_target: tuple[float, float] | None = None
        self._wander_age = 0.0
        self._pending: dict | None = None

    # -- ana döngü -----------------------------------------------------
    def step(self, dt: float) -> None:
        self.time += dt
        self._since_decision += dt
        if self.intent is None or self._since_decision >= self.cfg.decision_interval:
            self._decide()
        moving = self._act(dt)
        self._passive_dynamics(dt, moving)
        self.cat.state.clamp()

    def run(self, steps: int, dt: float = 1 / 30) -> None:
        for _ in range(steps):
            self.step(dt)

    def close(self) -> None:
        """Açık epizodu kapatıp hafızayı diske yaz."""
        self._close_episode()
        self.memory.save()

    # -- karar ---------------------------------------------------------
    def _decide(self) -> None:
        self._since_decision = 0.0
        obs = perceive(self.cat, self.world, self.cfg.vision_radius, self.intent)
        new_intent = self.brain.decide(obs)
        expired = (self._pending is not None and
                   self.time - self._pending["time"] >= self.cfg.episode_max_duration)
        if new_intent != self.intent or expired:
            self._close_episode()
            self._pending = {"time": self.time, "intent": new_intent,
                             "x": self.cat.x, "y": self.cat.y,
                             "before": self.cat.state.snapshot(),
                             "wb": self.cat.state.wellbeing()}
        self.intent = new_intent

    def _close_episode(self) -> None:
        p = self._pending
        if not p:
            return
        experience = Experience(
            time=p["time"], intent=p["intent"].value, x=p["x"], y=p["y"],
            duration=self.time - p["time"], state_before=p["before"],
            state_after=self.cat.state.snapshot(),
            reward=self.cat.state.wellbeing() - p["wb"])
        self.memory.add(experience)
        learn = getattr(self.brain, "learn", None)
        if callable(learn):
            learn(experience)
        self._pending = None

    # -- eylem ---------------------------------------------------------
    def _act(self, dt: float) -> bool:
        """Niyeti uygular; kedi hareket ettiyse True döner."""
        kind = _INTENT_KIND.get(self.intent)
        if kind is not None:
            obs = perceive(self.cat, self.world, self.cfg.vision_radius, self.intent)
            p = obs.nearest(kind)
            if p is not None:
                if p.distance <= self.cfg.interaction_radius:
                    self._interact(kind, p.obj_id, dt)
                    return False
                self._move_toward(p.x, p.y, dt)
                return True
            if self.intent == Intent.REST:  # dinlenme alanı yoksa olduğu yerde kıvrıl
                self._apply_rest(dt, self.cfg.rest_in_place_efficiency)
                return False
        return self._wander(dt)

    def _interact(self, kind: ObjectKind, obj_id: int, dt: float) -> None:
        c, s = self.cfg, self.cat.state
        if kind == ObjectKind.FOOD:
            s.hunger -= c.eat_hunger_drop * dt
            s.stress -= 0.02 * dt
            food = self.world.get(obj_id)
            if food:
                food.amount -= c.eat_food_consumption * dt
                if food.amount <= 0:
                    self.world.respawn(food)
        elif kind == ObjectKind.TOY:
            s.curiosity -= c.play_curiosity_drop * dt
            s.energy -= c.play_energy_cost * dt
            s.stress -= c.play_stress_drop * dt
        elif kind == ObjectKind.REST:
            self._apply_rest(dt, 1.0)

    def _apply_rest(self, dt: float, efficiency: float) -> None:
        s = self.cat.state
        s.energy += self.cfg.rest_energy_gain * efficiency * dt
        s.stress -= self.cfg.rest_stress_drop * efficiency * dt

    def _move_toward(self, tx: float, ty: float, dt: float) -> None:
        dx, dy = tx - self.cat.x, ty - self.cat.y
        dist = math.hypot(dx, dy)
        if dist < 1e-9:
            return
        step = min(self.cat.speed * dt, dist)
        self.cat.x = min(max(self.cat.x + dx / dist * step, 0), self.world.width)
        self.cat.y = min(max(self.cat.y + dy / dist * step, 0), self.world.height)

    def _wander(self, dt: float) -> bool:
        self._wander_age += dt
        t = self._wander_target
        if (t is None or self._wander_age >= self.cfg.wander_retarget
                or math.hypot(t[0] - self.cat.x, t[1] - self.cat.y) < 5):
            self._wander_target = self.world.random_point()
            self._wander_age = 0.0
        self._move_toward(*self._wander_target, dt)
        if self.intent == Intent.EXPLORE:
            self.cat.state.curiosity -= self.cfg.explore_curiosity_drop * dt
        return True

    # -- pasif dinamikler ------------------------------------------------
    def _passive_dynamics(self, dt: float, moving: bool) -> None:
        c, s = self.cfg, self.cat.state
        s.hunger += c.hunger_rate * dt
        s.energy -= (c.energy_decay + (c.move_energy_cost if moving else 0.0)) * dt
        s.curiosity += c.curiosity_rate * dt
        pressure = (c.stress_gain * max(0.0, s.hunger - 0.6)
                    + c.stress_gain * max(0.0, 0.3 - s.energy))
        s.stress += (pressure - c.stress_recovery * s.stress) * dt
