import unittest
import os
import tempfile
from types import SimpleNamespace

from digicat.cognitive_brain import CognitiveBrain, REGIONS
from digicat.intent import Intent
from digicat.perception import Observation, Percept
from digicat.world import ObjectKind


class CognitiveBrainTests(unittest.TestCase):
    def setUp(self):
        self.brain = CognitiveBrain(seed=3)
        self.obs = Observation(
            position=(0.0, 0.0),
            state={"hunger": .9, "energy": .8, "curiosity": .2, "stress": .1},
            percepts=(Percept(1, ObjectKind.FOOD, 2, 0, 2),),
        )

    def test_all_functional_regions_present(self):
        self.assertGreaterEqual(len(REGIONS), 10)
        self.assertTrue(all(v == 0 for v in self.brain.regions.values()))

    def test_decision_returns_valid_intent_and_activates_regions(self):
        action = self.brain.decide(self.obs)
        self.assertIn(action, CognitiveBrain.ACTIONS)
        self.assertGreater(self.brain.regions["visual_cortex"], 0)
        self.assertGreater(self.brain.regions["hypothalamus"], 0)
        self.assertTrue(self.brain.last_spikes)

    def test_learning_changes_association_weights(self):
        self.brain.decide(self.obs)
        before = self.brain.weights[Intent.EAT.value]["hunger"]
        self.brain.learn(SimpleNamespace(intent="eat", reward=1.0))
        self.assertGreater(self.brain.weights["eat"]["hunger"], before)

    def test_reward_uses_features_from_the_action_episode_not_next_decision(self):
        first_action = self.brain.decide(self.obs)
        first_hunger = self.brain.last_features["hunger"]
        next_obs = Observation(
            position=(0.0, 0.0),
            state={"hunger": .05, "energy": .2, "curiosity": .95, "stress": .8},
            percepts=(Percept(2, ObjectKind.TOY, 1, 0, 1),),
        )
        self.brain.decide(next_obs)
        expected = self.brain.weights[first_action.value]["hunger"] + (
            self.brain.learning_rate * first_hunger
        )
        self.brain.learn(SimpleNamespace(intent=first_action.value, reward=1.0))
        self.assertAlmostEqual(
            self.brain.weights[first_action.value]["hunger"], expected
        )


    def test_learning_uses_reward_prediction_error(self):
        self.brain.decide(self.obs)
        action = Intent.EAT.value
        self.brain.values[action] = .8
        before = self.brain.weights[action]["hunger"]
        self.brain.learn(SimpleNamespace(intent=action, reward=.8))
        self.assertAlmostEqual(self.brain.last_prediction_error, 0.0)
        self.assertAlmostEqual(self.brain.weights[action]["hunger"], before)
        self.brain.learn(SimpleNamespace(intent=action, reward=1.0))
        self.assertGreater(self.brain.last_prediction_error, 0.0)
        self.assertGreater(self.brain.weights[action]["hunger"], before)

    def test_memory_recalls_similar_contexts_not_only_exact_bins(self):
        current = {"hunger": .72, "low_energy": .2, "curiosity": .3,
                   "stress": .1, "food_visible": 1.0, "toy_visible": 0.0}
        similar = dict(current)
        similar["hunger"] = .65
        distant = {key: 1.0 - value for key, value in current.items()}
        self.brain.long_term = [
            {"action": "eat", "value": .9, "features": similar},
            {"action": "eat", "value": -.8, "features": distant},
        ]
        recalled = self.brain._recall_value(current, "eat")
        self.assertGreater(recalled, .5)
        self.assertLess(recalled, 1.0)

    def test_emotional_memory_recalls_positive_and_negative_outcomes(self):
        current = {"hunger": .8, "low_energy": .2, "curiosity": .3,
                   "stress": .2, "food_visible": 1.0, "toy_visible": 0.0}
        similar = dict(current)
        similar["hunger"] = .75
        self.brain.long_term = [
            {"action": "eat", "value": .9, "emotion": .9, "features": similar},
            {"action": "eat", "value": -.2, "emotion": -.2, "features": similar},
        ]
        recalled = self.brain._recall_emotion(current, "eat")
        self.assertGreater(recalled, 0.0)
        self.assertLess(recalled, .9)
        self.assertEqual(self.brain._recall_emotion(current, "play"), 0.0)

    def test_learning_stores_emotional_strength(self):
        self.brain.decide(self.obs)
        self.brain.learn(SimpleNamespace(intent="eat", reward=-.7))
        memory = self.brain.long_term[-1]
        self.assertAlmostEqual(memory["emotion"], -.7)
        self.assertAlmostEqual(memory["emotional_arousal"], .7)

    def test_personality_adapts_to_rewarded_behavior_and_stays_bounded(self):
        before = self.brain.personality["playful"]
        self.brain.decide(self.obs)
        self.brain._adapt_personality("play", .8)
        self.assertGreater(self.brain.personality["playful"], before)
        self.brain._adapt_personality("play", -1.0)
        self.assertTrue(all(0.0 <= value <= 1.0
                            for value in self.brain.personality.values()))

    def test_personality_changes_action_bias(self):
        neutral = self.brain._personality_bias("play")
        self.brain.personality["playful"] = 1.0
        self.assertGreater(self.brain._personality_bias("play"), neutral)

    def test_personality_persists_across_sessions(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "brain.json")
            brain = CognitiveBrain(seed=4, state_path=path)
            brain.personality["playful"] = .83
            brain.save_state()
            restored = CognitiveBrain(seed=4, state_path=path)
            self.assertAlmostEqual(restored.personality["playful"], .83)

    def test_habit_strengthens_after_positive_outcome_and_weakens_after_negative(self):
        features = {"hunger": .2, "low_energy": .3, "curiosity": .7,
                    "stress": .1, "food_visible": 0.0, "toy_visible": 1.0}
        self.brain._update_habit(features, "play", .8)
        key = self.brain._habit_key(features, "play")
        strengthened = self.brain.habits[key]
        self.assertGreater(strengthened, 0.0)
        self.brain._update_habit(features, "play", -.5)
        self.assertLess(self.brain.habits[key], strengthened)

    def test_habit_bias_is_specific_to_action_and_context(self):
        features = {"hunger": .2, "low_energy": .3, "curiosity": .7,
                    "stress": .1, "food_visible": 0.0, "toy_visible": 1.0}
        self.brain._update_habit(features, "play", 1.0)
        self.assertGreater(self.brain._habit_bias(features, "play"), 0.0)
        self.assertEqual(self.brain._habit_bias(features, "eat"), 0.0)
        nearby = dict(features)
        nearby["hunger"] = .3
        distant = {key: 1.0 - value for key, value in features.items()}
        nearby_bias = self.brain._habit_bias(nearby, "play")
        self.assertGreater(nearby_bias, 0.0)
        self.assertLess(nearby_bias, self.brain._habit_bias(features, "play"))
        self.assertEqual(self.brain._habit_bias(distant, "play"), 0.0)

    def test_habits_are_bounded_and_limited(self):
        for i in range(300):
            features = {"hunger": i / 300, "low_energy": .2, "curiosity": .3,
                        "stress": .1, "food_visible": 0.0, "toy_visible": 1.0}
            self.brain._update_habit(features, "play", 1.0)
        self.assertLessEqual(len(self.brain.habits), 256)
        self.assertTrue(all(0.0 <= value <= 1.0 for value in self.brain.habits.values()))

    def test_habits_persist_across_sessions(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "brain.json")
            brain = CognitiveBrain(seed=4, state_path=path)
            brain.habits["play|1|1|2|0|0|3"] = .72
            brain.save_state()
            restored = CognitiveBrain(seed=4, state_path=path)
            self.assertAlmostEqual(restored.habits["play|1|1|2|0|0|3"], .72)

    def test_memory_does_not_recall_unrelated_action(self):
        current = {"hunger": .9, "low_energy": .1, "curiosity": .2,
                   "stress": .1, "food_visible": 1.0, "toy_visible": 0.0}
        self.brain.long_term = [
            {"action": "play", "value": 1.0, "features": dict(current)}
        ]
        self.assertEqual(self.brain._recall_value(current, "eat"), 0.0)

    def test_sleep_consolidates_recent_traces(self):
        self.brain.decide(self.obs)
        self.brain.decide(self.obs)
        count = self.brain.consolidate_sleep()
        self.assertGreater(count, 0)
        self.assertEqual(self.brain.consolidations, 1)

    def test_stimulus_reaches_sensory_region(self):
        self.brain.stimulate("sound", .7)
        self.assertGreaterEqual(self.brain.regions["auditory_cortex"], .7)

    def test_learned_weights_persist_across_sessions(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "brain.json")
            brain = CognitiveBrain(seed=4, state_path=path)
            brain.decide(self.obs)
            brain.learn(SimpleNamespace(intent="eat", reward=1.0))
            learned = brain.weights["eat"]["hunger"]
            brain.save_state()
            restored = CognitiveBrain(seed=4, state_path=path)
            self.assertAlmostEqual(restored.weights["eat"]["hunger"], learned)
            self.assertGreater(len(restored.long_term), 0)

    def test_sensory_stimulus_persists_into_decision_cycle(self):
        self.brain.stimulate("sound", .7)
        self.brain.decide(self.obs)
        self.assertGreaterEqual(self.brain.regions["auditory_cortex"], .69)
        self.brain.decide(self.obs)
        self.assertGreater(self.brain.regions["auditory_cortex"], .45)

    def test_sensory_buffer_decays_after_stimulus(self):
        self.brain.stimulate("touch", .8)
        self.brain.decide(self.obs)
        first = self.brain.regions["somatosensory_cortex"]
        self.brain.decide(self.obs)
        self.brain.decide(self.obs)
        self.assertLess(self.brain.regions["somatosensory_cortex"], first)

    def test_homeostasis_is_bounded(self):
        self.brain.update_homeostasis(100000)
        self.assertTrue(all(0 <= v <= 1 for v in self.brain.state.as_dict().values()))


if __name__ == "__main__":
    unittest.main()
