"use strict";

const pilotDuration = 204 / 24;
const paperBeats = [
  [.28,"paper-start"],[.90,"paper-up"],[1.16,"pin-start"],[1.50,"pin-stop"],
  [1.81,"wing-fold"],[2.14,"wing-cross"],[2.55,"wing-open"]
];

function drawPilot(g, time) {
  g.save();
  g.scale(g.canvas.width/270, g.canvas.height/480);
  g.lineWidth = 2; g.lineJoin = "round"; g.lineCap = "round";
  if (time < 2.55) {
    layouts[paperBeats.find(([end]) => time < end)[1]](g);
  } else if (time < 4.40) {
    const p = (time-2.55)/1.85;
    stadium(g, p<.38 ? 0 : p<.74 ? 1 : 2, p);
    g.fillStyle = "#29243cdc";
    g.fillRect(35, 81, 110, 26);
    g.fillStyle = "#ffedd3";
    g.font = "600 13px sans-serif";
    g.fillText("発走前の飛行", 48, 99);
  } else if (time < 7.20) {
    drawCorner(g, 270, 480, time-4.40);
  } else {
    drawMimiCel(g, cEase((time-7.33)/.40));
  }
  g.restore();
}
