"""Run the DIGI-CAT cognitive brain inside the official Animal-AI Unity environment.

This is an experimental adapter: DIGI-CAT chooses a high-level intention and
Animal-AI ray observations are used for simple navigation/obstacle avoidance.
Animal-AI task rewards are fed back to the DIGI-CAT learning rule. The adapter
does not claim that Animal-AI's benchmark objects are cat needs or biology.
"""
from __future__ import annotations

import argparse
from pathlib import Path
from types import SimpleNamespace

import numpy as np

from animalai import AnimalAIEnvironment
from animalai.actions import AAIActions
from animalai.raycastparser import RayCastObjects, RayCastParser

from brain.advanced.cognitive_brain import CognitiveBrain
from digicat.intent import Intent
from digicat.perception import Observation


def motor_action(intent: Intent, clearance: np.ndarray, actions: AAIActions, step: int):
    """Convert the brain's intention plus ray clearance into an Animal-AI action."""
    center = float(clearance[len(clearance) // 2])
    left = float(np.mean(clearance[: len(clearance) // 2]))
    right = float(np.mean(clearance[len(clearance) // 2 + 1 :]))

    if intent == Intent.REST and step % 3 == 0:
        return actions.NOOP
    if center < 0.16:
        return actions.FORWARDSLEFT if left >= right else actions.FORWARDSRIGHT
    if center < 0.30:
        return actions.LEFT if left >= right else actions.RIGHT
    if intent == Intent.PLAY:
        return actions.FORWARDSLEFT if step % 2 else actions.FORWARDSRIGHT
    return actions.FORWARDS


def ray_clearance(raw_rays: np.ndarray | None, parser: RayCastParser) -> np.ndarray:
    """Return one normalized free-space estimate per ray (1.0 means no hit)."""
    if raw_rays is None or np.asarray(raw_rays).size == 0:
        return np.ones(7, dtype=np.float32)
    try:
        parsed = parser.parse(np.asarray(raw_rays))
        result = []
        for ray_index in range(parsed.shape[1]):
            hits = parsed[:, ray_index]
            hits = hits[hits > 0]
            result.append(float(np.clip(np.min(hits), 0.0, 1.0)) if hits.size else 1.0)
        return np.asarray(result, dtype=np.float32)
    except (TypeError, ValueError, IndexError):
        return np.ones(7, dtype=np.float32)


def main() -> None:
    parser = argparse.ArgumentParser(description="DIGI-CAT brain + Animal-AI")
    parser.add_argument("--steps", type=int, default=5000, help="maximum environment steps")
    parser.add_argument("--seed", type=int, default=17)
    parser.add_argument("--arena", type=Path, default=None, help="optional Animal-AI YAML arena file")
    parser.add_argument("--unity-executable", type=Path, default=None, help="path to the custom Animal-AI Unity Player built after installing the DIGI-CAT cat overlay")
    parser.add_argument("--headless", action="store_true", help="run without the Unity display")
    parser.add_argument("--brain-state", type=Path, default=Path("digicat_animal_ai_brain.json"))
    args = parser.parse_args()

    if args.steps < 1:
        raise SystemExit("--steps must be at least 1")

    brain = CognitiveBrain(seed=args.seed, state_path=str(args.brain_state))
    actions = AAIActions()
    ray_parser = RayCastParser(list(RayCastObjects), numberOfRays=7)

    env = AnimalAIEnvironment(
        seed=args.seed,
        file_name=str(args.unity_executable.resolve()) if args.unity_executable else None,
        play=False,
        inference=not args.headless,
        useCamera=not args.headless,
        resolution=128,
        useRayCasts=True,
        raysPerSide=3,
        rayMaxDegrees=60,
        no_graphics=args.headless,
        arenas_configurations=str(args.arena) if args.arena else "",
    )

    behavior = list(env.behavior_specs.keys())[0]
    previous_intent: Intent | None = None
    pending_reward = 0.0
    last_decision = None

    print("DIGI-CAT + Animal-AI başlatıldı.")
    print("Yüksek seviye karar: DIGI-CAT | Fizik ve arena: Animal-AI")
    print("Not: eat/play/rest burada soyut beyin niyetleridir; arena nesnelerine biyolojik anlam yüklenmez.")

    try:
        for step in range(args.steps):
            decision_steps, terminal_steps = env.get_steps(behavior)

            if len(decision_steps) > 0:
                if previous_intent is not None:
                    brain.learn(SimpleNamespace(intent=previous_intent.value, reward=pending_reward))

                obs_dict = env.get_obs_dict(decision_steps.obs)
                if not args.headless and obs_dict.get("camera") is not None:
                    frame = np.asarray(obs_dict["camera"], dtype=np.float32)
                    brain.stimulate("visual", min(1.0, float(np.std(frame)) * 2.0))

                clearance = ray_clearance(obs_dict.get("rays"), ray_parser)
                state = brain.state.as_dict()
                position = np.asarray(obs_dict.get("position", [0.0, 0.0, 0.0]), dtype=float)
                observation = Observation(
                    position=(float(position[0]), float(position[2])),
                    state=state,
                    percepts=(),
                    current_intent=brain.last_action,
                )
                intent = brain.decide(observation)
                selected_action = motor_action(intent, clearance, actions, step)
                env.set_actions(behavior, selected_action.action_tuple)
                previous_intent = intent
                last_decision = intent.value

            env.step()
            next_decisions, next_terminals = env.get_steps(behavior)
            if len(next_decisions) > 0:
                pending_reward = float(np.sum(next_decisions.reward))
            elif len(next_terminals) > 0:
                pending_reward = float(np.sum(next_terminals.reward))
                env.reset()

            if step % 100 == 0:
                snapshot = brain.snapshot()
                print(
                    f"step={step:5d} | karar={last_decision or 'bekleniyor':8s} "
                    f"| ödül={pending_reward:+.3f} | hafıza={snapshot['memories']} "
                    f"| nöron spike={snapshot['spikes']}"
                )
    finally:
        env.close()
        brain.save_state()
        print(f"Bitti. Öğrenilmiş beyin durumu: {args.brain_state}")


if __name__ == "__main__":
    main()
