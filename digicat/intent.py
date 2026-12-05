"""Kedinin üst düzey niyetleri (karar çıktısı)."""
from enum import Enum


class Intent(str, Enum):
    EAT = "eat"
    PLAY = "play"
    REST = "rest"
    EXPLORE = "explore"
