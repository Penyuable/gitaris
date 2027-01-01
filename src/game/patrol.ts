// Authored aisle loops in store coordinates. Stops include dwell time and
// the direction to face while browsing, in radians from the positive Z axis.
type Stop = readonly [x: number, z: number, seconds?: number, facing?: number];
export type Route = readonly Stop[];
const back = Math.PI,
  right = Math.PI / 2,
  left = -right;
export const routes = {
  receiving: [
    [3.25, 2.45, 2, right],
    [3.1, 1.48],
    [1.88, 1.45],
    [1.88, -0.73],
    [2.78, -0.85, 1.6, back],
    [1.88, -0.73],
    [1.88, 1.45],
    [3.1, 1.48],
  ],
  quality: [
    [4.3, -1.74, 2.8, back],
    [3.1, -1.68],
    [1.2, -1.95, 1.4, back],
    [2.65, -1.68],
    [3.55, -1.16, 1, 0],
  ],
  sales: [
    [-2.9, 0.48, 1, 0],
    [-1.22, 0.42],
    [-1.16, -1.37],
    [0.3, -1.36, 1.5, 0],
    [-1.16, -1.37],
    [-1.22, 0.42],
  ],
  finance: [
    [-4.2, 0.45, 2.4, 0],
    [-3.74, -0.57],
    [-3.1, -0.67, 1, left],
    [-3.7, -0.02],
  ],
  wall: [
    [-2.5, -1.64],
    [-2.4, -2.35, 2.2, back],
    [-0.66, -2.35, 1.5, back],
    [-2.16, -2.35],
    [-3.81, -1.7, 2, left],
  ],
  pedals: [
    [0.1, 3.45],
    [-0.65, 1.85],
    [0.08, 1.15, 2.3, back],
    [1.05, 1.28],
    [1.18, 2.28, 1, right],
    [0.12, 2.65],
  ],
  guitars: [
    [0.7, -1.11],
    [1.9, -1.14],
    [2.54, -0.37, 1.6, 0],
    [4.05, -0.38, 2, 0],
    [2.45, -0.37],
    [1.9, -1.14],
  ],
} as const satisfies Record<string, Route>;
function wingRoute(x: number): Route {
  return [
    [x, -1.8, 1.5, back],
    [x + 0.7, -0.4],
    [x + 0.4, 1.9, 2, 0],
    [x - 0.65, 1.5],
    [x - 0.6, -1],
  ];
}
function frontRoute(z: number): Route {
  return [
    [0, z],
    [-3, z, 2, 0],
    [0, z],
    [2.45, z, 1, 0],
    [7.2, z, 2, 0],
    [2, z],
  ];
}
export const visitorRoutes = [
  routes.wall,
  routes.pedals,
  routes.guitars,
  wingRoute(7),
  wingRoute(10),
  frontRoute(4.55),
  frontRoute(7.55),
  wingRoute(13),
];

export function startWalk(route: Route) {
  return {
    x: route[0][0],
    z: route[0][1],
    yaw: 0,
    target: 1,
    wait: 0,
    stride: 0,
  };
}

export function customerExit(x: number, z: number, front: number): Route {
  const route: [number, number, number?, number?][] = [[x, z]];
  if (z < 0.7) {
    if (x > 1.5) route.push([1.9, -1.7]);
    route.push([-1.35, Math.min(z, -1.7)]);
  } else route.push([-1.35, z]);
  route.push([-1.35, Math.max(1.8, z)], [-1.35, 4.65 + front, 60, 0]);
  return route;
}
export function walk(
  w: ReturnType<typeof startWalk>,
  route: Route,
  delta: number,
  speed: number,
) {
  const dt = Math.min(0.08, Math.max(0, delta));
  const [x, z, delay = 0, facing] = route[w.target];
  const dx = x - w.x,
    dz = z - w.z;
  const distance = Math.hypot(dx, dz);
  const angle = w.wait > 0 ? (facing ?? w.yaw) : Math.atan2(dx, dz);
  const turn = Math.atan2(Math.sin(angle - w.yaw), Math.cos(angle - w.yaw));
  w.yaw += Math.max(-dt * 5, Math.min(dt * 5, turn));
  if (w.wait > 0) {
    w.wait = Math.max(0, w.wait - dt);
    if (!w.wait) w.target = (w.target + 1) % route.length;
    return false;
  }
  const step = Math.min(distance, speed * dt * Math.max(0.2, Math.cos(turn)));
  if (distance > 0) {
    w.x += (dx * step) / distance;
    w.z += (dz * step) / distance;
    w.stride += step * 6.4;
  }
  if (step >= distance) {
    w.wait = delay;
    if (!delay) w.target = (w.target + 1) % route.length;
  }
  return step > 0;
}
