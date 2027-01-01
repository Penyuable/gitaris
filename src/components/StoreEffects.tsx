"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { frameThrottle } from "@/game/store-lighting";
import { reflectionPass, reflectionViewCache } from "./reflection-pass";

// Bake studio highlights once for glossy finishes, including the product viewer.
export function StudioReflections({ indirect = true }: { indirect?: boolean }) {
  const { scene, gl, invalidate } = useThree();
  useLayoutEffect(() => {
    if (
      !gl.extensions.has("EXT_color_buffer_float") &&
      !gl.extensions.has("EXT_color_buffer_half_float")
    )
      return;
    const generator = new T.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.02, 0.1, 100, { size: 64 });
    room.dispose();
    generator.dispose();
    const previous = scene.environment,
      intensity = scene.environmentIntensity;
    scene.environment = target.texture;
    scene.environmentIntensity = 0.45;
    invalidate();
    return () => {
      scene.environment = previous;
      scene.environmentIntensity = intensity;
      target.dispose();
    };
  }, [scene, gl, invalidate]);
  useLayoutEffect(() => {
    scene.environmentIntensity = indirect ? 0.45 : 0.045;
    invalidate();
  }, [scene, invalidate, indirect]);
  return null;
}

// A separate, small mirror render keeps the main view sharp. The transparent
// finish leaves the wood grain and the floor occlusion visible underneath.
export function FloorReflection({
  extra,
  front,
  resolution,
  layout,
  hdr = true,
}: {
  extra: number;
  front: number;
  resolution: number;
  layout: string;
  hdr?: boolean;
}) {
  const revision = useRef(layout);
  const { gl, invalidate } = useThree();
  const floating =
    hdr &&
    (gl.extensions.has("EXT_color_buffer_float") ||
      gl.extensions.has("EXT_color_buffer_half_float"));
  useLayoutEffect(() => {
    revision.current = layout;
    invalidate();
  }, [layout, invalidate]);
  const mirror = useMemo(() => {
    const surface = new Reflector(
      new T.PlaneGeometry(11 + extra, 8.8 + front),
      {
        textureWidth: resolution,
        textureHeight: resolution,
        multisample: 0,
        clipBias: 0.001,
        shader: {
          uniforms: {
            color: { value: null },
            textureMatrix: { value: null },
            tDiffuse: { value: null },
            texel: {
              value: new T.Vector2(1.25 / resolution, 1.25 / resolution),
            },
          },
          vertexShader: `uniform mat4 textureMatrix;
 varying vec4 projected;
 void main(){
 projected=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
          fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 texel;
 varying vec4 projected;
 void main(){
 vec2 uv=projected.xy/projected.w;
 if(projected.w<=0.||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))discard;
 vec4 c=texture2D(tDiffuse,uv)*.2;
 c+=.12*(texture2D(tDiffuse,clamp(uv+vec2(texel.x,0.),0.,1.))+texture2D(tDiffuse,clamp(uv-vec2(texel.x,0.),0.,1.))+
 texture2D(tDiffuse,clamp(uv+vec2(0.,texel.y),0.,1.))+texture2D(tDiffuse,clamp(uv-vec2(0.,texel.y),0.,1.)));
 c+=.08*(texture2D(tDiffuse,clamp(uv+texel,0.,1.))+texture2D(tDiffuse,clamp(uv-texel,0.,1.))+
 texture2D(tDiffuse,clamp(uv+vec2(-texel.x,texel.y),0.,1.))+texture2D(tDiffuse,clamp(uv+vec2(texel.x,-texel.y),0.,1.)));
 if(c.a<.001)discard;
 gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a*.30);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
        },
      },
    );
    surface.getRenderTarget().texture.type = floating
      ? T.HalfFloatType
      : T.UnsignedByteType;
    const mat = surface.material as T.ShaderMaterial;
    mat.transparent = true;
    mat.depthWrite = false;
    surface.renderOrder = -1;
    const draw = surface.onBeforeRender;
    const refresh = reflectionViewCache();
    surface.onBeforeRender = function (...args) {
      const [renderer, scene, camera] = args;
      if (!refresh(camera, revision.current)) return;
      reflectionPass(scene, renderer, () => draw.apply(this, args));
    };
    return surface;
  }, [extra, front, resolution, floating]);
  useLayoutEffect(() => {
    // Expose the effective effect for renderer diagnostics and browser regressions.
    gl.domElement.dataset.floorReflection = String(resolution);
    gl.domElement.dataset.floorReflectionFormat = floating
      ? "half-float"
      : "rgba8";
    return () => {
      delete gl.domElement.dataset.floorReflection;
      delete gl.domElement.dataset.floorReflectionFormat;
    };
  }, [gl, resolution, floating]);
  useLayoutEffect(
    () => () => {
      mirror.geometry.dispose();
      mirror.dispose();
    },
    [mirror],
  );
  return (
    <primitive
      object={mirror}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[extra / 2, 0.029, front / 2]}
    />
  );
}

const vertexShader = `varying vec2 tex;
void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`;

// Extract and blur highlights at reduced resolution. Composite only the glow
// over the antialiased framebuffer, leaving text and base geometry untouched.
function makePostEffects(
  width: number,
  height: number,
  resolution: number,
  bloom: boolean,
  detail: boolean,
) {
  const frame = new T.FramebufferTexture(width, height);
  frame.minFilter = frame.magFilter = T.LinearFilter;
  const scale = Math.min(1, resolution / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale)),
    h = Math.max(1, Math.round(height * scale));
  const a = new T.WebGLRenderTarget(w, h, { depthBuffer: false });
  const b = a.clone();
  const shader = (input: T.Texture, body: string, add = false) =>
    new T.ShaderMaterial({
      uniforms: {
        source: { value: input },
        pixel: { value: new T.Vector2(1 / w, 1 / h) },
      },
      vertexShader,
      fragmentShader: `uniform sampler2D source;uniform vec2 pixel;varying vec2 tex;
 void main(){${body}}`,
      depthTest: false,
      depthWrite: false,
      transparent: add,
      blending: add ? T.AdditiveBlending : T.NoBlending,
    });
  const extract = shader(
    frame,
    `vec3 c=texture2D(source,tex).rgb;
 float light=dot(c,vec3(.25,.65,.10));
 gl_FragColor=vec4(c*vec3(1.,.86,.59)*smoothstep(.916,.975,light),1.);`,
  );
  const blur = (horizontal: boolean) =>
    shader(
      horizontal ? a.texture : b.texture,
      `
 vec2 d=pixel*${horizontal ? "vec2(1.,0.)" : "vec2(0.,1.)"};
 vec3 c=texture2D(source,tex).rgb*.227;
 c+=(texture2D(source,tex+d*1.385).rgb+texture2D(source,tex-d*1.385).rgb)*.316;
 c+=(texture2D(source,tex+d*3.231).rgb+texture2D(source,tex-d*3.231).rgb)*.0705;
 gl_FragColor=vec4(c,1.);`,
    );
  const horizontal = blur(true),
    vertical = blur(false);
  const overlay = shader(
    detail ? frame : a.texture,
    detail
      ? `
 vec3 c=texture2D(source,tex).rgb;
 vec3 n=texture2D(source,clamp(tex+vec2(0.,pixel.y),0.,1.)).rgb;
 vec3 s=texture2D(source,clamp(tex-vec2(0.,pixel.y),0.,1.)).rgb;
 vec3 e=texture2D(source,clamp(tex+vec2(pixel.x,0.),0.,1.)).rgb;
 vec3 w=texture2D(source,clamp(tex-vec2(pixel.x,0.),0.,1.)).rgb;
 vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));
 vec3 sharp=clamp(c+(c-(n+s+e+w)*.25)*.32,lo,hi);
 gl_FragColor=vec4(sharp${bloom ? "+texture2D(glow,tex).rgb*.72" : ""},1.);`
      : `gl_FragColor=vec4(texture2D(source,tex).rgb*.72,1.);`,
    !detail,
  );
  if (detail) {
    overlay.uniforms.pixel.value.set(1 / width, 1 / height);
    overlay.uniforms.glow = { value: a.texture };
    overlay.fragmentShader =
      "uniform sampler2D glow;\n" + overlay.fragmentShader;
  }
  const quad = new FullScreenQuad(extract);
  return {
    draw(gl: T.WebGLRenderer, refresh: boolean) {
      const auto = gl.autoClear;
      gl.autoClear = false;
      try {
        if (detail || (bloom && refresh)) gl.copyFramebufferToTexture(frame);
        if (bloom && refresh) {
          gl.setRenderTarget(a);
          quad.material = extract;
          quad.render(gl);
          gl.setRenderTarget(b);
          quad.material = horizontal;
          quad.render(gl);
          gl.setRenderTarget(a);
          quad.material = vertical;
          quad.render(gl);
        }
        gl.setRenderTarget(null);
        quad.material = overlay;
        quad.render(gl);
      } finally {
        gl.autoClear = auto;
        gl.setRenderTarget(null);
      }
    },
    dispose() {
      for (const resource of [
        frame,
        a,
        b,
        extract,
        horizontal,
        vertical,
        overlay,
        quad,
      ])
        resource.dispose();
    },
  };
}

export function StorePostEffects({
  resolution,
  fps,
  bloom,
  detail,
}: {
  resolution: number;
  fps: number;
  bloom: boolean;
  detail: boolean;
}) {
  const { gl, size, viewport } = useThree();
  const width = Math.floor(size.width * viewport.dpr),
    height = Math.floor(size.height * viewport.dpr);
  const effect = useMemo(
    () => makePostEffects(width, height, resolution, bloom, detail),
    [width, height, resolution, bloom, detail],
  );
  const refresh = useMemo(() => frameThrottle(fps), [fps, effect]);
  useLayoutEffect(() => () => effect.dispose(), [effect]);
  useLayoutEffect(() => {
    if (detail) gl.domElement.dataset.hdDetail = "active";
    return () => {
      delete gl.domElement.dataset.hdDetail;
    };
  }, [gl, detail]);
  useFrame(({ scene, camera }) => {
    gl.render(scene, camera);
    if (gl.domElement.width === width && gl.domElement.height === height)
      effect.draw(gl, refresh(performance.now()));
  }, 1);
  return null;
}
