import unittest

from digicat.cat import Cat, CatState
from digicat.intent import Intent
from digicat.neural_brain import LIFBrain, LIFNeuron
from digicat.perception import perceive
from digicat.world import ObjectKind, World
import random


class TestLIFNeuron(unittest.TestCase):
    def test_neuron_emits_spike_and_resets(self):
        neuron = LIFNeuron(threshold=0.5, tau=0.04)
        fired = False
        for _ in range(10):
            fired = neuron.step(2.0, 0.01) or fired
        self.assertTrue(fired)
        self.assertLess(neuron.voltage, neuron.threshold)


class TestLIFBrain(unittest.TestCase):
    def test_decision_is_valid_and_activity_is_reported(self):
        world = World(800, 600, random.Random(1), populate=False)
        world.add(ObjectKind.FOOD, 110, 100)
        cat = Cat(100, 100, state=CatState(hunger=0.95, energy=0.8,
                                           curiosity=0.2, stress=0.1))
        obs = perceive(cat, world, 220)
        brain = LIFBrain()
        result = brain.decide(obs)
        self.assertIn(result, list(Intent))
        self.assertEqual(set(brain.last_activity), {i.value for i in Intent})
        self.assertEqual(brain.last_inputs["food"], 1.0)

    def test_same_input_is_reproducible(self):
        world = World(800, 600, random.Random(2), populate=False)
        cat = Cat(100, 100, state=CatState(hunger=0.8, energy=0.4,
                                           curiosity=0.6, stress=0.2))
        obs = perceive(cat, world, 220)
        a, b = LIFBrain(), LIFBrain()
        self.assertEqual(a.decide(obs), b.decide(obs))
        self.assertEqual(a.last_activity, b.last_activity)


if __name__ == "__main__":
    unittest.main()
