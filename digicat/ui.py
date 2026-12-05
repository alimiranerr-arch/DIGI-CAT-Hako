"""Pygame arayüzü. Simülasyon mantığı içermez; yalnızca çizer ve girdiyi iletir.

pygame bu dosyada tembel (lazy) import edilir; böylece çekirdek ve testler
pygame kurulu olmadan da çalışır.
"""
from __future__ import annotations

from .config import Config
from .memory import MemoryStore
from .simulation import Simulation
from .world import ObjectKind

COLORS = {ObjectKind.FOOD: (220, 140, 60), ObjectKind.TOY: (80, 160, 230),
          ObjectKind.REST: (130, 190, 130)}
BAR_COLORS = {"hunger": (220, 140, 60), "energy": (90, 190, 110),
              "curiosity": (90, 150, 230), "stress": (210, 80, 80)}


def run_windowed(config: Config, memory: MemoryStore, brain=None) -> None:
    import pygame

    pygame.init()
    screen = pygame.display.set_mode((config.width, config.height))
    pygame.display.set_caption("DIGI-CAT prototype v0.1")
    font = pygame.font.Font(None, 22)
    clock = pygame.time.Clock()
    sim = Simulation(config, memory=memory, brain=brain)

    speed, paused, running = 1, False, True
    sim_dt = 1 / 60
    while running:
        for e in pygame.event.get():
            if e.type == pygame.QUIT:
                running = False
            elif e.type == pygame.KEYDOWN:
                if e.key == pygame.K_ESCAPE:
                    running = False
                elif e.key == pygame.K_SPACE:
                    paused = not paused
                elif e.key == pygame.K_UP:
                    speed = min(speed * 2, 16)
                elif e.key == pygame.K_DOWN:
                    speed = max(speed // 2, 1)
                elif e.key == pygame.K_s:
                    sim.memory.save()

        if not paused:
            for _ in range(speed):
                sim.step(sim_dt)

        _draw(screen, font, sim, speed, paused)
        pygame.display.flip()
        clock.tick(60)

    sim.close()
    pygame.quit()


def _draw(screen, font, sim: Simulation, speed: int, paused: bool) -> None:
    import pygame

    screen.fill((30, 32, 38))
    for o in sim.world.objects:
        r = 10 if o.kind != ObjectKind.REST else 26
        pygame.draw.circle(screen, COLORS[o.kind], (int(o.x), int(o.y)), r)
    cat = sim.cat
    pygame.draw.circle(screen, (70, 70, 90), (int(cat.x), int(cat.y)),
                       int(sim.cfg.vision_radius), 1)
    pygame.draw.circle(screen, (235, 235, 235), (int(cat.x), int(cat.y)), 12)

    y = 10
    for name, val in cat.state.snapshot().items():
        screen.blit(font.render(name.capitalize(), True, (220, 220, 220)), (10, y))
        pygame.draw.rect(screen, (60, 60, 70), (100, y + 2, 120, 12))
        pygame.draw.rect(screen, BAR_COLORS[name], (100, y + 2, int(120 * val), 12))
        y += 20
    intent = sim.intent.value if sim.intent else "-"
    info = (f"intent: {intent}   t={sim.time:5.0f}s   speed x{speed}"
            f"{'  [PAUSED]' if paused else ''}   episodes: {sim.memory.total_episodes()}")
    screen.blit(font.render(info, True, (220, 220, 220)), (10, y + 6))
    help_text = "ESC quit | SPACE pause | UP/DOWN speed | S save memory"
    screen.blit(font.render(help_text, True, (140, 140, 150)),
                (10, sim.world.height - 24))
