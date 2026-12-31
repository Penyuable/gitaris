import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { createLabelProjector } from "../src/components/scene-label";

const size = { width: 800, height: 400 };
function label() {
  return { hidden: false, style: { transform: "" } } as HTMLElement;
}

test("label tracks movement and camera zoom without moving the character", () => {
  const camera = new PerspectiveCamera(90, 2, 0.1, 100);
  const character = new Vector3(0, 0, -10);
  const element = label();
  const project = createLabelProjector();
  project(element, camera, size, character, 2);
  assert.match(element.style.transform, /^translate3d\(400.00px,160.00px,/);
  assert.equal(character.y, 0);
  character.x = 2;
  project(element, camera, size, character);
  assert.match(element.style.transform, /^translate3d\(440.00px,200.00px,/);
  camera.zoom = 2;
  camera.updateProjectionMatrix();
  project(element, camera, size, character);
  assert.match(element.style.transform, /^translate3d\(480.00px,200.00px,/);
});

test("missing and replaced labels are safe and points behind the camera are hidden", () => {
  const project = createLabelProjector();
  const camera = new PerspectiveCamera(90, 2, 0.1, 100);
  const position = new Vector3(0, 0, -10);
  const original = label();
  project(original, camera, size, position);
  project(undefined, camera, size, position);
  const replacement = label();
  project(replacement, camera, size, position);
  assert.ok(replacement.style.transform);
  assert.equal(original.style.transform, replacement.style.transform);
  position.z = 2;
  project(replacement, camera, size, position);
  assert.ok(replacement.hidden);
  assert.ok(!original.hidden);
  position.z = -10;
  project(replacement, camera, size, position);
  assert.ok(!replacement.hidden);
});
