"use client";
import { useMemo } from "react";
import * as T from "three";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Product } from "@/game/catalog";
import { style, contours, pickups, pedalType } from "@/game/instruments";
import { instrumentSurface } from "@/game/pbr";
import { instrumentPbrShader } from "./SurfaceMaterial";
import { useGame } from "@/stores/game";

// Both halves of the maple cap mirror the same figure along the centre seam.
// The catalog rasterizer samples this exact function using the mesh UVs.
export function mapleGrain(u: number, v: number) {
  if (u === 0 && v === 0) return 1;
  const x = Math.abs(u - 0.5) * 86,
    y = v * 126;
  const flame =
    y +
    0.23 * Math.sin(0.27 * x + 0.08 * y) +
    0.14 * Math.sin(x * 0.7 + y * 0.11) +
    0.48 * Math.sin(y * 1.2) +
    0.25 * Math.cos(y * 3.16);
  const line = x + 0.2 * Math.sin(0.11 * y + 0.17 * x);
  return (
    0.84 +
    0.042 * Math.sin(flame * 1.7) +
    0.05 * Math.sin(flame * 3.7) +
    0.054 * Math.sin(line * 4.1) -
    0.21 *
      Math.pow(0.5 + 0.5 * Math.sin(flame * 6.8 + 0.9 * Math.sin(y * 3.5)), 8)
  );
}
let grain: T.DataTexture | undefined;
function mapleTexture() {
  if (grain) return grain;
  const w = 256,
    h = 512;
  const pixels = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const shade =
      i === 0
        ? 255
        : Math.min(
            255,
            Math.round(
              255 *
                mapleGrain(((i % w) + 0.5) / w, (Math.floor(i / w) + 0.5) / h),
            ),
          );
    pixels.fill(shade, i * 4, i * 4 + 3);
    pixels[i * 4 + 3] = 255;
  }
  grain = new T.DataTexture(pixels, w, h);
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  return grain;
}

const chrome = "#c2c9cc",
  black = "#242329",
  ivory = "#fff3d6",
  maple = "#dfa867";
export function buildInstrument(p: Product) {
  // Batch the frets, hardware and case into one draw call per instrument.
  const parts: T.BufferGeometry[] = [];
  function part(
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    angle = 0,
    finish = false,
  ) {
    const mesh = g.index ? g.toNonIndexed() : g;
    mesh.rotateZ(angle).translate(x, -y, z);
    const color = new T.Color(c);
    const colors = new Float32Array(mesh.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    mesh.setAttribute("color", new T.BufferAttribute(colors, 3));
    const factors = instrumentSurface(c, finish);
    const surface = new Float32Array(colors.length);
    for (let i = 0; i < surface.length; i += 3) surface.set(factors, i);
    mesh.setAttribute("surfacePbr", new T.BufferAttribute(surface, 3));
    parts.push(mesh);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    r = 0,
    angle = 0,
  ) {
    part(
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
      angle,
    );
  }
  function disc(
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    c: string,
  ) {
    part(new T.CylinderGeometry(r, r, d, 16).rotateX(Math.PI / 2), c, x, y, z);
  }
  function plate(points: number[][], z: number, d: number, c: string) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, -y)));
    part(
      new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }),
      c,
      0,
      0,
      z,
    );
  }
  if (p.category === "Gitar") {
    const type = style(p),
      prs = type === "PRS",
      strat = type === "Strat",
      breeze = p.model === "Breeze 112",
      burst = strat && p.model === "Coast 60",
      tele = type === "Tele",
      folk = type === "Folk",
      bass = type === "Bass",
      superstrat = type === "Super";
    const inline = [
      "Strat",
      "Tele",
      "Jazz",
      "Double",
      "Bass",
      "Super",
    ].includes(type);
    const bound = ["Hollow", "LP", "Folk"].includes(type);
    const count = bass ? 4 : p.model === "Nova Seven" ? 7 : 6;
    const shape = new T.Shape();
    shape.moveTo(0, -122);
    for (const [a, b, c, d, e, f] of contours[type])
      shape.bezierCurveTo(a, -b, c, -d, e, -f);
    const depth = folk ? 24 : type === "SG" ? 8 : type === "Hollow" ? 15 : 11;
    const shell = new T.ExtrudeGeometry(shape, {
      depth: depth - 3,
      curveSegments: 14,
      bevelThickness: 1.5,
      bevelSize: type === "SG" ? 1.7 : 1,
      bevelSegments: 4,
    });
    // The stock extrusion only has vertices along the outline. Add interior
    // vertices so the same finish appears in WebGL and the catalog renderer.
    const body =
      burst || prs ? new TessellateModifier(4, 10).modify(shell) : shell;
    part(body, p.color, 0, 0, 1.5 - depth, 0, !folk);
    // Colour the actual bevel. A scaled duplicate would overhang concave cutaways.
    const { position: vertices, color: paint } = body.attributes;
    const edge = new T.Color(ivory),
      base = new T.Color(p.color),
      sideColor = base.clone().multiplyScalar(0.63);
    const outline = burst || prs ? shape.getPoints(14) : null;
    const rim = new T.Color("#140d10"),
      red = new T.Color("#682014"),
      amber = new T.Color("#be601d"),
      finish = new T.Color();
    const outer = new T.Color("#0c080c");
    const transition = new T.Color(
      p.model === "Aurora 24" ? "#982306" : "#123451",
    );
    const honey = new T.Color(p.model === "Aurora 24" ? "#ffb228" : "#6d9fba");
    const capNormal = new T.Vector3();
    if (prs) body.attributes.uv.array.fill(0);
    for (let i = 0; i < vertices.count; i++) {
      if (outline) {
        const x = vertices.getX(i),
          y = vertices.getY(i);
        let distanceSq = 32 * 32;
        let nearest = outline[0];
        for (const point of outline) {
          const dist = (point.x - x) ** 2 + (point.y - y) ** 2;
          if (dist < distanceSq) {
            nearest = point;
            distanceSq = dist;
          }
        }
        const d = Math.sqrt(distanceSq);
        if (prs) {
          const front = vertices.getZ(i) > -0.001;
          if (front) body.attributes.uv.setXY(i, x / 86 + 0.5, -y / 126);
          finish
            .copy(outer)
            .lerp(transition, T.MathUtils.smoothstep(d, 1.9, 8))
            .lerp(honey, T.MathUtils.smoothstep(d, 6, 15));
          // Use the slope of the carve instead of flat triangle normals.
          // Taper the side wall down to the original back plane.
          const z = vertices.getZ(i);
          vertices.setZ(
            i,
            z - 1.35 * (1 - T.MathUtils.smoothstep(d, 0, 10)) * (1 + z / depth),
          );
          if (front) {
            const slope = 0.081 * Math.max(0, 1 - d / 10);
            capNormal
              .set((nearest.x - x) * slope, (nearest.y - y) * slope, 1)
              .normalize();
            body.attributes.normal.setXYZ(
              i,
              capNormal.x,
              capNormal.y,
              capNormal.z,
            );
          }
          paint.setXYZ(i, finish.r, finish.g, finish.b);
          continue;
        }
        finish
          .copy(rim)
          .lerp(red, T.MathUtils.smoothstep(d, 2, 12))
          .lerp(amber, T.MathUtils.smoothstep(d, 10, 26))
          .multiplyScalar(1 + 0.045 * Math.sin(2.2 * x + Math.sin(y * 0.06)));
        paint.setXYZ(i, finish.r, finish.g, finish.b);
        continue;
      }
      const z = vertices.getZ(i);
      const shade =
        bound && z > -1.4 && z < -0.035 ? edge : z < -1.4 ? sideColor : base;
      paint.setXYZ(i, shade.r, shade.g, shade.b);
    }
    function curvedPlate(points: number[][], c: string, z = 0.02, depth = 0.7) {
      const path = new T.Shape();
      path.moveTo(points[0][0], -points[0][1]);
      for (const [x, y, a, b, u, v] of points.slice(1)) {
        if (u === undefined) path.lineTo(x, -y);
        else path.bezierCurveTo(x, -y, a, -b, u, -v);
      }
      part(
        new T.ExtrudeGeometry(path, {
          depth,
          bevelEnabled: false,
          curveSegments: 10,
        }),
        c,
        0,
        0,
        z,
      );
    }
    if (strat) {
      curvedPlate(
        [
          [-6, 34],
          [-20, 27, -8, 41, -13, 58],
          [-19, 73, -22, 88, -10, 87],
          [-10, 83],
          [11, 83],
          [11, 87],
          [21, 86, 29, 100, 34, 97],
          [39, 90, 25, 73, 25, 62],
          [24, 51, 35, 42, 31, 31],
          [30, 27, 28, 27, 28, 31],
          [26, 45, 13, 45, 6, 40],
        ],
        "#f5f0db",
      );
      for (const [x, y] of [
        [-11, 36],
        [-16, 73],
        [-12, 85],
        [10, 43],
        [29, 32],
        [27, 46],
        [28, 78],
        [33, 95],
      ])
        disc(x, y, 0.82, 0.59, 0.24, "#898579");
    }
    if (breeze) {
      curvedPlate(
        [
          [-7, 34],
          [-14, 30, -12, 43, -13, 58],
          [-15, 70, -20, 85, -9, 84],
          [-10, 81],
          [11, 81],
          [11, 85],
          [19, 88, 25, 99, 32, 99],
          [38, 96, 27, 78, 25, 65],
          [23, 51, 31, 41, 29, 28],
          [28, 26],
          [27, 40, 16, 44, 6, 39],
        ],
        "#f7f7ed",
      );
      for (const [x, y] of [
        [-10, 36],
        [-14, 66],
        [-12, 82],
        [11, 42],
        [28, 30],
        [26, 52],
        [26, 79],
        [31, 96],
      ])
        disc(x, y, 0.83, 0.55, 0.22, "#858986");
    } else if (type === "Double" || bass) {
      curvedPlate(
        [
          [-5, 34],
          [-20, 33, -20, 23, -20, 11],
          [-34, 28, -22, 42, -20, 54],
          [-19, 63, -26, 71, -21, 77],
          [-17, 82, -12, 83, -9, 83],
          [10, 83],
          [14, 93, 21, 104, 29, 102],
          [37, 97, 27, 83, 23, 73],
          [17, 57, 30, 43, 24, 27],
          [19, 39, 12, 40, 5, 39],
        ],
        bass ? "#502923" : ivory,
      );
    }
    if (tele) {
      // Route the pickguard around the bridge and rounded switch plate.
      curvedPlate(
        [
          [-6, 28],
          [-18, 31, -22, 53, -20, 70],
          [-11, 70],
          [-11, 68],
          [11, 68],
          [11, 70],
          [18, 70],
          [19, 65, 26, 65, 27, 70],
          [30, 70],
          [27, 65, 25, 62, 25, 57],
          [25, 47, 32, 42, 32, 32],
          [32, 25, 28, 20, 26, 26],
          [22, 40, 12, 43, 6, 37],
          [5, 30],
        ],
        "#f2efda",
      );
      for (const [x, y] of [
        [-18, 50],
        [-18, 68],
        [14, 68],
        [27, 44],
        [28, 27],
        [11, 41],
      ])
        disc(x, y, 0.8, 0.67, 0.22, "#82837a");
      box(0, 81.5, 0.6, 21, 26, 1.2, chrome, 0.5);
      for (const x of [-10, 10]) box(x, 81.5, 1.5, 0.7, 25, 1, "#939799");
      for (const x of [-8, 0, 8]) disc(x, 82, 1.23, 0.65, 0.2, "#545252");
      curvedPlate(
        [
          [19, 70.5],
          [19, 65.2, 27, 65.2, 27, 70.5],
          [27, 102.5],
          [27, 107.8, 19, 107.8, 19, 102.5],
        ],
        chrome,
        0,
        1.6,
      );
      for (const y of [70.5, 102.5]) {
        disc(23, y, 1.65, 0.68, 0.2, "#686968");
      }
      box(23, 77, 1.7, 1, 10, 0.4, black);
      box(23, 75, 3, 2.6, 4, 3, black, 0.8);
      box(0, 123.6, -5, 3, 1.6, 3, chrome, 0.5);
      box(-21, 17.5, -5, 3, 2, 3, chrome, 0.5);
    }
    if (type === "Jazz") {
      curvedPlate(
        [
          [-5, 37],
          [-18, 37, -22, 30, -20, 14],
          [-41, 38, -20, 45, -22, 63],
          [-23, 73, -33, 79, -30, 87],
          [-26, 94, -11, 93, -8, 92],
          [10, 92],
          [16, 96, 23, 107, 32, 101],
          [40, 95, 26, 78, 23, 65],
          [18, 51, 31, 40, 30, 22],
          [19, 37, 12, 37, 5, 37],
        ],
        "#662b24",
      );
      for (const y of [40, 47, 54]) box(-18, y, 1.3, 2.7, 4, 1.5, black, 0.4);
      disc(20, 46, 1.7, 2.6, 2, chrome);
      disc(20, 46, 3.2, 1.3, 1.5, ivory);
      curvedPlate(
        [
          [-11, 98],
          [11, 98],
          [9, 112],
          [0, 117],
          [-9, 112],
        ],
        chrome,
      );
      box(0, 106, 1.8, 16, 3, 2, black, 0.4);
    }
    if (type === "SG")
      curvedPlate(
        [
          [-6, 39],
          [-15, 39, -21, 35, -24, 30],
          [-25, 43, -14, 52, -15, 68],
          [-16, 78, -21, 84, -15, 87],
          [12, 87],
          [25, 75, 15, 58, 21, 45],
          [24, 33],
          [18, 39, 12, 41, 6, 41],
        ],
        black,
      );
    if (type === "LP" || type === "Hollow") {
      curvedPlate(
        [
          [8, 42],
          [22, 55],
          [17, 65, 16, 74, 11, 81],
          [9, 81],
        ],
        type === "LP" ? ivory : black,
      );
      if (type === "LP") {
        disc(-18, 34, 0.8, 4, 1.6, ivory);
        disc(-18, 34, 2, 1.4, 2, black);
      } else
        for (const side of [-1, 1]) {
          const sx = (v: number) => v * side;
          curvedPlate(
            [
              [sx(22), 61],
              [sx(19), 69, sx(31), 74, sx(30), 88],
              [sx(34), 75, sx(22), 69, sx(22), 61],
            ],
            "#24170f",
          );
          disc(sx(22), 61, 0.55, 1.9, 1, black);
          disc(sx(30), 88, 0.55, 1.9, 1, black);
          box(sx(26), 74, 0.8, 5, 1, 1, black);
        }
    }
    if (folk) {
      curvedPlate(
        [
          [14, 42],
          [28, 53, 29, 72, 16, 78],
          [9, 76],
          [19, 64, 20, 54, 14, 42],
        ],
        "#572a20",
      );
      for (const [r, c] of [
        [15, black],
        [14, ivory],
        [13, black],
        [12, maple],
        [11.5, "#241810"],
      ] as const)
        disc(0, 54, (16 - r) * 0.13, r, 0.35, c);
    }
    const frets = prs || superstrat ? 24 : folk || bass ? 20 : 22;
    const end = 88 - 168 * 2 ** (-frets / 12) + 1;
    const nut = count === 7 ? 6.3 : 5.3,
      heel = count === 7 ? 7.9 : 6.65;
    const board = [
      [-nut, -80],
      [nut, -80],
      [heel, end],
      [-heel, end],
    ];
    plate(board, -6, 8, maple);
    plate(board, 2, 1.5, tele ? "#edbe80" : "#39251e");
    box(0, -80, 4, nut * 2, 1.3, 1.8, ivory);
    for (let n = 1; n <= frets; n++) {
      const y = 88 - 168 * 2 ** (-n / 12);
      box(
        0,
        y,
        3.68,
        2 * (nut + ((heel - nut) * (y + 80)) / (end + 80)),
        0.35,
        0.42,
        chrome,
      );
      if ([3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(n)) {
        const mid = y - (88 - y) * 0.0297;
        if (["LP", "SG", "Hollow"].includes(type))
          plate(
            [
              [-3.3, mid - 1.1],
              [3.3, mid - 1.1],
              [4, mid + 1.1],
              [-4, mid + 1.1],
            ],
            3.5,
            0.12,
            ivory,
          );
        else if (prs) {
          const span = n === 12 ? 1.16 : n >= 19 ? 0.8 : 1;
          const height = Math.min(1, (88 - y) * 0.017);
          const bird = [
            [-4.3, -1.4],
            [-2, -0.94],
            [-0.55, -0.12],
            [-0.22, -0.81],
            [0.23, -1.09],
            [0.82, -0.8],
            [0.44, -0.63],
            [0.38, -0.06],
            [2, -1.02],
            [4.25, -1.43],
            [2.85, -0.21],
            [1.5, 0.48],
            [0.5, 0.55],
            [0.9, 1.36],
            [0, 1.03],
            [-0.85, 1.36],
            [-0.44, 0.5],
            [-1.65, 0.45],
            [-3, -0.32],
          ];
          plate(
            bird.map(([x, v]) => [x * span, mid + v * height]),
            3.51,
            0.1,
            "#e6edf1",
          );
        } else
          for (const x of n % 12 ? [superstrat ? -4 : 0] : [-2.5, 2.5])
            disc(x, mid, 3.55, 0.85, 0.14, tele ? black : ivory);
      }
    }
    if (tele) {
      curvedPlate(
        [
          [-nut, -80],
          [-9, -82, -10, -85, -8, -90],
          [1, -122],
          [2, -129, 12, -128, 11, -121],
          [11, -118, 7, -117, 8, -114],
          [13, -104, 5, -98, nut, -84],
          [nut, -80],
        ],
        maple,
        -6,
        7.8,
      );
      disc(0, -84, 1.86, 1.45, 0.2, "#624328");
    } else if (strat) {
      curvedPlate(
        [
          [-nut, -80],
          [-5, -83, -11, -83, -10, -88],
          [-1, -120],
          [2, -131, 17, -129, 16, -119],
          [16, -115, 8, -116, 10, -108],
          [11, -101, 16, -96, 14, -90],
          [9, -90, 6, -86, nut, -80],
        ],
        "#e1b880",
        -6,
        7.8,
      );
      disc(0, -83, 1.9, 1.25, 0.28, "#765131");
    } else if (breeze) {
      curvedPlate(
        [
          [-nut, -80],
          [-9, -87],
          [-5, -100],
          [-1, -117],
          [1, -128, 14, -131, 16, -122],
          [18, -116, 10, -112, 10, -107],
          [10, -94],
          [nut, -86],
          [nut, -80],
        ],
        maple,
        -6,
        7.8,
      );
      disc(10, -121, 1.9, 1.65, 0.2, "#6f5f42");
      disc(10, -121, 2.03, 0.8, 0.14, maple);
    } else if (prs) {
      curvedPlate(
        [
          [-nut, -80],
          [-6, -84, -9, -87, -11.6, -88],
          [-10, -89, -9.7, -91, -9.4, -95],
          [-7.4, -119],
          [-4, -115, -1, -114, 0, -114],
          [2, -114, 5, -115, 7.3, -117],
          [9.6, -94],
          [9.9, -90, 10, -89, 11.6, -88],
          [9, -87, 6, -84, nut, -80],
        ],
        "#18171c",
        -6,
        7.8,
      );
      plate(
        [
          [-2, -81],
          [0, -94],
          [2, -81],
        ],
        1.82,
        0.3,
        "#363338",
      );
      disc(0, -84, 2.2, 0.54, 0.35, chrome);
    } else {
      const head = superstrat
        ? [
            [-nut, -80],
            [-13, -126],
            [5, -103],
            [nut, -80],
          ]
        : inline
          ? [
              [-nut, -80],
              [-11, -113],
              [-10, -119],
              [-6, -122],
              [0, -122],
              [4, -118],
              [4, -113],
              [0, -107],
              [-1, -101],
              [0, -94],
              [nut, -85],
              [nut, -80],
            ]
          : [
              [-nut, -80],
              [-9, -88],
              [-9, -111],
              [-9, -118],
              [-5, -116],
              [0, -115],
              [5, -116],
              [9, -118],
              [9, -111],
              [9, -88],
              [nut, -80],
            ];
      plate(head, -6, 7.8, (inline && !superstrat) || folk ? maple : black);
    }
    function wire(
      x: number,
      y: number,
      z: number,
      X: number,
      Y: number,
      Z: number,
      r: number,
      c: string,
    ) {
      const axis = new T.Vector3(X - x, y - Y, Z - z);
      const g = new T.CylinderGeometry(r, r, axis.length(), 6);
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          axis.normalize(),
        ),
      );
      part(g, c, (x + X) / 2, (y + Y) / 2, (z + Z) / 2);
    }
    for (let i = 0; i < count; i++) {
      const side = inline || i < 3 ? -1 : 1,
        t = i / (count - 1),
        u = t - 0.5;
      const y =
        strat || breeze
          ? -89 - t * 30
          : tele
            ? -90 - t * 31
            : inline
              ? -87 - t * 28
              : -89 - (i < 3 ? i : 5 - i) * 10;
      const x =
        strat || breeze
          ? -6 + t * 9
          : tele
            ? -4.5 + t * 9
            : inline
              ? -3 - t * 5
              : side * (prs ? 6.7 - (i < 3 ? i : 5 - i) * 1.25 : 5.7);
      const neck = u * (nut * 2 - 2),
        bridge = u * (count === 7 ? 15 : 13);
      const radius = bass ? 0.24 : 0.14 - 0.055 * t;
      wire(neck, -80, 4.88, x, y, 3.4, radius, chrome);
      wire(neck, -80, 4.88, bridge, 88, 5.6, radius, chrome);
      if (["LP", "SG", "Jazz", "Hollow"].includes(type))
        wire(
          bridge,
          88,
          5.6,
          bridge,
          type === "Jazz" ? 106 : 98,
          2.9,
          radius,
          chrome,
        );
      box(x + side * 3.5, y, -2, 7, 1.6, 1.8, chrome);
      box(x + side * 7, y, -2, 3.4, 4.2, 2.6, chrome, 1);
      disc(x, y, 2.55, 1.45, 1.8, chrome);
      disc(x, y, 3.6, 0.85, 0.6, "#666665");
      if (tele) {
        wire(bridge, 89, 4.5, bridge, 93, 1.4, 0.32, "#74787a");
        disc(bridge, 93, 1.3, 0.55, 0.25, "#5e6162");
        disc(bridge, 88, 5.62, 0.39, 0.16, "#777b7e");
      }
      box(bridge, 88, 5.1, 1.45, 3, 1, chrome, 0.3);
    }
    for (const y of pickups(p)) {
      if (prs) {
        box(0, y, 1, 21.5, 12.8, 2, ivory, 0.52);
        box(0, y, 2.1, 17.8, 10.7, 0.5, "#141214", 0.2);
        for (const side of [-1, 1]) {
          const row = y + side * 2.52;
          const cream = side === (y < 65 ? -1 : 1);
          box(0, row, 3.28, 17.4, 4.87, 2.17, cream ? "#fff1cd" : "#151318", 1);
          for (let i = 0; i < 6; i++)
            disc(
              (i - 2.5) * 2.55,
              row,
              4.42,
              0.56,
              0.25,
              cream ? "#827969" : chrome,
            );
          for (const end of [-1, 1])
            disc(9.7 * side, y + end * 5.28, 2.06, 0.49, 0.2, "#544940");
          disc(9.74 * side, y, 2.12, 0.72, 0.32, chrome);
        }
        continue;
      }
      if (strat || breeze) {
        const dual = (burst || breeze) && y > 70;
        const angle = !dual && y > 70 ? -0.19 : 0;
        if (dual) box(0, y, 1.4, 19.4, 10, 1.6, black, 0.8);
        for (const offset of dual ? [-2.2, 2.2] : [0]) {
          box(
            0,
            y + offset,
            2.6,
            18.2,
            4.3,
            3.6,
            breeze ? "#f5f5ed" : "#f0e5bb",
            1.7,
            angle,
          );
          for (let i = 0; i < 6; i++) {
            const x = (i - 2.5) * 2.5;
            disc(
              x,
              y + offset - x * Math.tan(angle),
              4.43,
              0.61,
              0.23,
              "#726c5c",
            );
          }
        }
        for (const x of [-10.5, 10.5])
          disc(x, y - x * Math.tan(angle), 0.88, 0.63, 0.32, "#888379");
        continue;
      }
      if (tele && y < 70) {
        box(0, y, 2, 16, 3.8, 4, chrome, 1.85);
        for (const x of [-9, 9]) disc(x, y, 0.85, 0.6, 0.3, "#777978");
        continue;
      }
      const single =
        inline &&
        !superstrat &&
        !bass &&
        type !== "Jazz" &&
        !(type === "Double" && y > 70);
      const angle = tele ? -0.24 : single && y > 70 ? -0.17 : 0;
      const cover =
        superstrat || bass || tele
          ? black
          : single || type === "Jazz"
            ? ivory
            : chrome;
      const height = single ? 4.8 : bass ? 6 : 10.5;
      if (tele) box(0, y, 2.75, 18.5, 5, 3.3, black, 1.6, angle);
      else {
        box(
          0,
          y,
          1.45,
          22,
          height + 1.8,
          3,
          single || superstrat || type === "SG" || bass ? black : ivory,
          1,
          angle,
        );
        box(0, y, 3.45, 19, height, 1.9, cover, 0.9, angle);
      }
      if (superstrat) box(0, y, 4.43, 18, 0.55, 0.12, "#686663");

      for (let i = 0; i < count; i++) {
        const x = (i / (count - 1) - 0.5) * 13;
        disc(
          x,
          y -
            Math.sin(angle) * x +
            (single || bass || type === "Jazz" ? 0 : -2.4),
          4.5,
          0.56,
          0.27,
          cover === black ? chrome : "#494948",
        );
      }
    }
    box(
      0,
      88,
      2.4,
      folk ? 31 : 21,
      folk ? 7 : 5,
      4.8,
      folk ? "#43291d" : superstrat ? black : chrome,
      1,
    );
    if (prs) {
      box(0, 89, 1.05, 20, 10.6, 2.1, "#88878a", 0.56);
      box(0, 93.3, 2.5, 19, 1.35, 1.35, chrome, 0.25);
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 2.6;
        box(x, 91, 2.9, 1.95, 3.1, 1.6, chrome, 0.35);
        disc(x, 92, 3.75, 0.42, 0.23, "#464046");
        disc(x, 84.5, 2.18, 0.52, 0.22, black);
      }
      disc(12, 101, 0.6, 2.5, 1.2, "#70605c");
      disc(12, 101, 1.4, 2.1, 1, chrome);
      wire(12, 101, 1.9, 11, 99, 4.6, 0.65, chrome);
      disc(11, 99, 4.65, 1.04, 1, ivory);
      for (const [x, y] of [
        [18, 78],
        [25, 97],
      ]) {
        disc(x, y, 0.68, 3.4, 1.42, "#450f09");
        disc(x, y, 1.69, 2.98, 1.25, "#99280d");
        disc(x, y, 2.55, 2.15, 0.9, "#63180b");
        box(x, y - 1.5, 3.06, 0.44, 1.6, 0.14, "#f6bb58");
      }
      box(0, 123.5, -5, 3, 1.7, 3, chrome, 0.45);
      box(-24, 9, -5, 2.6, 1.7, 3, chrome, 0.45);
    }
    if (folk) box(0, 88, 5, 17, 1, 1, ivory);
    if (["LP", "Hollow", "SG"].includes(type))
      box(0, 98, 1.8, 21, 3.5, 3.6, chrome, 1);
    if (strat || breeze) {
      box(0, 88, 0.85, 21, 11, 1.7, chrome, 0.8);
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 2.6;
        box(x, 91, 2, 1.9, 3.6, 1.3, "#929694", 0.4);
        disc(x, 92, 2.72, 0.48, 0.2, "#555656");
      }
      if (!breeze)
        part(
          new T.SphereGeometry(1, 24, 12).scale(10, 4.5, 1.5),
          chrome,
          23,
          102,
          0,
          -0.62,
        );
      if (!breeze) {
        disc(23, 102, 1.49, 2.25, 0.42, "#8a8885");
        disc(23, 102, 1.75, 1.33, 0.25, black);
      }
      box(24, 75, 0.92, 0.75, 12, 0.4, "#655d50", 0, 0.64);
      box(23, 73, 2.5, 2.3, 3.6, 3.2, ivory, 0.8, 0.64);
      if (!breeze) {
        wire(9, 89, 4, 18, 72, 6, 0.53, chrome);
        wire(18, 72, 6, 18, 61, 6, 0.95, "#e9dbac");
      }
    }
    if (type === "Jazz") {
      const start = 106;
      wire(8, start, 3, 18, start - 13, 6, 0.6, chrome);
      wire(18, start - 13, 6, 20, start - 20, 6, 1.1, ivory);
    }
    const knobs =
      folk || prs
        ? []
        : type === "LP" || type === "SG"
          ? [
              [17, 86],
              [27, 91],
              [15, 99],
              [25, 104],
            ]
          : type === "Hollow"
            ? [
                [17, 90],
                [25, 95],
                [14, 102],
                [23, 108],
              ]
            : strat
              ? [
                  [17, 78],
                  [23, 85],
                  [30, 92],
                ]
              : bass
                ? [
                    [16, 78],
                    [22, 87],
                    [27, 96],
                  ]
                : tele
                  ? [
                      [23, 86],
                      [23, 100],
                    ]
                  : [
                      [22, 77],
                      [26, 91],
                    ];
    for (const [x, y] of knobs) {
      const c = tele
        ? chrome
        : superstrat || bass || type === "SG"
          ? black
          : inline
            ? ivory
            : "#834316";
      disc(x, y, 1.1, 3.35, 2.2, "#605648");
      disc(x, y, 2.5, 3.1, 1.45, c);
      disc(x, y, 3.35, 2.25, 0.5, c);
      box(x, y - 1.6, 3.7, 0.45, 1.8, 0.2, c === ivory ? black : ivory);
    }
  } else if (p.category === "Efek") {
    const mode = pedalType(p),
      board = mode === "board",
      treadle = mode === "treadle";
    const w = board ? 105 : 58,
      h = board ? 63 : 100;
    box(0, 0, -12, w, h, 24, p.color, 4);
    box(0, 0, -23, w - 3, h - 3, 5, black, 2);
    for (const sign of [-1, 1]) {
      part(
        new T.CylinderGeometry(5, 5, 5, 12).rotateZ(Math.PI / 2),
        chrome,
        (sign * w) / 2,
        -6,
        -10,
      );
      disc(sign * (w / 2 - 5), -h / 2 + 5, 0, 1.6, 1, chrome);
    }
    if (board) {
      box(-25, -9, 1, 39, 23, 3, black, 2);
      box(-25, -9, 3, 34, 18, 2, "#57cfbc");
      for (let i = 0; i < 4; i++)
        box(-36 + i * 7, -9, 4.2, 4, 6 + i * 2, 1, "#244b55");
    } else box(0, -32, 1, 49, 25, 3, black, 2);
    const n = board ? 4 : p.subcategory === "Fuzz" ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const x = board ? 7 + i * 11 : (i - (n - 1) / 2) * 15,
        y = board ? -11 : -32;
      disc(x, y, 6, board ? 4.7 : 6, 10, black);
      box(x, y - 2, 11.3, 1.3, 4, 0.8, ivory);
    }
    disc(0, board ? 7 : -11, 1, 2, 3, "#ff4633");
    if (treadle) {
      box(0, 23, 5, 54, 49, 10, p.color, 3);
      box(0, 24, 11, 46, 38, 3, black, 2);
      for (let i = 0; i < 9; i++) box(0, 10 + i * 3.5, 13, 40, 1, 1, "#464549");
    } else
      for (const x of board ? [-32, 0, 32] : [0]) {
        const y = board ? 18 : 28;
        disc(x, y, 2, 8, 4, black);
        disc(x, y, 6, 6, 8, chrome);
        disc(x, y, 11, 7, 3, ivory);
      }
  } else box(0, 0, 0, 60, 76, 16, p.color, 4);
  if (p.subcategory === "PRS-style")
    for (const part of parts.slice(1)) part.attributes.uv.array.fill(0);
  const result = mergeGeometries(parts);
  if (p.category === "Gitar") result.translate(0, 65, 0);
  return result.scale(0.008, 0.008, 0.008);
}
export function Instrument({
  product,
  ...props
}: {
  product: Product;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  const geometry = useMemo(() => buildInstrument(product), [product]);
  const high = useGame((s) => s.quality === "Tinggi");
  return (
    <mesh {...props} geometry={geometry} castShadow>
      <meshPhysicalMaterial
        map={product.subcategory === "PRS-style" ? mapleTexture() : null}
        vertexColors
        name="instrument-pbr"
        roughness={1}
        metalness={1}
        clearcoat={high ? 0.75 : 0}
        clearcoatRoughness={0.18}
        envMapIntensity={1.1}
        onBeforeCompile={instrumentPbrShader}
        customProgramCacheKey={() => "instrument-pbr-v1"}
      />
    </mesh>
  );
}
