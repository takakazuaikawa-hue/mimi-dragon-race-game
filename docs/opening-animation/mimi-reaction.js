"use strict";

// Coordinates in opening-art-mimi-v2.png. Each patch ends inside the face,
// leaving the jaw, nose and the silhouette of the head on the original cel.
async function prepareMimiReaction() {
  const portrait = new Image();
  portrait.src = "opening-art-mimi-v2.png";
  await portrait.decode();

  const patches = [
    { x: 453, y: 581, w: 109, h: 92, hinge: 23, range: 55, falloff: 25 },
    { x: 594, y: 557, w: 52, h: 89, hinge: 23, range: 53, falloff: 15 },
    { x: 587, y: 705, w: 68, h: 58, hinge: 24, range: 24, falloff: 14 }
  ].map(bounds => {
    const canvas = document.createElement("canvas");
    canvas.width = bounds.w;
    canvas.height = bounds.h;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(portrait, -bounds.x, -bounds.y);
    return {
      ...bounds, canvas, context,
      base: context.getImageData(0, 0, bounds.w, bounds.h),
      frame: context.createImageData(bounds.w, bounds.h)
    };
  });

  function adjust(g, patch, movement) {
    if (Math.abs(movement) < .1) return;
    const { x, y, w, h, hinge, range, falloff, base, frame } = patch;
    const lower = hinge + range;
    for (let col = 0; col < w; col++) {
      const border = Math.min(col, w - 1 - col) / falloff;
      const seam = hinge + movement * easeReaction(border);
      for (let row = 0; row < h; row++) {
        let source = row;
        if (row < seam) source = row * hinge / seam;
        else if (row < lower) source = hinge + (row - seam) * range / (lower - seam);
        const start = Math.floor(source);
        const next = Math.min(start + 1, h - 1);
        const fraction = source - start;
        for (let channel = 0; channel < 4; channel++) {
          const light = base.data[(start * w + col) * 4 + channel];
          const neighbor = base.data[(next * w + col) * 4 + channel];
          frame.data[(row * w + col) * 4 + channel] = light + (neighbor - light) * fraction;
        }
      }
    }
    patch.context.putImageData(frame, 0, 0);
    g.drawImage(patch.canvas, x, y);
  }

  return function drawMimiReaction(g, time) {
    const blink = Math.exp(-Math.pow((time - .155) / .098, 2));
    const wonder = easeReaction((time - .25) / .22) * (1 - easeReaction((time - .78) / .55));
    g.save();
    g.scale(g.canvas.width / portrait.naturalWidth, g.canvas.height / portrait.naturalHeight);
    g.drawImage(portrait, 0, 0);
    adjust(g, patches[0], 32 * blink - 3.2 * wonder);
    adjust(g, patches[1], 25 * blink - 2.4 * wonder);
    adjust(g, patches[2], 7.5 * wonder);

    const wing = .21 * Math.exp(-Math.pow((time - .105) / .18, 2));
    const shadow = g.createLinearGradient(350, 590, 941, 590);
    shadow.addColorStop(0, "rgba(57, 35, 55, 0)");
    shadow.addColorStop(1, `rgba(57, 35, 55, ${wing})`);
    g.fillStyle = shadow;
    g.fillRect(0, 0, portrait.naturalWidth, portrait.naturalHeight);
    g.restore();
  };
}

function easeReaction(progress) {
  const t = Math.max(0, Math.min(1, progress));
  return t * t * (3 - 2 * t);
}
