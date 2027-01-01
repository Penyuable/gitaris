"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { starField } from "@/game/night";

/** One batched point cloud: stars add no lights, shadow passes or Bloom passes. */
export default function NightSky({
  active,
  compact,
  opacity = 1,
}: {
  active: boolean;
  compact: boolean;
  opacity?: number;
}) {
  const group = useRef<THREE.Group>(null);
  const dpr = useThree((s) => s.viewport.dpr);
  const geometry = useMemo(() => {
    const data = starField(compact ? 2600 : 6000);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
    g.setAttribute("starSize", new THREE.BufferAttribute(data.sizes, 1));
    g.setAttribute("brightness", new THREE.BufferAttribute(data.brightness, 1));
    return g;
  }, [compact]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { pixelRatio: { value: 1 }, opacity: { value: 1 } },
        vertexShader: `attribute float starSize;attribute float brightness;uniform float pixelRatio;varying float light;
    void main(){light=brightness;gl_PointSize=starSize*pixelRatio;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform float opacity;varying float light;void main(){float d=length(gl_PointCoord-vec2(.5))*2.;float a=(1.-smoothstep(.15,1.,d))*light;
    vec3 tint=mix(vec3(.62,.77,1.),vec3(1.,.95,.78),light);gl_FragColor=vec4(tint,a*.9*opacity);
    #include <colorspace_fragment>
    }`,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useLayoutEffect(() => {
    material.uniforms.pixelRatio.value = Math.min(2, dpr);
  }, [dpr, material]);
  useLayoutEffect(() => {
    material.uniforms.opacity.value = opacity;
  }, [opacity, material]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  useFrame(({ camera }) => {
    if (active) group.current?.position.copy(camera.position);
  });
  return (
    <group
      ref={group}
      visible={active && opacity > 0.01}
      userData={{ excludeFromReflection: true }}
    >
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}
