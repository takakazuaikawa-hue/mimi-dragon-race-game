"use strict";

// Dedicated three-quarter key pose. The hand and face contours stay locked
// while the eyelids and irises follow the dragons off the upper right.
function drawMimiCel(g, look) {
  function stroke(d, color, width = 1) {
    g.strokeStyle = color; g.lineWidth = width; g.stroke(new Path2D(d));
  }
  function fill(d, color, edge = null, width = 1) {
    const path = new Path2D(d);
    g.fillStyle = color; g.fill(path);
    if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(path); }
  }
  function ellipse(x, y, rx, ry, color, tilt = 0) {
    g.beginPath(); g.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
    g.fillStyle = color; g.fill();
  }
  function gradient(x1, y1, x2, y2, stops) {
    const paint = g.createLinearGradient(x1, y1, x2, y2);
    stops.forEach(([offset, color]) => paint.addColorStop(offset, color));
    return paint;
  }
  const ink = "#3f2a31", umber = "#76504a", gold = "#ebb88c";
  const skin = gradient(75, 188, 193, 222, [[0,"#be8072"],[.47,"#f4b29a"],[1,"#ffddba"]]);
  const hair = gradient(58, 255, 142, 119, [[0,"#3b2a34"],[.55,"#794c45"],[1,"#be865f"]]);
  const rim = gradient(123, 69, 188, 188, [[0,"#ffe2a4"],[.64,"#d79870"],[1,"#9b665c"]]);

  g.save();
  g.lineCap = "round"; g.lineJoin = "round";
  g.fillStyle = gradient(16, 400, 241, 52, [[0,"#262538"],[.57,"#795366"],[1,"#e5ab83"]]);
  g.fillRect(0, 0, 270, 480);
  fill("M183 0H270V358L207 327V35Z", "#b49a83");
  fill("M195 0H270V294L224 263V0Z", "#e1b58e");
  fill("M202 0H270V224L226 218V0Z", gradient(225,0,258,227,[[0,"#f2cba5"],[1,"#91859b"]]));
  fill("M224 183 241 173 270 176V223L224 216Z", "#9a8497");
  fill("M223 192 270 189V198L224 202Z", "#bca097");
  fill("M176 0H184V346L170 352Z", "#614654");
  stroke("M184 1V339M216 0V253", "#f9cf9a86", 2.1);
  fill("M0 343 270 306V480H0Z", gradient(115,315,124,452,[[0,"#583a39"],[1,"#2d242c"]]));
  stroke("M0 379 270 332M3 442 270 391", "#8458449e", 1.1);
  const beam = gradient(233,34,114,354,[[0,"#fff0bf67"],[1,"#fff0bf00"]]);
  fill("M222 0H267L177 362 101 382Z", beam);

  // Figure, from the dark mass of the coat to the reflected light at her turn.
  fill("M123 143C94 116 70 133 56 150 34 177 48 223 28 268 16 294 12 326 0 349 25 348 64 330 91 307 105 289 116 259 132 231Z", hair, ink, 1.8);
  fill("M13 338C27 307 51 295 60 257 71 235 69 196 97 155 83 200 97 219 77 267 61 307 43 323 13 338Z", "#78504a");
  fill("M0 437V333C12 317 37 300 68 297 89 291 94 259 110 250L145 255 167 288C160 303 156 324 152 346L173 362 164 397 124 428Z",
    gradient(32,287,125,425,[[0,"#5f4544"],[.46,"#4e3c43"],[1,"#291f2a"]]), ink, 2);
  fill("M110 220C114 242 110 255 100 270L122 297 156 290C147 276 143 257 151 231Z", skin, ink, 1.5);
  fill("M116 230 150 232Q140 253 131 268 119 251 116 230Z", "#af7067");
  fill("M97 274C113 283 132 292 152 279L157 293 144 329 95 297Z", "#9c7968", ink, 1.2);
  stroke("M99 282Q122 299 148 290M108 294 139 304M18 335Q46 317 71 323M109 352 150 340M10 398Q59 391 79 379", "#b08c7969", 1.5);
  fill("M35 329 57 321 67 347 45 357Z", "#98645c", "#30222d");
  stroke("M39 332 54 327 63 345 47 352M39 336 43 335M56 328 58 332M58 350 55 352", "#cf9a81", .75);
  stroke("M3 416Q56 400 77 387M70 313Q85 324 90 339M10 348Q24 341 31 342", "#d59e74a8", 1);

  // The paper and thumb are still pinned when the gaze lifts.
  g.save();
  g.translate(0, -22);
  fill("M105 375 213 347 250 405 135 439Z", "#d0ae8f", "#44313a", 1.4);
  fill("M105 373 212 345 247 401 136 434Z", "#f2d5ac", "#825e53", 1.1);
  fill("M209 346 217 356 233 375 211 365Z", "#ffe8bf");
  stroke("M137 376 207 357M142 384 212 366M148 393 219 374M156 401 226 381M175 370 192 392M232 392 169 410", "#9f7d78", .86);
  stroke("M137 379 153 375M152 391 165 387M183 388 204 382", "#654c58", 1.25);
  fill("M65 381C83 368 104 367 126 366 145 365 151 365 165 363 174 362 178 367 171 370L154 375C161 375 166 375 172 376 177 377 175 381 171 382L155 384C164 384 167 387 163 389L151 392Q138 396 127 391L106 397 73 408Z",
    skin, ink, 1.1);
  stroke("M122 375Q134 371 155 374M135 381 156 379M139 389 151 388", "#ab766c", .85);
  fill("M6 402C34 389 47 386 82 374L108 397Q94 416 72 421L17 435 0 434Z", "#55404a", ink, 1.7);
  stroke("M26 402 78 383M57 418 91 404", "#b28775", 1.05);
  g.restore();

  // Braid, upright near ear, and ragged folded far ear from the in-game design.
  fill("M102 160C64 159 60 121 78 115 84 105 111 103 128 119L133 144Z", hair, ink, 1.6);
  for (let i = 0; i < 6; i++) {
    const x = 77 + i * 5, y = 124 + Math.abs(2-i) * 1.3;
    stroke(`M${x} ${y}q-10 15 2 24M${x+1} ${y-3}q13 -7 19 -2`, i%2 ? "#dba276" : "#4e3440", 1.15);
  }
  fill("M114 145C95 122 63 74 74 34 88 41 110 65 123 109L132 137Z", "#3e2d36", ink, 1.5);
  fill("M119 142C101 114 82 79 80 51 95 63 111 87 121 119L126 140Z", "#996354");
  fill("M123 143C125 108 141 53 164 46 181 50 197 65 212 73L213 87 205 80 206 91 194 83 192 89 182 76 176 80 166 65C156 84 152 115 146 142Z", "#453138", ink, 1.55);
  fill("M132 138C137 108 145 70 163 52L169 60C156 86 152 118 144 139Z", "#986258");
  fill("M164 48Q188 57 212 74L211 83Q185 69 169 59Z", "#775348");
  stroke("M75 35C88 44 110 69 120 108M129 116Q147 56 164 46 181 50 199 65M178 63 191 71M87 65 85 67M94 76 92 78M155 61 158 64", rim, 1.25);

  // One clean outline defines the cheek and chin throughout the shot.
  fill("M98 154C110 134 148 134 167 153 176 163 176 178 180 190 183 196 190 201 192 202 194 205 190 207 186 210 188 215 187 220 183 226 178 237 163 247 154 249 136 249 121 239 107 225 96 215 92 186 98 154Z",
    skin, ink, 1.75);
  fill("M105 172C111 195 109 224 138 245 119 241 110 232 103 221 94 211 93 195 99 178Z", "#b17368");
  fill("M115 197C107 190 99 192 99 202 99 211 106 220 115 218L120 211Z", "#eca68d", "#764744", .95);
  stroke("M103 201Q111 197 114 207L110 211", "#ac6f68", .85);
  const flush = g.createRadialGradient(145,213,1,145,213,16);
  flush.addColorStop(0,"#e586785e"); flush.addColorStop(1,"#e5867800");
  ellipse(145,213,16,12,flush,-.15);
  stroke("M141 212l-2 4m7 -4 -2 4m7 -4 -2 3", "#c77f77", .55);
  ellipse(182,201,2.2,1.15,"#fff4d1",-.24);
  stroke("M167 226Q174 229 181 223", "#8b4f4d", .95);
  stroke("M171 232q3 1 6 -1", "#f1bfa2", .9);
  stroke("M178 233Q170 244 155 248", "#ffdab4", 1.2);

  const brow = look * 2.6;
  stroke(`M133 ${181-brow}q8 -6 17 -4M165 ${177-brow}q5 -4 11 -3`, "#794a40", 1.15);
  function eye(x, y, scale, far) {
    g.save(); g.translate(x, y); g.scale(scale, scale);
    const high = 3.4 + 6.4*look, low = 3.1 + 3.4*look;
    const outline = `M-10 1Q-5 ${-high-1} 4 ${-high}Q9 ${-high+.65} 12 -1Q6 ${low+3} -1 ${low}Q-6 ${low-1} -10 1Z`;
    fill(outline,"#fff1d9");
    g.save(); g.clip(new Path2D(outline));
    const px = -1 + look * 5.1, py = 2.5 - look * 5.5;
    ellipse(px,py,5.1,6.6, gradient(px,py-6,px,py+6,[[0,"#49323f"],[.48,"#785041"],[1,"#d99556"]]),.06);
    ellipse(px+.35,py-.85,2.45,4.4,"#402632",.08);
    ellipse(px+1.4,py-3,1.45,1.15,"#fff3d3");
    ellipse(px-2.1,py+2,.72,.68,"#ffe0b1");
    g.restore();
    stroke(`M-11 1Q-5 ${-high-1} 4 ${-high}Q9 ${-high+.65} 12 -1`, ink, far ? 1.8 : 2.25);
    stroke(`M-7 -1l-3 -2M10 -2l3 -2M-8 2Q-2 ${low+3} 6 ${low}`, "#8a524c", .72);
    g.restore();
  }
  eye(142, 192, 1.04, false);
  eye(171, 186, .57, true);

  // Bangs, ribbon and a light on the edge of the silhouette.
  fill("M98 210C92 186 87 171 96 149 103 128 129 117 150 126 167 131 178 144 180 171 171 162 165 155 159 150 163 164 159 178 149 184 154 175 153 166 150 158 149 169 142 180 132 184 137 176 137 165 134 158 130 171 122 180 122 194 120 210 129 220 133 222 118 222 111 204 111 191 107 201 109 218 120 229 104 225 99 215 98 210Z", hair, ink, 1.65);
  fill("M97 164C101 141 118 132 132 129 125 135 117 145 110 160L105 170Z", "#c28c63");
  fill("M130 136C140 135 151 140 161 152L166 163Q151 147 143 147L134 155Z", "#ca926b");
  stroke("M96 155Q111 128 134 126 164 126 175 154M108 157Q107 182 114 199M129 142Q124 155 123 170M146 143Q154 156 152 173M159 132Q170 140 176 160", rim, .95);
  stroke("M88 160Q79 205 72 229C63 261 38 285 27 315M82 227C78 270 49 285 35 327M112 216Q100 245 93 263M101 233Q93 271 70 300", "#b78067", .85);
  fill("M96 148C86 152 79 158 74 167L83 166 80 176C92 169 97 159 101 151Z", "#d8c0ac", "#6e514c", .8);
  fill("M95 147Q94 137 98 136 106 139 103 145 113 140 115 145 113 150 106 151L102 156 100 151Z", "#b29d82", "#594237", .8);
  ellipse(102,147,2.7,2.4,"#edc49c");
  stroke("M74 134Q65 156 85 163M94 149Q99 158 91 167M112 161Q115 144 122 141", "#f3bf8f", 1.03);
  g.restore();
}
