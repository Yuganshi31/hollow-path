const SHEET = "assets/gui/png/Windows.png";   // change to Windows.png for the other sheet
const MIN_SIZE = 24;       // ignore specks smaller than this (pixels)
const ALPHA_LIMIT = 20;    // alpha above this counts as "part of a sprite"
const SHOW_WIDTH = 700;    // how wide the canvas appears on the page

const canvas = document.getElementById("view");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const info = document.getElementById("info");
const img = new Image();
let boxes = [];

img.onerror = function () {
  info.textContent = "Could not load " + SHEET;
};

img.onload = function () {
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  findSprites();
  drawSheet();
  console.table(boxes);
  info.textContent = boxes.length + " sprites found in " + SHEET + ". Click one to read its numbers.";
};

img.src = SHEET;

function findSprites() {
  const w = canvas.width;
  const h = canvas.height;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, w, h).data;

  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let top = 0;

  // Add pixel q to the to-do list if it is solid and not seen yet.
  function visit(q) {
    if (visited[q] || data[q * 4 + 3] <= ALPHA_LIMIT) return;
    visited[q] = 1;
    stack[top++] = q;
  }

  for (let start = 0; start < w * h; start++) {
    if (visited[start] || data[start * 4 + 3] <= ALPHA_LIMIT) continue;

    let minX = w, maxX = 0, minY = h, maxY = 0;
    visit(start);

    while (top > 0) {
      const p = stack[--top];
      const x = p % w;
      const y = (p - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (x > 0) visit(p - 1);
      if (x < w - 1) visit(p + 1);
      if (y > 0) visit(p - w);
      if (y < h - 1) visit(p + w);
    }

    const boxWidth = maxX - minX + 1;
    const boxHeight = maxY - minY + 1;
    if (boxWidth >= MIN_SIZE && boxHeight >= MIN_SIZE) {
      boxes.push({ x: minX, y: minY, width: boxWidth, height: boxHeight });
    }
  }

  // Reading order: row by row (rows are grouped in bands of 20 px), then left to right.
  boxes.sort(function (a, b) {
    const rowA = Math.round(a.y / 20);
    const rowB = Math.round(b.y / 20);
    return rowA !== rowB ? rowA - rowB : a.x - b.x;
  });
}

function drawSheet() {
  const scale = SHOW_WIDTH / canvas.width;   // how much the page shrinks the canvas

  ctx.fillStyle = "#444";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  ctx.lineWidth = 2 / scale;
  ctx.font = Math.round(14 / scale) + "px sans-serif";
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    ctx.strokeStyle = "lime";
    ctx.strokeRect(b.x, b.y, b.width, b.height);
    ctx.fillStyle = "yellow";
    ctx.fillText(i, b.x + 3 / scale, b.y + 15 / scale);
  }
}

canvas.addEventListener("click", function (event) {
  const rect = canvas.getBoundingClientRect();
  const mx = (event.clientX - rect.left) * canvas.width / rect.width;
  const my = (event.clientY - rect.top) * canvas.height / rect.height;

  // Smallest box containing the click wins (a button inside a panel, for example).
  let best = -1;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const inside = mx >= b.x && mx <= b.x + b.width && my >= b.y && my <= b.y + b.height;
    if (inside && (best === -1 || b.width * b.height < boxes[best].width * boxes[best].height)) {
      best = i;
    }
  }

  if (best >= 0) {
    const b = boxes[best];
    info.textContent = "#" + best + ":  x " + b.x + ",  y " + b.y + ",  width " + b.width + ",  height " + b.height;
    console.log("#" + best, JSON.stringify(b));
  }
});