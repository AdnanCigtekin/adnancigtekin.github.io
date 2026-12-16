import * as THREE from "three";
import { startCity } from "./city";

test("coalesces changes and only runs continuously when motion is enabled", async () => {
  const canvas = document.createElement("canvas");
  canvas.dataset.stop = "0";
  canvas.dataset.color = "0.12,0.64,1";
  Object.defineProperties(canvas, {
    clientWidth: { value: 1200 },
    clientHeight: { value: 800 }
  });

  const renderer = {
    render: jest.fn(), setSize: jest.fn(), getDrawingBufferSize: jest.fn(),
    dispose: jest.fn()
  };
  jest.spyOn(THREE, "WebGLRenderer").mockImplementation(() => renderer);
  const frames = [];
  jest.spyOn(window, "requestAnimationFrame").mockImplementation(callback => frames.push(callback));
  const cancel = jest.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  const motion = new EventTarget();
  motion.matches = true;
  const originalMatchMedia = window.matchMedia;
  const originalResizeObserver = window.ResizeObserver;
  window.matchMedia = query => query.includes("reduced-motion") ? motion : { matches: false };
  let resize;
  window.ResizeObserver = class {
    constructor(callback) { resize = callback; }
    observe() {}
    disconnect() {}
  };

  const dispose = startCity(canvas);
  try {
    resize();
    resize();
    expect(renderer.render).not.toHaveBeenCalled();
    expect(frames).toHaveLength(1);
    frames.shift()(16);
    expect(renderer.setSize).toHaveBeenCalledWith(1200, 800, false);
    expect(frames).toHaveLength(0);

    canvas.dataset.stop = "2";
    canvas.dataset.color = "1,0.25,0";
    await Promise.resolve();
    expect(frames).toHaveLength(1);
    frames.shift()(50);
    const uniforms = renderer.render.mock.calls[1][0].children[0].material.uniforms;
    expect(uniforms.travel.value).toBe(36);
    expect(uniforms.brand.value.toArray()).toEqual([1, 0.25, 0]);
    expect(frames).toHaveLength(0);

    motion.matches = false;
    motion.dispatchEvent(new Event("change"));
    frames.shift()(84);
    expect(frames).toHaveLength(1);
    expect(uniforms.travel.value).toBeGreaterThan(36);

    // Drive the real loop with display timestamps, including fractional refresh periods.
    let time = 84;
    for (const hz of [60, 75, 90, 120, 144]) {
      const before = renderer.render.mock.calls.length;
      for (let tick = 1; tick <= hz * 2; tick++) {
        frames.shift()(Math.round((time + tick * 1000 / hz) * 10) / 10);
      }
      expect(renderer.render.mock.calls.length - before).toBe(60);
      time += 2000;
    }

    // A suspended tab must not queue a burst of catch-up frames.
    const beforePause = renderer.render.mock.calls.length;
    frames.shift()(time + 5000);
    frames.shift()(time + 5016);
    expect(renderer.render.mock.calls.length - beforePause).toBe(1);

    const hidden = jest.spyOn(document, "hidden", "get").mockReturnValue(true);
    frames.shift()(time + 5034);
    expect(renderer.render.mock.calls.length).toBe(beforePause + 1);
    expect(frames).toHaveLength(0);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(frames).toHaveLength(1);
  } finally {
    dispose();
    window.matchMedia = originalMatchMedia;
    window.ResizeObserver = originalResizeObserver;
    jest.restoreAllMocks();
  }
  expect(cancel).toHaveBeenCalled();
  expect(renderer.dispose).toHaveBeenCalledTimes(1);
});
