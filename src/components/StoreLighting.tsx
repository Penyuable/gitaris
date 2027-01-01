import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { useGame } from "@/stores/game";
import { resizeShadowTargets } from "./reflection-pass";
import {
  floorLightmap,
  frameMonitor,
  wallLightmap,
  type Blocker,
} from "@/game/store-lighting";

export function FloorOcclusion({
  extra,
  front,
  projected,
  layout,
  density,
}: {
  extra: number;
  front: number;
  projected: boolean;
  layout: string;
  density: number;
}) {
  const mesh = useRef<T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>>(null);
  useLayoutEffect(() => {
    const plane = mesh.current!;
    const room = plane.parent!;
    room.updateWorldMatrix(true, true);
    const bounds = new T.Box3();
    const blockers: Blocker[] = [];
    function visit(node: T.Object3D) {
      if (node.userData.moving || node === plane) return;
      if (node instanceof T.Mesh && !(node instanceof T.InstancedMesh)) {
        const g = node.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        bounds.copy(g.boundingBox).applyMatrix4(node.matrixWorld);
        const { min, max } = bounds;
        if (min.y < 0.16 && max.y > 0.09)
          blockers.push({
            left: min.x,
            right: max.x,
            back: min.z,
            front: max.z,
            height: max.y,
          });
      }
      node.children.forEach(visit);
    }
    visit(room);
    const { pixels, w, h } = floorLightmap(
      extra,
      blockers,
      projected,
      front,
      density,
    );
    const map = new T.DataTexture(pixels, w, h);
    map.colorSpace = T.SRGBColorSpace;
    map.magFilter = map.minFilter = T.LinearFilter;
    map.needsUpdate = true;
    plane.material.map = map;
    plane.material.needsUpdate = true;
    return () => map.dispose();
  }, [extra, front, projected, layout, density]);
  return (
    <mesh
      ref={mesh}
      position={[extra / 2, 0.027, front / 2]}
      rotation={[-Math.PI / 2, 0, 0]}
      userData={{ excludeFromReflection: true }}
    >
      <planeGeometry args={[11 + extra, 8.8 + front]} />
      <meshBasicMaterial transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function WallAO({
  width,
  corner,
  position,
  rotation = [0, 0, 0],
}: {
  width: number;
  corner: "left" | "right";
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const map = useMemo(() => {
    const { pixels, w, h } = wallLightmap(width, 3.2, corner);
    const texture = new T.DataTexture(pixels, w, h);
    texture.colorSpace = T.SRGBColorSpace;
    texture.magFilter = texture.minFilter = T.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }, [width, corner]);
  useLayoutEffect(() => () => map.dispose(), [map]);
  return (
    <mesh
      position={position}
      rotation={rotation}
      userData={{ excludeFromReflection: true }}
    >
      <planeGeometry args={[width, 3.2]} />
      <meshBasicMaterial
        map={map}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

export function WallOcclusion({
  extra,
  front,
}: {
  extra: number;
  front: number;
}) {
  return (
    <group>
      <WallAO
        width={11.4 + extra}
        corner="left"
        position={[extra / 2, 1.6, -4.305]}
      />
      <WallAO
        width={8.9 + front}
        corner="right"
        position={[-5.505, 1.6, front / 2]}
        rotation={[0, Math.PI / 2, 0]}
      />
    </group>
  );
}

// A soft, radial contact patch moves with each person even without shadow maps.
export function SoftShadow({
  width,
  depth,
  opacity,
  y,
}: {
  width: number;
  depth: number;
  opacity: number;
  y: number;
}) {
  const enabled = useGame((s) => s.lighting.contactShadows);
  const map = useMemo(() => {
    const data = new Uint8Array(64 * 64 * 4).fill(255);
    for (let i = 0; i < 4096; i++) {
      const r = Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32;
      data[4 * i + 3] = 255 * Math.max(0, 1 - r * r) ** 3;
    }
    const texture = new T.DataTexture(data, 64, 64);
    texture.magFilter = texture.minFilter = T.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }, []);
  useLayoutEffect(() => () => map.dispose(), [map]);
  return enabled ? (
    <mesh
      position={[0, y, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      userData={{ excludeFromReflection: true }}
    >
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial
        map={map}
        transparent
        opacity={opacity}
        depthWrite={false}
        color="#38231b"
      />
    </mesh>
  ) : null;
}

export function AdaptiveResolution({
  reduce,
  minFPS = 27,
}: {
  reduce: () => void;
  minFPS?: number;
}) {
  const sample = useMemo(() => frameMonitor(minFPS), [minFPS]);
  useFrame((_, dt) => {
    if (sample(document.hidden ? 0 : dt)) reduce();
  });
  return null;
}

export function ShadowBudget({
  layout,
  mapSize,
}: {
  layout: string;
  mapSize: number;
}) {
  const { gl, scene, invalidate } = useThree();
  useLayoutEffect(() => {
    const previous = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
    return () => {
      gl.shadowMap.autoUpdate = previous;
      gl.shadowMap.needsUpdate = true;
    };
  }, [gl, invalidate]);
  // Only furniture casts shadow-map shadows. People have frame-synchronous
  // contact decals, so an unchanged shop can reuse this map without stuttering.
  useLayoutEffect(() => {
    resizeShadowTargets(scene);
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [gl, scene, invalidate, layout, mapSize]);
  return null;
}
