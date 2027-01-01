import {
  DirectionalLight,
  Matrix4,
  type Camera,
  type Object3D,
  type WebGLRenderer,
} from "three";

/** A cached planar view is valid only for this camera and static shop layout. */
export function reflectionViewCache() {
  const view = new Matrix4(),
    projection = new Matrix4();
  let ready = false,
    lastLayout = "";
  return (
    camera: Pick<Camera, "matrixWorld" | "projectionMatrix">,
    layout: string,
  ) => {
    if (
      ready &&
      lastLayout === layout &&
      view.equals(camera.matrixWorld) &&
      projection.equals(camera.projectionMatrix)
    )
      return false;
    view.copy(camera.matrixWorld);
    projection.copy(camera.projectionMatrix);
    lastLayout = layout;
    ready = true;
    return true;
  };
}

/** Reflect furniture, not stars, screen-space sky, contact decals or moving people. */
export function reflectionPass<T>(
  scene: Object3D,
  renderer: Pick<WebGLRenderer, "getClearAlpha" | "setClearAlpha"> & {
    shadowMap: Pick<WebGLRenderer["shadowMap"], "needsUpdate">;
  },
  draw: () => T,
): T {
  const hidden: { object: Object3D; visible: boolean }[] = [];
  const alpha = renderer.getClearAlpha();
  const dirty = renderer.shadowMap.needsUpdate;
  scene.traverse((object) => {
    if (object.userData.excludeFromReflection || object.userData.moving) {
      hidden.push({ object, visible: object.visible });
      object.visible = false;
    }
  });
  renderer.setClearAlpha(0);
  renderer.shadowMap.needsUpdate = false;
  try {
    return draw();
  } finally {
    renderer.setClearAlpha(alpha);
    renderer.shadowMap.needsUpdate = dirty;
    for (const entry of hidden) entry.object.visible = entry.visible;
  }
}

/** Three reuses allocated shadow targets even when mapSize changes. */
export function resizeShadowTargets(scene: Object3D) {
  scene.traverse((object) => {
    if (!(object instanceof DirectionalLight)) return;
    const { shadow } = object;
    const map = shadow.map;
    if (
      map &&
      (map.width !== shadow.mapSize.x || map.height !== shadow.mapSize.y)
    ) {
      map.dispose();
      shadow.map = null;
      shadow.needsUpdate = true;
    }
  });
}
