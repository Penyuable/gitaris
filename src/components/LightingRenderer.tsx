"use client";
import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as T from "three";
import type { LightingSettings } from "@/stores/lighting-settings";

export function LightingRenderer({
  settings,
  dynamic,
  volumetric,
}: {
  settings: LightingSettings;
  dynamic: boolean;
  volumetric: boolean;
}) {
  const { gl, scene, invalidate } = useThree();
  useLayoutEffect(() => {
    const tone = gl.toneMapping,
      exposure = gl.toneMappingExposure;
    gl.toneMapping = settings.hdr
      ? T.ACESFilmicToneMapping
      : T.LinearToneMapping;
    gl.toneMappingExposure = settings.hdr ? 1 : 0.88;
    invalidate();
    return () => {
      gl.toneMapping = tone;
      gl.toneMappingExposure = exposure;
    };
  }, [gl, invalidate, settings.hdr]);
  useLayoutEffect(() => {
    // Recreate cached targets when switching filtering mode, not every frame.
    scene.traverse((object) => {
      if (object instanceof T.DirectionalLight && object.shadow.map) {
        object.shadow.map.dispose();
        object.shadow.map = null;
        object.shadow.needsUpdate = true;
      }
      if (object instanceof T.Mesh) {
        for (const material of Array.isArray(object.material)
          ? object.material
          : [object.material])
          material.needsUpdate = true;
      }
    });
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [gl, scene, invalidate, settings.softShadows, dynamic]);
  useLayoutEffect(() => {
    gl.domElement.dataset.lighting = JSON.stringify({
      ...settings,
      dynamic,
      volumetric,
      toneMapping: gl.toneMapping,
      shadowType: gl.shadowMap.type,
    });
    invalidate();
    return () => {
      delete gl.domElement.dataset.lighting;
    };
  }, [gl, invalidate, settings, dynamic, volumetric]);
  return null;
}

/** Artist-friendly light shafts: transparent cones, clipped above the floor. */
export function VolumetricBeams() {
  const { gl } = useThree();
  useLayoutEffect(() => {
    gl.domElement.dataset.volumetric = "active";
    return () => {
      delete gl.domElement.dataset.volumetric;
    };
  }, [gl]);
  return (
    <group userData={{ excludeFromReflection: true }}>
      {[-3.6, 0, 3.6].map((x) => (
        <mesh key={x} position={[x, 1.7, -2]} renderOrder={1}>
          <coneGeometry args={[1.15, 3.2, 24, 1, true]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            side={T.DoubleSide}
            toneMapped={false}
            uniforms={{ tint: { value: new T.Color("#ffe6ad") } }}
            vertexShader={`varying vec2 beamUv; varying vec3 worldPos; varying vec3 worldNormal;
          void main(){beamUv=uv; vec4 world=modelMatrix*vec4(position,1.);worldPos=world.xyz;worldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*world;}`}
            fragmentShader={`uniform vec3 tint; varying vec2 beamUv;varying vec3 worldPos;varying vec3 worldNormal;
          void main(){if(worldPos.y<.04)discard;float edge=smoothstep(.0,.65,abs(dot(normalize(worldNormal),normalize(cameraPosition-worldPos))));
          float falloff=pow(max(0.,sin(3.14159265*beamUv.y)),.8);gl_FragColor=vec4(tint,.065*edge*falloff);
          #include <colorspace_fragment>
          }`}
          />
        </mesh>
      ))}
    </group>
  );
}
