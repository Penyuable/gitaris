"use client";
import { useMemo } from "react";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Product } from "@/game/catalog";
import { style, outlines, pickups, pedalType } from "@/game/instruments";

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
  ) {
    const mesh = g.index ? g.toNonIndexed() : g;
    mesh.rotateZ(angle).translate(x, -y, z);
    const color = new T.Color(c);
    const colors = new Float32Array(mesh.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    mesh.setAttribute("color", new T.BufferAttribute(colors, 3));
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
      folk = type === "Folk",
      inline = ["Strat", "Jazz", "Tele"].includes(type);
    const shape = new T.Shape();
    shape.moveTo(0, -130);
    for (const [a, b, c, d, e, f] of outlines[type])
      shape.bezierCurveTo(a, -b, c, -d, e, -f);
    const bevel = type === "SG" ? 3 : type === "PRS" ? 2.5 : 1.25;
    const depth = folk ? 24 : type === "SG" ? 8 : 11;
    part(
      new T.ExtrudeGeometry(shape, {
        depth: depth - 3,
        curveSegments: 12,
        bevelThickness: 1.5,
        bevelSize: bevel,
        bevelSegments: 3,
      }),
      p.color,
      0,
      0,
      1.5 - depth,
    );
    if (type === "LP" || type === "PRS") {
      const rim = new T.ExtrudeGeometry(shape, {
        depth: 0.5,
        bevelEnabled: false,
      });
      part(rim, ivory, 0, 0, 0);
      part(
        new T.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }).scale(
          0.966,
          0.974,
          1,
        ),
        p.color,
        0,
        1.8,
        0.5,
      );
    }
    if (inline)
      plate(
        type === "Tele"
          ? [
              [-6, 19],
              [-24, 25],
              [-27, 39],
              [-18, 58],
              [-23, 78],
              [13, 78],
              [24, 56],
              [28, 36],
              [16, 40],
              [5, 34],
            ]
          : [
              [-6, 30],
              [-19, 18],
              [-24, 37],
              [-17, 59],
              [-23, 79],
              [-12, 86],
              [9, 86],
              [24, 104],
              [32, 99],
              [22, 69],
              [24, 38],
              [13, 37],
              [6, 32],
            ],
        0,
        1.3,
        type === "Jazz" ? "#692f23" : ivory,
      );
    if (type === "SG")
      plate(
        [
          [-17, 39],
          [-12, 81],
          [10, 89],
          [25, 77],
          [18, 55],
          [20, 37],
          [0, 39],
        ],
        0,
        1.2,
        black,
      );
    if (type === "LP")
      plate(
        [
          [8, 39],
          [24, 55],
          [13, 80],
          [8, 80],
        ],
        1.1,
        0.6,
        ivory,
      );
    if (folk) {
      disc(0, 53, 0.6, 14, 1, ivory);
      disc(0, 53, 1.2, 12, 1, black);
    }
    const end = type === "PRS" ? 46 : 41;
    box(0, (end - 80) / 2, -2, 12, end + 80, 9, maple, 1);
    box(
      0,
      (end - 80) / 2,
      3,
      12,
      end + 80,
      1.5,
      type === "Tele" ? maple : "#432820",
    );
    box(0, -80, 4, 12, 1.8, 2, ivory);
    for (let n = 1; n <= (type === "PRS" ? 24 : 22); n++) {
      const y = 88 - 168 * 2 ** (-n / 12);
      box(0, y, 4, 12, 0.48, 0.45, chrome);
      if ([3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(n)) {
        if (type === "LP" || type === "SG")
          box(0, y - 2, 3.9, 8, 2.3, 0.35, ivory);
        else
          for (const x of n % 12 ? [0] : [-2, 2])
            disc(x, y - 2, 3.9, 0.95, 0.4, ivory);
      }
    }
    plate(
      inline
        ? [
            [-6, -79],
            [-10, -117],
            [-8, -124],
            [1, -126],
            [7, -122],
            [7, -116],
            [1, -108],
            [1, -95],
            [6, -87],
            [6, -79],
          ]
        : [
            [-6, -79],
            [-10, -89],
            [-9, type === "PRS" ? -111 : -118],
            [0, type === "PRS" ? -122 : -115],
            [9, type === "PRS" ? -111 : -118],
            [10, -89],
            [6, -79],
          ],
      -6,
      8,
      inline || folk ? maple : black,
    );
    const count =
      p.subcategory === "Bass" ? 4 : p.model === "Nova Seven" ? 7 : 6;
    for (let i = 0; i < count; i++) {
      const side = inline || i < 3 ? -1 : 1;
      const y = inline
        ? -87 - (i * 30) / (count - 1)
        : -89 - (i < 3 ? i : 5 - i) * 10;
      const x = (i / (count - 1) - 0.5) * 9;
      const tuner = side * (inline ? 4 : 6);
      const length = -80 - y;
      box(
        (x + tuner) / 2,
        (y - 80) / 2,
        3.85,
        0.29,
        Math.hypot(length, x - tuner),
        0.2,
        chrome,
        0,
        Math.atan2(x - tuner, length),
      );
      box(side * 7, y, -2, 6, 1.8, 2, chrome);
      if ((!inline && !folk) || type === "Jazz") {
        const tail = type === "Jazz" ? 110 : 98;
        box(x, (tail + 88) / 2, 4, 0.31, tail - 88, 0.3, black);
      }
      box(x, 88, 5.6, 1.1, 3, 0.65, black);
      box(side * (inline ? 10 : 11), y, -2, 6, 4, 3, chrome, 1);
      disc(side * (inline ? 4 : 6), y, 2.8, 1.65, 2, chrome);
      box(
        ((i - (count - 1) / 2) * 9) / (count - 1),
        4,
        5.45,
        0.34,
        168,
        0.2,
        chrome,
      );
    }
    for (const y of pickups(p)) {
      const angle = inline && type !== "Jazz" && y > 70 ? -0.19 : 0;
      const single = inline && type !== "Jazz";
      box(
        0,
        y,
        2.7,
        22,
        single ? 5 : 12,
        2.4,
        single ? black : ivory,
        1,
        angle,
      );
      box(
        0,
        y,
        4,
        19,
        single ? 4 : 10,
        1,
        type === "Jazz" || single ? ivory : type === "PRS" ? black : chrome,
        1,
        angle,
      );
      for (let i = 0; i < count; i++) {
        const x = (i / (count - 1) - 0.5) * 15;
        disc(x, y - angle * x, 4.7, 0.6, 0.5, black);
      }
    }
    box(0, 88, 3, 23, folk ? 6 : 5, 5, folk ? black : chrome, 1);
    if (!folk) {
      if (!inline || type === "Jazz")
        box(
          0,
          type === "Jazz" ? 110 : 98,
          2,
          21,
          type === "Jazz" ? 14 : 4,
          4,
          chrome,
          1,
        );
      if (type === "Tele") {
        box(24, 83, 1, 8, 36, 2, chrome, 2);
        box(0, 82, 1, 25, 20, 1.5, chrome, 1);
      }
      if (type === "LP") {
        disc(-19, 34, 1.5, 4, 1.6, ivory);
        disc(-19, 34, 3, 1.6, 3, black);
      }
      if (type === "Jazz" || type === "Strat") {
        box(13, 90, 6, 1.2, 26, 1.2, chrome, 0, 0.52);
        box(20, 102, 6, 2.5, 7, 2.5, ivory, 1, 0.52);
      }
      const knobs =
        type === "LP" || type === "SG"
          ? [
              [18, 87],
              [29, 92],
              [16, 101],
              [27, 106],
            ]
          : type === "Strat"
            ? [
                [16, 78],
                [21, 88],
                [26, 98],
              ]
            : [
                [23, 79],
                [24, 94],
              ];
      for (const [x, y] of knobs) {
        disc(x, y, 3, 3.5, 4, inline ? ivory : "#663717");
        disc(x, y, 5.2, 2, 0.6, chrome);
      }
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
  return (
    <mesh {...props} geometry={geometry} castShadow>
      <meshStandardMaterial vertexColors roughness={0.32} metalness={0.16} />
    </mesh>
  );
}
