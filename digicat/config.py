"""Tüm ayarlanabilir sabitler tek yerde. Deneylerde Config(...) ile değiştirilir."""
from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Config:
    # Dünya
    width: int = 800
    height: int = 600
    seed: int | None = None

    # Algı ve hareket
    vision_radius: float = 220.0
    interaction_radius: float = 24.0
    cat_speed: float = 110.0  # piksel / saniye

    # Karar verme
    decision_interval: float = 0.5  # saniye
    episode_max_duration: float = 10.0  # aynı niyet sürse bile epizodu kapat
    wander_retarget: float = 3.0

    # Pasif dinamikler (saniye başına)
    hunger_rate: float = 0.012
    energy_decay: float = 0.004
    move_energy_cost: float = 0.006
    curiosity_rate: float = 0.010
    stress_gain: float = 0.03
    stress_recovery: float = 0.01

    # Etkileşim etkileri (saniye başına)
    eat_hunger_drop: float = 0.35
    eat_food_consumption: float = 0.25
    play_curiosity_drop: float = 0.15
    play_energy_cost: float = 0.03
    play_stress_drop: float = 0.05
    rest_energy_gain: float = 0.12
    rest_stress_drop: float = 0.06
    rest_in_place_efficiency: float = 0.3
    explore_curiosity_drop: float = 0.02

    # Hafıza
    memory_path: str = "digicat_memory.json"
    max_episodes: int = 2000
    autosave_every: int = 25
