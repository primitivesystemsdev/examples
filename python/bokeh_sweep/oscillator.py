"""Positions of a driven Duffing oscillator at the end of each drive cycle."""

from math import cos, tau


def calculate(batch):
    amplitude = batch["drive"] / 100
    damping = batch["damping"] / 100
    steps = 128
    dt = tau / steps
    h = dt / 2

    def rate(t, x, v):
        return v, amplitude * cos(t) - damping * v + x - x**3

    # Every amplitude starts in the right well, at rest. The forcing repeats
    # each cycle, so restart its phase without resetting position or velocity.
    x, v = 1.0, 0.0
    samples = []
    for cycle in range(144):
        for i in range(steps):
            t = i * dt
            x1, v1 = rate(t, x, v)
            x2, v2 = rate(t + h, x + h * x1, v + h * v1)
            x3, v3 = rate(t + h, x + h * x2, v + h * v2)
            x4, v4 = rate(t + dt, x + dt * x3, v + dt * v3)
            x += dt * (x1 + 2 * x2 + 2 * x3 + x4) / 6
            v += dt * (v1 + 2 * v2 + 2 * v3 + v4) / 6
        if cycle >= 120:
            samples.append(x)
    return {"positions": samples}
