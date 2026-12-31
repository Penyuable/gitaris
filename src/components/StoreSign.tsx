"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

type SignKind = "wall" | "counter" | "poster" | "mat";

const signs: Record<
  SignKind,
  {
    size: [number, number];
    position: [number, number, number];
    rotation: [number, number, number];
    color: string;
  }
> = {
  wall: {
    size: [3.6, 0.48],
    position: [-1.5, 2.6, -4.1],
    rotation: [0, 0, 0],
    color: "#f0e5cb",
  },
  counter: {
    size: [1.8, 0.58],
    position: [-3.8, 0.64, 2.308],
    rotation: [0, 0, 0],
    color: "#e6e7d0",
  },
  poster: {
    size: [1.24, 1.04],
    position: [-5.37, 2.1, 2.5],
    rotation: [0, Math.PI / 2, 0],
    color: "#526140",
  },
  mat: {
    size: [1.85, 0.67],
    position: [0, 0.066, 3.5],
    rotation: [-Math.PI / 2, 0, 0],
    color: "#e3e0c9",
  },
};

function createArtwork(
  kind: SignKind,
  name: string,
  logo?: HTMLImageElement,
): HTMLCanvasElement {
  const spec = signs[kind];
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = Math.round((canvas.width * spec.size[1]) / spec.size[0]);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D tidak tersedia untuk tulisan toko.");
  const slot = logo ? canvas.height * 0.88 : 0;
  if (logo) {
    const side = slot * 0.9;
    const scale = side / Math.max(logo.width, logo.height);
    const w = logo.width * scale,
      h = logo.height * scale;
    ctx.drawImage(
      logo,
      canvas.width * 0.04 + (side - w) / 2,
      (canvas.height - h) / 2,
      w,
      h,
    );
  }
  const brandFont = 'system-ui, "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = spec.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Fit every line within the physical sign. No CSS perspective or remote font
  // is involved; the same plane, depth and camera projection apply as the furniture.
  const line = (
    text: string,
    y: number,
    size: number,
    font = "Arial",
    weight = "400",
  ) => {
    let pixels = canvas.height * size;
    ctx.font = `${weight} ${pixels}px ${font}`;
    const measured = ctx.measureText(text).width;
    if (measured > canvas.width * 0.9 - slot)
      pixels *= (canvas.width * 0.9 - slot) / measured;
    ctx.font = `${weight} ${pixels}px ${font}`;
    ctx.fillText(text, (canvas.width + slot) / 2, canvas.height * y);
  };
  if (kind === "wall") {
    line(name.toUpperCase(), 0.35, 0.62, brandFont, "800");
    line("GUITARS & GOOD COMPANY", 0.87, 0.16);
  } else if (kind === "counter") {
    line(name, 0.38, 0.73, brandFont, "800");
    line("find your sound.", 0.86, 0.15);
  } else if (kind === "poster") {
    line("MAKE", 0.19, 0.24, "Arial", "700");
    line("SOME", 0.48, 0.24, "Arial", "700");
    line("noise.", 0.79, 0.31, brandFont, "800");
  } else {
    line("GOOD VIBES", 0.4, 0.27, "Arial", "600");
    line("ONLY", 0.77, 0.17);
  }
  return canvas;
}

export default function StoreSign({
  kind,
  name = "Senar Music Store",
  logo,
}: {
  kind: SignKind;
  name?: string;
  logo?: string;
}) {
  const gl = useThree((s) => s.gl);
  const texture = useMemo(() => {
    const map = new THREE.CanvasTexture(createArtwork(kind, name));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return map;
  }, [kind, name, gl]);
  useEffect(() => {
    if (!logo) return;
    const image = new Image();
    image.onload = () => {
      texture.image = createArtwork(kind, name, image);
      texture.needsUpdate = true;
    };
    image.src = logo;
    return () => {
      image.onload = null;
      texture.image = createArtwork(kind, name);
      texture.needsUpdate = true;
    };
  }, [texture, logo, kind, name]);
  useEffect(() => () => texture.dispose(), [texture]);
  const spec = signs[kind];
  return (
    <mesh position={spec.position} rotation={spec.rotation} raycast={() => {}}>
      <planeGeometry args={spec.size} />
      <meshBasicMaterial
        map={texture}
        transparent
        alphaTest={0.08}
        depthTest
        depthWrite={false}
        toneMapped={false}
        polygonOffset
        polygonOffsetFactor={-1}
        polygonOffsetUnits={-1}
      />
    </mesh>
  );
}
