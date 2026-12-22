"use strict";

const WALK = {
  width: 941, height: 1672, focal: 1320, horizon: 640, cameraHeight: 1.55,
  footLength: .205, stride: [ .34, 0, .9404 ], leftContact: 1.42, rightContact: 2.88
};

const walkAdd = (a, b) => a.map((v, i) => v + b[i]);
const walkSub = (a, b) => a.map((v, i) => v - b[i]);
const walkScale = (a, factor) => a.map(v => v * factor);
const walkMix = (a, b, t) => walkAdd(a, walkScale(walkSub(b, a), t));
const walkDot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const walkUnit = a => walkScale(a, 1 / Math.hypot(...a));

function walkFloor(x, y) {
  const z = WALK.focal * WALK.cameraHeight / (y - WALK.horizon);
  return [(x - WALK.width / 2) * z / WALK.focal, 0, z];
}

function walkProject([x, y, z]) {
  return [WALK.width / 2 + WALK.focal * x / z, WALK.horizon + WALK.focal * (WALK.cameraHeight - y) / z];
}

function walkEase(t) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

function walkFoot(heel, pitch) {
  const forward = walkAdd(walkScale(WALK.stride, Math.cos(pitch)), [0, Math.sin(pitch), 0]);
  const up = walkAdd(walkScale(WALK.stride, -Math.sin(pitch)), [0, Math.cos(pitch), 0]);
  return {
    heel, pitch, forward, up,
    toe: walkAdd(heel, walkScale(forward, WALK.footLength)),
    ankle: walkAdd(walkAdd(heel, walkScale(forward, .038)), walkScale(up, .075))
  };
}

function walkPivotOnToe(toe, pitch) {
  const offset = walkFoot([0, 0, 0], pitch).toe;
  return walkFoot(walkSub(toe, offset), pitch);
}

function walkSwing(t, from, to, peak, endPitch) {
  const p = walkEase(t);
  const pitch = from.pitch + (endPitch - from.pitch) * p;
  const heel = walkMix(from.heel, to, p);
  heel[1] += peak * Math.sin(Math.PI * t);
  // The sole approaches the floor heel-first and stays above the floor in flight.
  heel[1] = Math.max(heel[1], -WALK.footLength * Math.sin(pitch));
  return walkFoot(heel, pitch);
}

const walkingPose = (() => {
  // Paving locations in opening-threshold-vista-v2.png at 941 × 1672.
  const leftToeStart = walkFloor(349, 1317);
  const rightHeelStart = walkFloor(487, 1201);
  const leftHeelStop = walkFloor(474, 1097);
  const rightHeelStop = walkFloor(573, 1079);
  const rightToeStart = walkFoot(rightHeelStart, 0).toe;
  const leftOff = walkPivotOnToe(leftToeStart, -.67);
  const rightOff = walkPivotOnToe(rightToeStart, -.59);
  const pelvis = [
    [0, -.03, .864, 3.42], [.48, .032, .870, 3.59], [.88, .071, .895, 3.72],
    [1.42, .128, .857, 4.105], [1.67, .063, .782, 4.29], [1.96, -.038, .823, 4.46],
    [2.18, -.014, .858, 4.51], [2.45, .057, .879, 4.57], [2.88, .17, .834, 4.62],
    [3.12, .205, .825, 4.65], [3.38, .208, .854, 4.65], [4, .208, .854, 4.65]
  ];
  return t => {
    let left;
    if (t < .49) left = walkPivotOnToe(leftToeStart, -.48 - .19 * walkEase(t / .49));
    else if (t < WALK.leftContact) left = walkSwing((t - .49) / (WALK.leftContact - .49), leftOff, leftHeelStop, .16, .25);
    else left = walkFoot(leftHeelStop, .25 * (1 - walkEase((t - 1.49) / .31)));

    let right;
    if (t < 1.42) right = walkFoot(rightHeelStart, .14 * (1 - walkEase(t / .23)));
    else if (t < 1.94) right = walkPivotOnToe(rightToeStart, -.59 * walkEase((t - 1.42) / .52));
    else if (t < WALK.rightContact) right = walkSwing((t - 1.94) / (WALK.rightContact - 1.94), rightOff, rightHeelStop, .13, .13);
    else right = walkFoot(rightHeelStop, .13 * (1 - walkEase((t - WALK.rightContact) / .34)));

    const next = pelvis.findIndex(key => key[0] > t);
    let hips = pelvis.at(-1).slice(1);
    if (next > 0) {
      const [a, ...from] = pelvis[next - 1];
      const [b, ...to] = pelvis[next];
      hips = walkMix(from, to, (t - a) / (b - a));
    }
    return { left, right, hips };
  };
})();

function walkJoint(hip, ankle, side) {
  const axis = walkSub(ankle, hip);
  const distance = Math.min(Math.hypot(...axis), .937);
  const direction = walkUnit(axis);
  const rise = (.487 ** 2 - .451 ** 2 + distance ** 2) / (2 * distance);
  const pole = walkAdd(WALK.stride, [side < 0 ? -.24 : .15, 0, 0]);
  const forward = walkUnit(walkSub(pole, walkScale(direction, walkDot(pole, direction))));
  return walkAdd(walkAdd(hip, walkScale(direction, rise)), walkScale(forward, Math.sqrt(Math.max(0, .487 ** 2 - rise ** 2))));
}

function walkEllipse(g, center, rx, ry, fill, border = "") {
  const [x, y] = walkProject(center);
  const lens = WALK.focal / center[2];
  g.beginPath();
  g.ellipse(x, y, rx * lens, ry * lens, 0, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  if (border) { g.strokeStyle = border; g.lineWidth = 2.4; g.stroke(); }
}

function walkLink(g, a, b, radius, color) {
  const points = [walkProject(a), walkProject(b)];
  g.beginPath();
  g.moveTo(...points[0]);
  g.lineTo(...points[1]);
  g.lineCap = "round";
  g.lineWidth = 4 * WALK.focal * radius / (a[2] + b[2]);
  g.strokeStyle = "#392b25";
  g.stroke();
  g.lineWidth -= 3;
  g.strokeStyle = color;
  g.stroke();
}

function walkShoe(g, foot, color) {
  const cross = [.9404, 0, -.34];
  const drawShape = (profile, fill) => {
    g.beginPath();
    profile.forEach(([distance, side, height], index) => {
      const vertex = walkAdd(foot.heel, walkAdd(walkScale(foot.forward, distance),
        walkAdd(walkScale(cross, side), walkScale(foot.up, height))));
      const point = walkProject(vertex);
      if (index === 0) g.moveTo(...point);
      else g.lineTo(...point);
    });
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = "#392b25";
    g.stroke();
  };
  drawShape([[0, -.033, 0], [0, .033, 0], [.164, .049, 0], [.205, .026, 0], [.2, -.026, 0], [.150, -.042, 0]], "#6a554b");
  drawShape([[0,-.033,0], [0,.033,0], [.164,.049,0], [.205,.026,0], [.194,.025,.024],
    [.128,.039,.032], [.045,.029,.065], [.012,-.03,.055]], color);
}

async function prepareWalkReference() {
  const venue = new Image();
  venue.src = "opening-threshold-vista-v2.png";
  await venue.decode();
  return function drawWalkReference(g, t) {
    const { left, right, hips } = walkingPose(t);
    g.save();
    g.scale(g.canvas.width / WALK.width, g.canvas.height / WALK.height);
    g.drawImage(venue, 0, 0, WALK.width, WALK.height);
    const sides = [[left, -.091, "#c7a27c", "#edd8ad"], [right, .091, "#8b97a4", "#bdcad4"]];
    for (const [foot] of sides) {
      const middle = walkMix(foot.heel, foot.toe, .55);
      walkEllipse(g, [middle[0], 0, middle[2]], .11, .026, "rgba(37,27,24,.37)");
      for (const point of [foot.heel, foot.toe]) {
        if (point[1] < .006) walkEllipse(g, point, .035, .012, "rgba(33,23,22,.67)");
      }
    }
    for (const [foot, side, legColor, footColor] of sides.sort((a, b) => b[0].ankle[2] - a[0].ankle[2])) {
      const hip = walkAdd(hips, [side, 0, .11 * side]);
      const knee = walkJoint(hip, foot.ankle, side);
      walkLink(g, hip, knee, .065, legColor);
      walkLink(g, knee, foot.ankle, .049, legColor);
      walkShoe(g, foot, footColor);
    }

    const raise = walkEase((t - 3.13) / .68);
    const step = Math.sin(t * Math.PI * .78) * (1 - walkEase((t - 2.82) / .59));
    const shoulder = walkAdd(hips, [.013 - .018 * step, .385, .04]);
    const head = walkAdd(shoulder, [.007, .238 + .022 * raise, .025 + .024 * raise]);
    for (const side of [-1, 1]) {
      const s = walkAdd(shoulder, [.155 * side, -.023, .02 * step * side]);
      const elbow = walkAdd(s, [.032 * side, -.19, -.073 * step * side]);
      const hand = walkAdd(elbow, [-.015 * side, -.17, .034 - .083 * step * side]);
      walkLink(g, s, elbow, .046, "#746477");
      walkLink(g, elbow, hand, .034, "#938298");
      walkEllipse(g, hand, .041, .058, "#c8a78e", "#392b25");
    }
    walkLink(g, walkAdd(hips, [0, .031, 0]), shoulder, .142, "#766779");
    walkEllipse(g, walkAdd(hips, [0, .055, 0]), .146, .112, "#766779", "#392b25");
    walkLink(g, shoulder, walkAdd(head, [0, -.077, 0]), .061, "#b08e7c");
    walkEllipse(g, head, .096, .116, "#a9928a", "#392b25");
    g.restore();
  };
}
