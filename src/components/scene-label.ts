import { Vector3, type Camera } from "three";

// Labels belong to the page's React DOM tree. The frame loop only moves
// existing DOM nodes, so a scene cleanup never unmounts another React root.
export function createLabelProjector() {
  const point = new Vector3();
  const lastTransform = new WeakMap<HTMLElement, string>();
  return function project(
    element: HTMLElement | undefined,
    camera: Camera,
    size: { width: number; height: number },
    position: Vector3,
    height = 0,
    factor = 17,
    fixedSize=false,
  ) {
    if (!element) return;
    point.copy(position);
    point.y += height;
    const distance = camera.position.distanceTo(point);
    point.project(camera);
    const visible = point.z >= -1 && point.z <= 1 && distance > 0;
    if (element.hidden !== !visible) element.hidden = !visible;
    if (!visible) return;
    const x = ((1 + point.x) * size.width) / 2;
    const y = ((1 - point.y) * size.height) / 2;
    const scale =fixedSize?1:
      (factor * camera.projectionMatrix.elements[5]) / (2 * distance);
    const transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(-50%,-50%) scale(${scale.toFixed(4)})`;
    if (lastTransform.get(element) === transform) return;
    element.style.transform = transform;
    lastTransform.set(element, transform);
  };
}
