import * as THREE from "three";

// Patterns painted with canvas. Brick, plaster, wood and grass get a photograph on top: surfaces.ts.

/** Small seeded generator: the haveli looks the same on every visit. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

function paint(w: number, h: number, draw: Draw, colour = true): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no 2D canvas");
  draw(g, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Thin Nanak Shahi brick, the kind old Lahore is built of. One tile is 2 x 2 units. */
export function brick(tone: [number, number, number], bump = false): THREE.CanvasTexture {
  const random = seeded(7);
  return paint(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = bump ? "#333" : "#9c7a60";
      g.fillRect(0, 0, w, h);
      const rows = 18;
      const high = h / rows;
      for (let r = 0; r < rows; r++) {
        const long = w / 5;
        for (let i = -1; i < 6; i++) {
          const [hue, sat, light] = tone;
          const shift = random();
          g.fillStyle = bump
            ? `hsl(0 0% ${70 + shift * 25}%)`
            : `hsl(${hue + shift * 8 - 4} ${sat + shift * 10 - 5}% ${light + shift * 13 - 7}%)`;
          g.fillRect(i * long + (r % 2 ? long / 2 : 0) + 1.5, r * high + 1.5, long - 3, high - 3.5);
        }
      }
    },
    !bump,
  );
}

/** Lime plaster gone patchy with age. */
export function plaster(): THREE.CanvasTexture {
  const random = seeded(21);
  return paint(256, 256, (g, w, h) => {
    g.fillStyle = "#e2c79c";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = random() * w;
      const y = random() * h;
      const r = 4 + random() * 26;
      const stain = g.createRadialGradient(x, y, 0, x, y, r);
      const dark = random() > 0.45;
      stain.addColorStop(0, dark ? "rgb(150 105 70 / .13)" : "rgb(255 240 210 / .16)");
      stain.addColorStop(1, "rgb(150 105 70 / 0)");
      g.fillStyle = stain;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
}

/** Courtyard floor: octagons with small dark squares between them. One tile is 1.6 units. */
export function floor(): THREE.CanvasTexture {
  const random = seeded(3);
  return paint(512, 512, (g, w) => {
    g.fillStyle = "#3a2a2c";
    g.fillRect(0, 0, w, w);
    const n = 2;
    const s = w / n;
    const cut = s * 0.27;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = i * s;
        const y = j * s;
        g.beginPath();
        for (const [px, py] of [
          [cut, 5], [s - cut, 5], [s - 5, cut], [s - 5, s - cut],
          [s - cut, s - 5], [cut, s - 5], [5, s - cut], [5, cut],
        ] as const) {
          g.lineTo(x + px, y + py);
        }
        g.closePath();
        g.fillStyle = (i + j) % 2 ? `hsl(17 47% ${43 + random() * 4}%)` : `hsl(35 42% ${66 + random() * 4}%)`;
        g.fill();
        star(g, x + s / 2, y + s / 2, s * 0.2, (i + j) % 2 ? "#d9b684" : "#a4523a");
      }
    }
  });
}

function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  g.fillStyle = fill;
  for (const turn of [0, Math.PI / 4]) {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
    g.restore();
  }
}

/** Carved sheesham: square panels, each with a rosette. One tile is 1 unit. */
export function carving(bump = false): THREE.CanvasTexture {
  return paint(
    256,
    256,
    (g, w) => {
      const [ground, groove, high] = bump ? ["#888", "#222", "#fff"] : ["#5b3420", "#2b160c", "#94603a"];
      g.fillStyle = ground;
      g.fillRect(0, 0, w, w);
      const s = w / 2;
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          const x = i * s;
          const y = j * s;
          g.strokeStyle = groove;
          g.lineWidth = 7;
          g.strokeRect(x + 4, y + 4, s - 8, s - 8);
          g.strokeStyle = high;
          g.lineWidth = 2;
          g.strokeRect(x + 12, y + 12, s - 24, s - 24);
          for (let p = 0; p < 8; p++) {
            g.save();
            g.translate(x + s / 2, y + s / 2);
            g.rotate((p * Math.PI) / 4);
            g.beginPath();
            g.ellipse(0, -s * 0.2, s * 0.075, s * 0.17, 0, 0, Math.PI * 2);
            g.fillStyle = high;
            g.fill();
            g.strokeStyle = groove;
            g.lineWidth = 3;
            g.stroke();
            g.restore();
          }
          g.beginPath();
          g.arc(x + s / 2, y + s / 2, s * 0.07, 0, Math.PI * 2);
          g.fillStyle = high;
          g.fill();
        }
      }
    },
    !bump,
  );
}

/** Pierced screen (jali): a lattice of eight-pointed stars, holes see-through. */
export function jali(colour: string): THREE.CanvasTexture {
  return paint(128, 128, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.strokeStyle = colour;
    g.lineWidth = 11;
    for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w], [w / 2, w / 2]] as const) {
      for (const turn of [0, Math.PI / 4]) {
        g.save();
        g.translate(x, y);
        g.rotate(turn);
        g.strokeRect(-w * 0.27, -w * 0.27, w * 0.54, w * 0.54);
        g.restore();
      }
    }
  });
}

/** Louvred shutter, painted the green every old bazaar window is. */
export function louvre(): THREE.CanvasTexture {
  return paint(64, 256, (g, w, h) => {
    g.fillStyle = "#2f6b57";
    g.fillRect(0, 0, w, h);
    for (let y = 16; y < h - 12; y += 12) {
      if (Math.abs(y - h / 2) < 10) continue;
      g.fillStyle = "#17392f";
      g.fillRect(9, y, w - 18, 5);
      g.fillStyle = "#4f957b";
      g.fillRect(9, y - 3, w - 18, 3);
    }
    g.strokeStyle = "#1d4a3c";
    g.lineWidth = 3;
    g.strokeRect(2, 2, w - 4, h - 4);
  });
}

/** Coloured glass fanlight, drawn as a whole wheel; a half circle shows its top half. */
export function stainedGlass(): THREE.CanvasTexture {
  const colours = ["#e2483d", "#f2b632", "#2f9e6b", "#2d74c4", "#f2b632", "#c23b7a"];
  return paint(256, 256, (g, w) => {
    const c = w / 2;
    g.fillStyle = "#2b160c";
    g.fillRect(0, 0, w, w);
    const petals = 12;
    for (const [from, to, shift] of [[0.52, 0.97, 0], [0.2, 0.48, 3]] as const) {
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        const b = ((i + 1) / petals) * Math.PI * 2;
        g.beginPath();
        g.arc(c, c, c * to, a + 0.035, b - 0.035);
        g.arc(c, c, c * from, b - 0.05, a + 0.05, true);
        g.closePath();
        g.fillStyle = colours[(i + shift) % colours.length] ?? "#fff";
        g.fill();
      }
    }
    g.beginPath();
    g.arc(c, c, c * 0.15, 0, Math.PI * 2);
    g.fillStyle = "#f7e2a8";
    g.fill();
  });
}

/** Wall painting: a flowering plant in a vase inside a border, as in Lahore's painted rooms. */
export function fresco(): THREE.CanvasTexture {
  return paint(256, 512, (g, w, h) => {
    g.fillStyle = "#ecd9b0";
    g.fillRect(0, 0, w, h);
    const border = (inset: number, colour: string, width: number) => {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    };
    border(9, "#8f2f27", 18);
    border(23, "#d9a441", 5);
    border(30, "#2f6b57", 7);
    for (let i = 0; i < 26; i++) {
      const t = (i + 0.5) / 26;
      for (const [x, y] of [[9, t * h], [w - 9, t * h]] as const) dot(g, x, y, 4, "#f0cf83");
    }
    const leaf = (x: number, y: number, turn: number, size: number, colour: string) => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(size * 0.5, -size * 0.6, 0, -size * 1.5);
      g.quadraticCurveTo(-size * 0.5, -size * 0.6, 0, 0);
      g.fillStyle = colour;
      g.fill();
      g.restore();
    };
    const flower = (x: number, y: number, r: number, colour: string) => {
      for (let p = 0; p < 6; p++) {
        const a = (p * Math.PI) / 3;
        dot(g, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.55, colour);
      }
      dot(g, x, y, r * 0.42, "#f0c04a");
    };
    const base = h * 0.8;
    g.strokeStyle = "#3f6b45";
    g.lineWidth = 5;
    const stems: [number, number, string][] = [
      [0, 0.16, "#b5342b"], [-62, 0.3, "#2d5f8f"], [62, 0.3, "#2d5f8f"],
      [-72, 0.5, "#c9562f"], [72, 0.5, "#c9562f"], [-34, 0.22, "#a83a5c"], [34, 0.22, "#a83a5c"],
    ];
    for (const [dx, top] of stems) {
      g.beginPath();
      g.moveTo(w / 2, base);
      g.quadraticCurveTo(w / 2 + dx * 0.1, h * (top + 0.25), w / 2 + dx, h * top);
      g.stroke();
      for (let k = 1; k < 5; k++) {
        const t = k / 5;
        const x = w / 2 + dx * t * t;
        const y = base + (h * top - base) * t;
        leaf(x, y, 0.9, 13, "#4d8052");
        leaf(x, y, -0.9, 13, "#3c6e47");
      }
    }
    for (const [dx, top, colour] of stems) flower(w / 2 + dx, h * top, 17, colour);
    g.beginPath();
    g.moveTo(w / 2 - 34, base - 14);
    g.quadraticCurveTo(w / 2 - 52, base + 34, w / 2 - 14, base + 50);
    g.lineTo(w / 2 + 14, base + 50);
    g.quadraticCurveTo(w / 2 + 52, base + 34, w / 2 + 34, base - 14);
    g.closePath();
    g.fillStyle = "#2d5f8f";
    g.fill();
    g.strokeStyle = "#f0cf83";
    g.lineWidth = 4;
    g.stroke();
  });
}

/** Painted wall pattern, one repeat: cream eight-sided frames on brick red, a flower in each. */
export function frieze(): THREE.CanvasTexture {
  return paint(256, 256, (g, w, h) => {
    g.fillStyle = "#7d3a2c";
    g.fillRect(0, 0, w, h);
    const petals = (x: number, y: number, r: number, n: number, colour: string) => {
      for (let p = 0; p < n; p++) {
        const a = (p * Math.PI * 2) / n;
        dot(g, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.38, colour);
      }
    };
    // drawn past the edges too, so the repeat has no seam
    for (let i = -1; i <= 2; i++) {
      for (let j = -1; j <= 2; j++) {
        const x = i * 128 + 64;
        const y = j * 128 + 64;
        g.beginPath();
        for (let k = 0; k < 8; k++) g.lineTo(x + Math.cos((k + 0.5) * (Math.PI / 4)) * 62, y + Math.sin((k + 0.5) * (Math.PI / 4)) * 62);
        g.closePath();
        g.fillStyle = (i + j) % 2 ? "#dcc9a0" : "#3f6257";
        g.fill();
        g.strokeStyle = "#e0d0ab";
        g.lineWidth = 7;
        g.stroke();
        const light = (i + j) % 2;
        petals(x, y, 46, 8, light ? "#4d6f52" : "#c08d45");
        petals(x, y, 30, 6, light ? "#9c4535" : "#f0dfba");
        dot(g, x, y, 9, light ? "#e2ac45" : "#a63a2c");
        dot(g, x + 64, y + 64, 13, "#e2ac45");
        dot(g, x + 64, y + 64, 6, "#2d5f7f");
      }
    }
  });
}

function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}

/** Woven khes for the charpai: checks and stripes. */
export function khes(): THREE.CanvasTexture {
  return paint(128, 128, (g, w) => {
    g.fillStyle = "#f1e4c8";
    g.fillRect(0, 0, w, w);
    const bands: [number, number, string][] = [[6, 18, "#a62f3c"], [34, 6, "#1f4f6b"], [52, 24, "#c98a2b"], [86, 6, "#1f4f6b"], [100, 18, "#a62f3c"]];
    for (const [at, size, colour] of bands) {
      g.globalAlpha = 0.85;
      g.fillStyle = colour;
      g.fillRect(at, 0, size, w);
      g.globalAlpha = 0.35;
      g.fillRect(0, at, w, size);
    }
    g.globalAlpha = 1;
  });
}

/** The name over the gate: حویلی. */
export function plaque(): THREE.CanvasTexture {
  return paint(512, 192, (g, w, h) => {
    g.fillStyle = "#1f4a3f";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#d9a441";
    g.lineWidth = 9;
    g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = "#f3dc9f";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.direction = "rtl";
    g.font = '96px "Noto Nastaliq Urdu", "Urdu Typesetting", "Geeza Pro", "Noto Naskh Arabic", serif';
    g.fillText("حویلی", w / 2, h / 2);
  });
}

/** Hand-painted shop board. */
export function sign(text: string, ground: string, ink: string): THREE.CanvasTexture {
  return paint(512, 128, (g, w, h) => {
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = ink;
    g.lineWidth = 6;
    g.strokeRect(8, 8, w - 16, h - 16);
    for (const x of [44, w - 44]) star(g, x, h / 2, 17, ink);
    g.fillStyle = ink;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.direction = "rtl";
    g.font = '600 62px "Noto Nastaliq Urdu", "Urdu Typesetting", "Geeza Pro", "Noto Naskh Arabic", serif';
    g.fillText(text, w / 2, h / 2, w - 150);
  });
}

/** Striped awning cloth. */
export function stripes(a: string, b: string): THREE.CanvasTexture {
  return paint(256, 64, (g, w, h) => {
    for (let i = 0; i < 10; i++) {
      g.fillStyle = i % 2 ? a : b;
      g.fillRect((i * w) / 10, 0, w / 10 + 1, h);
    }
  });
}

/** Truck art: flowers, diamonds and borders in every colour at once. */
export function truckArt(): THREE.CanvasTexture {
  return paint(256, 192, (g, w, h) => {
    g.fillStyle = "#b3262b";
    g.fillRect(0, 0, w, h);
    const colours = ["#f2b632", "#2f9e6b", "#f6efe0", "#2d74c4", "#ef8a22"];
    for (let i = 0; i < 16; i++) {
      for (const y of [10, h - 10]) star(g, (i + 0.5) * (w / 16), y, 8, colours[i % 5] ?? "#fff");
    }
    g.fillStyle = "#1f5f7a";
    g.fillRect(16, 24, w - 32, h - 48);
    for (const [x, y, r] of [[w / 2, h / 2, 34], [58, h / 2, 22], [w - 58, h / 2, 22]] as const) {
      for (let p = 0; p < 8; p++) {
        const a = (p * Math.PI) / 4;
        dot(g, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.36, p % 2 ? "#f2b632" : "#d9487d");
      }
      dot(g, x, y, r * 0.42, "#f6efe0");
      dot(g, x, y, r * 0.2, "#b3262b");
    }
  });
}

/** Four floors of a street front, four windows wide, some with the lights on. `night` is only the lights. */
export function windows(wall: string, modern: boolean, seed: number, night: boolean): THREE.CanvasTexture {
  return paint(512, 512, (g, size) => {
    const random = seeded(seed);
    const frame = modern ? "#3b4048" : "#4a2c1c";
    g.fillStyle = night ? "#000" : wall;
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = night ? "transparent" : `rgb(20 12 10 / ${random() * 10}%)`;
      g.fillRect(random() * size, random() * size, 3 + random() * 14, 10 + random() * 60);
    }
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * 128 + (modern ? 6 : 34);
      const y = Math.floor(i / 4) * 128 + 28;
      const w = modern ? 116 : 60;
      const h = 78;
      const [on, curtain] = [random() < 0.42, random() * 0.6];
      if (!night) {
        g.fillStyle = frame;
        g.fillRect(x - 5, y - 5, w + 10, h + 10);
        g.fillStyle = modern ? "#8b929c" : "#d9c4a0";
        g.fillRect(x - 10, y + h + 5, w + 20, 6);
      }
      if (night && !on) continue;
      g.fillStyle = on ? "#f0b468" : "#232c3a";
      g.fillRect(x, y, w, h);
      if (on) {
        g.fillStyle = "rgb(80 34 14 / 65%)"; // a curtain, drawn part of the way
        g.fillRect(x, y, w * curtain, h);
      }
      g.fillStyle = night ? "#000" : frame;
      g.fillRect(x + w / 2 - 2, y, 4, h);
      if (!modern) g.fillRect(x, y + h * 0.4, w, 4);
    }
  });
}

/** Marble laid in courses, each block a slightly different cream. */
export function marbleBlocks(): THREE.CanvasTexture {
  return paint(512, 256, (g, w, h) => {
    const random = seeded(1673);
    const rows = 10;
    for (let r = 0; r < rows; r++) {
      let x = -random() * 60;
      while (x < w) {
        const long = 30 + random() * 46;
        const light = 76 + random() * 11;
        g.fillStyle = `hsl(${36 + random() * 8} ${20 + random() * 14}% ${light}%)`;
        g.fillRect(x, (r * h) / rows, long - 1.5, h / rows - 1.5);
        x += long;
      }
    }
    g.globalCompositeOperation = "destination-over";
    g.fillStyle = "#a89a82";
    g.fillRect(0, 0, w, h);
  });
}

/** White marble vine set into red stone. Runs upwards. */
export function inlay(): THREE.CanvasTexture {
  return paint(128, 256, (g, w, h) => {
    g.fillStyle = "#a8482f";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = "#f3e6cf";
    g.lineWidth = 5;
    for (const x of [7, w - 7]) g.strokeRect(x, -9, 0.1, h + 18);
    g.lineWidth = 6;
    g.beginPath();
    for (let y = 0; y <= h; y += 4) g.lineTo(w / 2 + Math.sin((y / h) * Math.PI * 4) * 22, y);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const [x, y] = [w / 2 - side * 18, (i + 0.5) * (h / 4)];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        g.beginPath();
        g.ellipse(x + Math.cos(a) * 12, y + Math.sin(a) * 12, 10, 5.5, a, 0, Math.PI * 2);
        g.fill();
      }
      dot(g, x, y, 5, "#a8482f");
    }
  });
}

/** Carved panel in a marble line, as in the rows above the Badshahi's arches. */
export function stonePanel(): THREE.CanvasTexture {
  return paint(256, 128, (g, w, h) => {
    g.fillStyle = "#a04a34";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#ecd9bd";
    g.lineWidth = 5;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.strokeStyle = "#c98a6c";
    g.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 2; j++) {
        g.beginPath();
        g.arc(45 + i * 42, 44 + j * 40, 17, 0, Math.PI * 2);
        g.stroke();
        dot(g, 45 + i * 42, 44 + j * 40, 5, "#c98a6c");
      }
    }
  });
}

/** Row of pointed battlements (kangura) with a pale edge, see-through between them. Two to a tile. */
export function battlements(stone: string, edge: string): THREE.CanvasTexture {
  return paint(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = stone;
    g.fillRect(0, h * 0.8, w, h * 0.2);
    g.fillStyle = edge;
    g.fillRect(0, h * 0.8, w, 5);
    for (const x of [64, 192]) {
      g.beginPath();
      g.moveTo(x - 44, h * 0.84);
      g.bezierCurveTo(x - 62, h * 0.5, x - 46, h * 0.34, x - 26, h * 0.3);
      g.quadraticCurveTo(x - 8, h * 0.24, x, h * 0.06);
      g.quadraticCurveTo(x + 8, h * 0.24, x + 26, h * 0.3);
      g.bezierCurveTo(x + 46, h * 0.34, x + 62, h * 0.5, x + 44, h * 0.84);
      g.fillStyle = stone;
      g.fill();
      g.strokeStyle = edge;
      g.lineWidth = 8;
      g.stroke();
      dot(g, x, h * 0.56, 9, edge);
    }
  });
}

/** What shows through an arch at night: lamplight on the floor, dark under the vault. */
export function lampGlow(): THREE.CanvasTexture {
  return paint(64, 128, (g, w, h) => {
    const up = g.createLinearGradient(0, 0, 0, h);
    up.addColorStop(0, "#150b0c");
    up.addColorStop(0.45, "#4a2415");
    up.addColorStop(0.85, "#b0713a");
    up.addColorStop(1, "#d79a55");
    g.fillStyle = up;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgb(20 10 10 / 55%)"; // pillars further in
    for (const x of [10, 46]) g.fillRect(x, 0, 8, h);
  });
}

/** Faisal Mosque's roof: white marble in big squares. */
export function roofTiles(): THREE.CanvasTexture {
  return paint(256, 256, (g, w, h) => {
    const random = seeded(1986);
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        g.fillStyle = `hsl(215 ${4 + random() * 8}% ${87 + random() * 9}%)`;
        g.fillRect((i * w) / 8, (j * h) / 8, w / 8 - 1.5, h / 8 - 1.5);
      }
    }
    g.globalCompositeOperation = "destination-over";
    g.fillStyle = "#a9b0bb";
    g.fillRect(0, 0, w, h);
  });
}

/** Lit gaps between crossbars, for the seams in the roof and the grooves of the minarets. */
export function rungs(): THREE.CanvasTexture {
  return paint(32, 64, (g, w, h) => {
    g.fillStyle = "#ffd58a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#5c5648";
    for (const y of [0, 32]) g.fillRect(0, y, w, 13);
  });
}

/** The glass wall under each gable: small lit panes, or tall white folds with dark slits between. */
export function gable(front: boolean): THREE.CanvasTexture {
  return paint(1024, 512, (g, w, h) => {
    const random = seeded(front ? 4 : 9);
    if (front) {
      g.fillStyle = "#3a2410";
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) {
        for (let y = 0; y < h; y += 16) {
          const down = y / h;
          g.fillStyle = `hsl(${32 + random() * 6} ${70 + random() * 15}% ${24 + down * 34 + random() * 10}%)`;
          g.fillRect(x + 2, y + 2, 12, 12);
        }
      }
      g.fillStyle = "#4a3018";
      for (let x = 0; x <= w; x += 128) g.fillRect(x - 4, 0, 8, h);
      return;
    }
    g.fillStyle = "#171b26";
    g.fillRect(0, 0, w, h);
    const fold = w / 22;
    for (let i = 0; i < 22; i++) {
      const x = i * fold;
      const top = (Math.abs(i + 0.5 - 11) / 11) * h; // the folds follow the slope of the gable
      const light = g.createLinearGradient(x, 0, x + fold, 0);
      light.addColorStop(0, "#c3cad6");
      light.addColorStop(0.5, "#f5f7fa");
      light.addColorStop(1, "#aab3c2");
      g.fillStyle = light;
      g.beginPath();
      g.moveTo(x + 4, h);
      g.lineTo(x + 4, top + 46);
      g.lineTo(x + fold / 2, top + 12);
      g.lineTo(x + fold - 4, top + 46);
      g.lineTo(x + fold - 4, h);
      g.fill();
    }
  });
}
