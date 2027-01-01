import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Scene,
  Group,
  PerspectiveCamera,
  DirectionalLight,
  WebGLRenderTarget,
} from "three";
import {
  reflectionPass,
  reflectionViewCache,
  resizeShadowTargets,
} from "../src/components/reflection-pass";

test("static floor reflections reuse the view until camera, zoom or layout changes", () => {
  const camera = new PerspectiveCamera(36, 1.6, 0.1, 1000);
  camera.position.set(13, 12, 17);
  camera.updateMatrixWorld();
  const update = reflectionViewCache();
  assert.equal(update(camera, "shop"), true);
  for (let i = 0; i < 120; i++) assert.equal(update(camera, "shop"), false);
  camera.position.x += 0.001;
  camera.updateMatrixWorld();
  assert.equal(update(camera, "shop"), true);
  assert.equal(update(camera, "shop"), false);
  camera.zoom = 1.1;
  camera.updateProjectionMatrix();
  assert.equal(update(camera, "shop"), true);
  assert.equal(update(camera, "new-rack"), true);
  assert.equal(update(camera, "new-rack"), false);
});
test("reflection capture excludes sky, stars, contact decals and moving people only", () => {
  const scene = new Scene();
  const sky = new Group(),
    person = new Group(),
    decal = new Group(),
    furniture = new Group(),
    hiddenSky = new Group();
  sky.userData.excludeFromReflection = true;
  decal.userData.excludeFromReflection = true;
  person.userData.moving = true;
  hiddenSky.userData.excludeFromReflection = true;
  hiddenSky.visible = false;
  scene.add(sky, person, decal, furniture, hiddenSky);
  let alpha = 1;
  const renderer = {
    getClearAlpha: () => alpha,
    setClearAlpha: (n: number) => {
      alpha = n;
    },
    shadowMap: { needsUpdate: true },
  };
  const result = reflectionPass(scene, renderer, () => {
    assert.equal(sky.visible, false);
    assert.equal(person.visible, false);
    assert.equal(decal.visible, false);
    assert.equal(furniture.visible, true);
    assert.equal(hiddenSky.visible, false);
    assert.equal(alpha, 0);
    assert.equal(renderer.shadowMap.needsUpdate, false);
    return "rendered";
  });
  assert.equal(result, "rendered");
  assert.equal(sky.visible, true);
  assert.equal(person.visible, true);
  assert.equal(decal.visible, true);
  assert.equal(hiddenSky.visible, false);
  assert.equal(alpha, 1);
  assert.equal(renderer.shadowMap.needsUpdate, true);
});
test("a failed reflected render restores sky visibility, clear alpha and shadow state", () => {
  const scene = new Scene();
  const sky = new Group();
  sky.userData.excludeFromReflection = true;
  scene.add(sky);
  let alpha = 0.5;
  const renderer = {
    getClearAlpha: () => alpha,
    setClearAlpha: (n: number) => {
      alpha = n;
    },
    shadowMap: { needsUpdate: false },
  };
  assert.throws(() =>
    reflectionPass(scene, renderer, () => {
      throw Error("render failed");
    }),
  );
  assert.equal(sky.visible, true);
  assert.equal(alpha, 0.5);
  assert.equal(renderer.shadowMap.needsUpdate, false);
});

test("shadow target is recreated when graphics quality changes its resolution", () => {
  const scene = new Scene();
  const light = new DirectionalLight();
  scene.add(light);
  light.shadow.mapSize.set(1024, 1024);
  const map = new WebGLRenderTarget(1024, 1024);
  light.shadow.map = map;
  let disposed = 0;
  map.addEventListener("dispose", () => {
    disposed++;
  });
  resizeShadowTargets(scene);
  assert.equal(light.shadow.map, map);
  assert.equal(disposed, 0);
  light.shadow.mapSize.set(768, 768);
  resizeShadowTargets(scene);
  assert.equal(disposed, 1);
  assert.equal(light.shadow.map, null);
  assert.equal(light.shadow.needsUpdate, true);
  resizeShadowTargets(scene);
  assert.equal(disposed, 1);
});
