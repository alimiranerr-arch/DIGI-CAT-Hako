"""DIGI-CAT giriş noktası.

  python main.py --brain utility
  python main.py --brain lif
  python main.py --headless --brain lif --steps 6000 --seed 1
"""
from __future__ import annotations

import argparse
import os

from digicat.brain import UtilityBrain
from digicat.neural_brain import LIFBrain
from digicat.cognitive_brain import CognitiveBrain
from digicat.config import Config
from digicat.memory import MemoryStore
from digicat.simulation import Simulation


def main() -> None:
    ap = argparse.ArgumentParser(description="DIGI-CAT prototype")
    ap.add_argument("--headless", action="store_true", help="pencere açmadan çalıştır")
    ap.add_argument("--steps", type=int, default=6000, help="headless adım sayısı (dt=1/30 s)")
    ap.add_argument("--seed", type=int, default=None)
    ap.add_argument("--memory", default="digicat_memory.json")
    ap.add_argument("--brain-state", default="digicat_brain_state.json", help="öğrenilmiş beyin ağırlıkları")
    ap.add_argument("--reset-brain-state", action="store_true", help="öğrenilmiş beyin ağırlıklarını sıfırla")
    ap.add_argument("--reset-memory", action="store_true", help="mevcut hafıza dosyasını sil")
    ap.add_argument("--brain", choices=("utility", "lif", "cognitive"), default="cognitive",
                    help="karar sistemi: eski kural tabanlı utility veya LIF sinir ağı")
    args = ap.parse_args()

    if args.reset_memory and os.path.exists(args.memory):
        os.remove(args.memory)
    if args.reset_brain_state and os.path.exists(args.brain_state):
        os.remove(args.brain_state)

    cfg = Config(seed=args.seed, memory_path=args.memory)
    memory = MemoryStore(cfg.memory_path, cfg.max_episodes, cfg.autosave_every)
    if memory.load_error:
        print(f"[uyarı] hafıza dosyası okunamadı ({memory.load_error}); boş hafızayla başlandı.")

    brain = CognitiveBrain(seed=args.seed or 17, state_path=args.brain_state) if args.brain == "cognitive" else (LIFBrain() if args.brain == "lif" else UtilityBrain())
    if isinstance(brain, CognitiveBrain) and brain.load_error:
        print(f"[uyarı] beyin durumu yüklenemedi ({brain.load_error}); yeni ağırlıklarla başlandı.")
    if args.headless:
        sim = Simulation(cfg, memory=memory, brain=brain)
        sim.run(args.steps)
        sim.close()
        if isinstance(brain, CognitiveBrain):
            brain.save_state()
        print(f"Karar sistemi: {args.brain}")
        print(f"Simülasyon süresi: {sim.time:.0f} s | toplam epizot: {memory.total_episodes()}")
        print("Son durum:", {k: round(v, 2) for k, v in sim.cat.state.snapshot().items()})
        if isinstance(brain, LIFBrain):
            print("Son nöron etkinliği (spike):", brain.last_activity)
        if isinstance(brain, CognitiveBrain):
            snap = brain.snapshot()
            print("Beyin bölgeleri:", {k: round(v, 3) for k, v in snap["regions"].items()})
            print("Hafıza izleri:", snap["short_term_traces"], "kısa /", snap["memories"], "uzun | uyku pekiştirmesi:", snap["consolidations"])
        for intent, st in sorted(memory.stats.items()):
            print(f"  {intent:8s} n={int(st['count']):4d}  ort. ödül={st['reward_sum']/st['count']:+.3f}")
    else:
        from digicat.ui import run_windowed
        run_windowed(cfg, memory, brain=brain)
        if isinstance(brain, CognitiveBrain):
            brain.save_state()


if __name__ == "__main__":
    main()
