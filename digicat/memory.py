"""Kalıcı deneyim hafızası (JSON). Yalnızca kayıt tutar; öğrenme yapmaz.

Epizotlar sınırlı sayıda (max_episodes) tutulur; niyet başına kümülatif
istatistikler ise sınırsız birikir. Bozuk dosya simülasyonu çökertmez.
"""
from __future__ import annotations

import json
import os
from dataclasses import asdict, dataclass

FORMAT_VERSION = 1


@dataclass
class Experience:
    time: float
    intent: str
    x: float
    y: float
    duration: float
    state_before: dict[str, float]
    state_after: dict[str, float]
    reward: float


class MemoryStore:
    def __init__(self, path: str | None = None, max_episodes: int = 2000,
                 autosave_every: int = 25) -> None:
        self.path = path
        self.max_episodes = max_episodes
        self.autosave_every = autosave_every
        self.episodes: list[dict] = []
        self.stats: dict[str, dict[str, float]] = {}
        self._unsaved = 0
        self.load_error: str | None = None
        if path:
            self.load()

    # -- kayıt ---------------------------------------------------------
    def add(self, exp: Experience) -> None:
        self.episodes.append(asdict(exp))
        if len(self.episodes) > self.max_episodes:
            del self.episodes[: len(self.episodes) - self.max_episodes]
        st = self.stats.setdefault(exp.intent, {"count": 0, "reward_sum": 0.0})
        st["count"] += 1
        st["reward_sum"] += exp.reward
        self._unsaved += 1
        if self.path and self.autosave_every and self._unsaved >= self.autosave_every:
            self.save()

    # -- sorgu ---------------------------------------------------------
    def mean_reward(self, intent: str) -> float | None:
        st = self.stats.get(intent)
        return st["reward_sum"] / st["count"] if st and st["count"] else None

    def total_episodes(self) -> int:
        return int(sum(s["count"] for s in self.stats.values()))

    def recent(self, n: int = 10) -> list[dict]:
        return self.episodes[-n:]

    # -- kalıcılık -----------------------------------------------------
    def save(self) -> None:
        if not self.path:
            return
        data = {"version": FORMAT_VERSION, "episodes": self.episodes, "stats": self.stats}
        tmp = self.path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(data, f)
        os.replace(tmp, self.path)  # atomik: yarım yazılmış dosya kalmaz
        self._unsaved = 0

    def load(self) -> None:
        if not self.path or not os.path.exists(self.path):
            return
        try:
            with open(self.path, encoding="utf-8") as f:
                data = json.load(f)
            if data.get("version") != FORMAT_VERSION:
                raise ValueError(f"desteklenmeyen sürüm: {data.get('version')}")
            self.episodes = list(data["episodes"])[-self.max_episodes:]
            self.stats = dict(data["stats"])
        except (OSError, ValueError, KeyError, TypeError) as e:
            # Bozuk dosyayı ezmeden yedekle, boş hafızayla devam et.
            self.load_error = str(e)
            try:
                os.replace(self.path, self.path + ".corrupt")
            except OSError:
                pass
            self.episodes, self.stats = [], {}
