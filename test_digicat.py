import json
import os
import random
import tempfile
import unittest

from digicat.brain import UtilityBrain
from digicat.cat import Cat, CatState
from digicat.config import Config
from digicat.intent import Intent
from digicat.memory import Experience, MemoryStore
from digicat.perception import perceive
from digicat.simulation import Simulation
from digicat.world import ObjectKind, World


def empty_world():
    return World(800, 600, random.Random(0), populate=False)


def obs_for(cat, world, intent=None):
    return perceive(cat, world, 220, intent)


class TestCatState(unittest.TestCase):
    def test_clamp(self):
        s = CatState(hunger=1.7, energy=-0.2, curiosity=2, stress=-1)
        s.clamp()
        self.assertEqual(s.snapshot(), {"hunger": 1.0, "energy": 0.0, "curiosity": 1.0, "stress": 0.0})

    def test_wellbeing_improves_when_needs_met(self):
        self.assertGreater(CatState(0.0, 1.0, 0.0, 0.0).wellbeing(),
                           CatState(1.0, 0.0, 1.0, 1.0).wellbeing())


class TestPerception(unittest.TestCase):
    def test_only_sees_within_radius(self):
        w = empty_world()
        w.add(ObjectKind.FOOD, 100, 100)
        w.add(ObjectKind.TOY, 700, 500)
        cat = Cat(110, 110)
        o = obs_for(cat, w)
        self.assertIsNotNone(o.nearest(ObjectKind.FOOD))
        self.assertIsNone(o.nearest(ObjectKind.TOY))

    def test_nearest_picks_closest(self):
        w = empty_world()
        far = w.add(ObjectKind.FOOD, 300, 100)
        near = w.add(ObjectKind.FOOD, 130, 100)
        o = obs_for(Cat(100, 100), w)
        self.assertEqual(o.nearest(ObjectKind.FOOD).obj_id, near.id)
        self.assertNotEqual(near.id, far.id)


class TestBrain(unittest.TestCase):
    def setUp(self):
        self.w = empty_world()
        self.brain = UtilityBrain()

    def test_hungry_cat_with_food_eats(self):
        self.w.add(ObjectKind.FOOD, 120, 100)
        cat = Cat(100, 100, state=CatState(hunger=0.95, energy=0.9, curiosity=0.1, stress=0.1))
        self.assertEqual(self.brain.decide(obs_for(cat, self.w)), Intent.EAT)

    def test_tired_cat_with_rest_area_rests(self):
        self.w.add(ObjectKind.REST, 120, 100)
        cat = Cat(100, 100, state=CatState(hunger=0.1, energy=0.1, curiosity=0.1, stress=0.3))
        self.assertEqual(self.brain.decide(obs_for(cat, self.w)), Intent.REST)

    def test_curious_cat_with_toy_plays(self):
        self.w.add(ObjectKind.TOY, 120, 100)
        cat = Cat(100, 100, state=CatState(hunger=0.1, energy=0.9, curiosity=0.95, stress=0.0))
        self.assertEqual(self.brain.decide(obs_for(cat, self.w)), Intent.PLAY)

    def test_hungry_but_no_food_visible_explores(self):
        cat = Cat(100, 100, state=CatState(hunger=0.95, energy=0.9, curiosity=0.1, stress=0.1))
        self.assertEqual(self.brain.decide(obs_for(cat, self.w)), Intent.EXPLORE)


class TestMemory(unittest.TestCase):
    def _exp(self, intent="eat", reward=0.5):
        s = {"hunger": 0.5, "energy": 0.5, "curiosity": 0.5, "stress": 0.5}
        return Experience(1.0, intent, 0, 0, 2.0, s, s, reward)

    def test_roundtrip(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "m.json")
            m = MemoryStore(p)
            m.add(self._exp(reward=1.0))
            m.add(self._exp(reward=0.0))
            m.save()
            m2 = MemoryStore(p)
            self.assertEqual(m2.total_episodes(), 2)
            self.assertAlmostEqual(m2.mean_reward("eat"), 0.5)

    def test_cap_keeps_stats(self):
        m = MemoryStore(None, max_episodes=3)
        for _ in range(10):
            m.add(self._exp())
        self.assertEqual(len(m.episodes), 3)
        self.assertEqual(m.total_episodes(), 10)

    def test_corrupt_file_is_handled(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "m.json")
            with open(p, "w") as f:
                f.write("{bozuk json")
            m = MemoryStore(p)
            self.assertIsNotNone(m.load_error)
            self.assertEqual(m.total_episodes(), 0)
            self.assertTrue(os.path.exists(p + ".corrupt"))

    def test_wrong_version_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "m.json")
            with open(p, "w") as f:
                json.dump({"version": 99, "episodes": [], "stats": {}}, f)
            self.assertIsNotNone(MemoryStore(p).load_error)


class TestSimulation(unittest.TestCase):
    def test_hungry_cat_reaches_and_eats_food(self):
        cfg = Config(seed=1)
        w = empty_world()
        w.add(ObjectKind.FOOD, 450, 300)
        cat = Cat(400, 300, state=CatState(hunger=0.95, energy=0.9, curiosity=0.1, stress=0.1))
        sim = Simulation(cfg, world=w, cat=cat)
        sim.run(150)  # ~5 sn
        self.assertLess(cat.state.hunger, 0.6)

    def test_state_stays_bounded_and_cat_in_world(self):
        sim = Simulation(Config(seed=3))
        for _ in range(3000):
            sim.step(1 / 30)
            for v in sim.cat.state.snapshot().values():
                self.assertTrue(0.0 <= v <= 1.0)
            self.assertTrue(0 <= sim.cat.x <= sim.world.width)
            self.assertTrue(0 <= sim.cat.y <= sim.world.height)

    def test_episodes_recorded(self):
        sim = Simulation(Config(seed=2))
        sim.run(3000)
        sim.close()
        self.assertGreater(sim.memory.total_episodes(), 0)

    def test_deterministic_with_seed(self):
        def final(seed):
            s = Simulation(Config(seed=seed))
            s.run(1500)
            return s.cat.state.snapshot(), s.cat.x, s.cat.y
        self.assertEqual(final(7), final(7))

    def test_hunger_stays_manageable_in_long_run(self):
        sim = Simulation(Config(seed=4))
        sim.run(9000)  # ~5 dk
        self.assertLess(sim.cat.state.hunger, 0.95)


if __name__ == "__main__":
    unittest.main()
