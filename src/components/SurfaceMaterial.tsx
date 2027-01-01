"use client";
import { useMemo } from "react";
import * as T from "three";
import { surfaceMapData, surfaceProfiles, type Surface } from "@/game/pbr";

const cache = new Map<
  Surface,
  { map: T.DataTexture; roughnessMap: T.DataTexture; normalMap: T.DataTexture }
>();
function textures(surface: Surface) {
  const existing = cache.get(surface);
  if (existing) return existing;
  const data = surfaceMapData(surface);
  const make = (pixels: Uint8Array, srgb = false) => {
    const texture = new T.DataTexture(pixels, data.size, data.size);
    texture.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.magFilter = T.LinearFilter;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  };
  const result = {
    map: make(data.albedo, true),
    roughnessMap: make(data.roughness),
    normalMap: make(data.normal),
  };
  cache.set(surface, result);
  return result;
}
export default function SurfaceMaterial({
  surface = "wood",
  color = "#ffffff",
  side = T.FrontSide,
}: {
  surface?: Surface;
  color?: string;
  side?: T.Side;
}) {
  const maps = useMemo(() => textures(surface), [surface]);
  const profile = surfaceProfiles[surface];
  return (
    <meshStandardMaterial
      {...maps}
      name={`pbr-${surface}`}
      color={color}
      side={side}
      roughness={profile.roughness}
      metalness={profile.metalness}
      normalScale={[profile.normal, profile.normal]}
      envMapIntensity={surface === "metal" ? 1.25 : 0.65}
    />
  );
}

export const instrumentPbrShader: T.MeshPhysicalMaterial["onBeforeCompile"] = (
  shader,
) => {
  const varying = "varying vec3 vSurfacePbr;\n";
  shader.vertexShader =
    "attribute vec3 surfacePbr;\n" + varying + shader.vertexShader;
  shader.vertexShader = shader.vertexShader.replace(
    "#include <begin_vertex>",
    "#include <begin_vertex>\nvSurfacePbr = surfacePbr;",
  );
  shader.fragmentShader = varying + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "#include <roughnessmap_fragment>",
      "#include <roughnessmap_fragment>\nroughnessFactor *= vSurfacePbr.x;",
    )
    .replace(
      "#include <metalnessmap_fragment>",
      "#include <metalnessmap_fragment>\nmetalnessFactor *= vSurfacePbr.y;",
    )
    .replace(
      "#include <lights_physical_fragment>",
      "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= vSurfacePbr.z;\n#endif",
    );
};
