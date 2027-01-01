"use client";
import { ShoppingBag, Truck, CheckCheck, MessageCircle } from "lucide-react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import {
  Suspense,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  useMemo,
} from "react";
import * as THREE from "three";
import { useGame, type Panel } from "@/stores/game";
import {
  candidates,
  onDuty,
  premises,
  floorSize,
  tier,
  displayLayout,
} from "@/game/business";
import { catalog } from "@/game/catalog";
import { QC_SECONDS } from "@/game/engine";
import { guitarDisplay } from "@/game/guitar-display";
import { createLabelProjector } from "./scene-label";
import TouchControls, { type Stick } from "./TouchControls";
import { useMobile } from "./useMobile";
import {
  expansionBlocked,
  groundMotion,
  joystickVector,
  stationAt,
  stationNames,
} from "@/game/mobile";
import {
  FloorOcclusion,
  WallOcclusion,
  SoftShadow,
  AdaptiveResolution,
  ShadowBudget,
} from "./StoreLighting";
import {
  StorePostEffects,
  StudioReflections,
  FloorReflection,
} from "./StoreEffects";
import { graphicsProfile } from "@/game/store-lighting";
import { skyWeights, type SkyWeights } from "@/game/night";
import NightSky from "./NightSky";
import {
  routes,
  visitorRoutes,
  startWalk,
  walk,
  customerExit,
  type Route,
} from "@/game/patrol";
import { Instrument } from "./Instrument";
import StoreSign from "./StoreSign";
import StoreDecorations from "./StoreDecorations";
import { defaultAppearance, storeStyles } from "@/game/customization";
import SurfaceMaterial from "./SurfaceMaterial";
import type { Surface } from "@/game/pbr";
import { lightingProfile } from "@/game/lighting-profile";
import { LightingRenderer, VolumetricBeams } from "./LightingRenderer";

// All parallel planks share a single draw call, including their color variations.
function Planks({
  count,
  origin,
  size,
  spacing,
  colors,
}: {
  count: number;
  origin: [number, number, number];
  size: [number, number, number];
  spacing: number;
  colors: readonly string[];
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const palette = colors.join("|");
  useLayoutEffect(() => {
    const mesh = ref.current!;
    const matrix = new THREE.Matrix4();
    const shades = palette.split("|").map((c) => new THREE.Color(c));
    for (let i = 0; i < count; i++) {
      mesh.setMatrixAt(i, matrix.makeTranslation(i * spacing, 0, 0));
      mesh.setColorAt(i, shades[i % shades.length]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [count, spacing, palette]);
  return (
    <instancedMesh
      ref={ref}
      position={origin}
      args={[undefined, undefined, count]}
      receiveShadow
    >
      <boxGeometry args={size} />
      <SurfaceMaterial surface="floor" />
    </instancedMesh>
  );
}

function Box({
  p,
  s,
  c,
  r = 0,
  surface = "wood",
  ...props
}: {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  r?: number;
  surface?: Surface;
  castShadow?: boolean;
  rotation?: [number, number, number];
}) {
  if (!r)
    return (
      <mesh position={p} castShadow receiveShadow {...props}>
        <boxGeometry args={s} />
        <SurfaceMaterial color={c} surface={surface} />
      </mesh>
    );
  return (
    <RoundedBox
      position={p}
      args={s}
      radius={r}
      smoothness={1}
      castShadow
      receiveShadow
      {...props}
    >
      <SurfaceMaterial color={c} surface={surface} />
    </RoundedBox>
  );
}
function CharacterBox(props: Parameters<typeof Box>[0]) {
  return <Box surface="fabric" {...props} castShadow={false} />;
}
const stations = [
  {
    id: "market",
    label: "Komputer toko",
    icon: "⌘",
    position: new THREE.Vector3(-3.7, 2.65, 1.7),
  },
  {
    id: "qc",
    label: "Quality control",
    icon: "✓",
    position: new THREE.Vector3(4.3, 2.1, -2.9),
  },
  {
    id: "orders",
    label: "Pengiriman",
    icon: "↙",
    position: new THREE.Vector3(4.95, 0.98, 3.28),
  },
] as const;
type Labels = Map<string, HTMLDivElement>;
type OverlayProps = {
  labels: Labels;
  stick: Stick;
  setNear: (station: ReturnType<typeof stationAt>) => void;
};
function Person({
  position = [0, 0, 0],
  route,
  color = "#657b5c",
  player = false,
  employee = false,
  maya = false,
  leaving = false,
  facing = 0,
  working = false,
  index = 0,
  labels,
  labelId,
  stick,
  setNear,
}: {
  position?: [number, number, number];
  route?: Route;
  color?: string;
  player?: boolean;
  employee?: boolean;
  maya?: boolean;
  leaving?: boolean;
  facing?: number;
  working?: boolean;
  index?: number;
  labels?: Labels;
  labelId?: string;
  stick?: Stick;
  setNear?: OverlayProps["setNear"];
}) {
  const group = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null),
    armR = useRef<THREE.Group>(null);
  const [patrol] = useState(() =>
    route
      ? {
          path: route,
          walker: startWalk(route),
          speed: employee ? 1.16 : 0.84 + index * 0.09,
        }
      : null,
  );
  const keys = useRef(new Set<string>());
  const exitPath = useRef<Route | null>(null);
  const pos = useRef(new THREE.Vector3(...position));
  const near = useRef("");
  const project = useMemo(createLabelProjector, []);
  const compact = useMobile();
  const panel = useGame((s) => s.panel ?? (s.alerts.length ? "pause" : null));
  const stages = useGame((s) => (s.game ? premises(s.game).stages : 0));
  const { extra, front } = floorSize(stages);
  const racks = useGame((s) => (s.game ? tier(s.game, "rack") : 0));
  const hasBench = useGame((s) =>
    Boolean(s.game?.appearance?.placedDecorations.includes("bench")),
  );
  const hasSpeakers = useGame((s) =>
    Boolean(s.game?.appearance?.placedDecorations.includes("speakers")),
  );
  const hasPlants = useGame((s) =>
    Boolean(s.game?.appearance?.placedDecorations.includes("plants")),
  );
  const paused = useGame((s) => s.paused);
  const setPanel = useGame((s) => s.setPanel);
  const { camera } = useThree();
  const target = useRef(new THREE.Vector3(0, 0.7, 0));
  useEffect(() => {
    keys.current.clear();
    if (!player || panel) return;
    const down = (e: KeyboardEvent) => {
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement).tagName,
        )
      )
        return;
      keys.current.add(e.code);
      if (e.code === "KeyE" && !panel) {
        setPanel(stationAt(pos.current.x, pos.current.z));
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const blur = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [player, panel, setPanel]);
  useFrame(({ clock, size }, dt) => {
    if (!group.current) return;
    let moving = false;
    if (player) {
      if (!panel && !paused) {
        const k = keys.current;
        let dx = (k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0),
          dz = (k.has("KeyS") ? 1 : 0) - (k.has("KeyW") ? 1 : 0);
        const touch = stick && Math.hypot(stick.x, stick.y);
        if (touch)
          ({ dx, dz } = groundMotion(
            stick.x,
            stick.y,
            Math.atan2(
              camera.matrixWorld.elements[8],
              camera.matrixWorld.elements[10],
            ),
          ));
        moving = !!(dx || dz);
        const length = Math.hypot(dx, dz) || 1;
        const speed =
          (touch ? touch * 3.6 : k.has("ShiftLeft") ? 4 : 2.3) *
          Math.min(dt, 0.05);
        const nx = THREE.MathUtils.clamp(
          pos.current.x + (dx / length) * speed,
          -4.6,
          4.6 + extra,
        );
        const nz = THREE.MathUtils.clamp(
          pos.current.z + (dz / length) * speed,
          -3.2,
          3.7 + front,
        );
        const blocked = (x: number, z: number) =>
          (x < -2.4 && z > 0.8 && z < 2.5) ||
          (x > 3.1 && x < 5.55 && z < -1.9) ||
          expansionBlocked(x, z, racks) ||
          (x > 3.3 && x < 5.55 && z > 1.6 && z < 3.92) ||
          (x > -0.6 && x < 1.5 && z > -0.9 && z < 0.7) ||
          (hasBench && x > -4.7 && x < -1.8 && z > 2.9 && z < 4.14) ||
          (hasPlants && x > -1.95 && x < -1.05 && z < -2.6) ||
          (hasSpeakers &&
            z > -3.2 &&
            z < -2.25 &&
            ((x > -4.9 && x < -3.9) || (x > 2.4 && x < 3.4)));
        if (!blocked(nx, pos.current.z)) pos.current.x = nx;
        if (!blocked(pos.current.x, nz)) pos.current.z = nz;
        if (moving) group.current.rotation.y = Math.atan2(dx, dz);
      }
      group.current.position.copy(pos.current);
      const n = stationAt(pos.current.x, pos.current.z);
      if (near.current !== n) {
        near.current = n;
        setNear?.(n);
      }
      target.current.set(pos.current.x * 0.16, 0.7, pos.current.z * 0.14);
      if (camera.userData.follow) camera.lookAt(target.current);
    } else if (patrol) {
      const { walker, path, speed } = patrol;
      if (leaving && !exitPath.current) {
        exitPath.current = customerExit(walker.x, walker.z, front);
        walker.target = 1;
        walker.wait = 0;
      }
      if (!paused && !panel)
        moving = walk(
          walker,
          exitPath.current ?? path,
          dt,
          leaving ? speed * 1.35 : speed,
        );
      group.current.position.set(walker.x, 0, walker.z);
      group.current.rotation.y = walker.yaw;
    }
    if (labelId && !panel)
      project(
        labels?.get(labelId),
        camera,
        size,
        group.current.position,
        2.1,
        player ? 18 : 17,
        compact,
      );
    if (left.current && right.current) {
      left.current.rotation.x = moving
        ? Math.sin(patrol?.walker.stride ?? clock.elapsedTime * 8) * 0.35
        : 0;
      right.current.rotation.x = -left.current.rotation.x;
      if (armL.current && armR.current) {
        armL.current.rotation.x =
          working && !paused
            ? -0.65 + Math.sin(clock.elapsedTime * 4) * 0.08
            : right.current.rotation.x * 0.8;
        armR.current.rotation.x =
          working && !paused
            ? -0.58 - Math.sin(clock.elapsedTime * 4) * 0.08
            : left.current.rotation.x * 0.8;
      }
    }
  });
  return (
    <group
      ref={group}
      position={position}
      rotation={employee && !route ? [0, facing, 0] : undefined}
      userData={{ moving: true }}
    >
      <SoftShadow width={1.05} depth={0.85} opacity={0.42} y={0.03} />
      <group position={[0, -0.0775, 0]}>
        <CharacterBox
          p={[0, 0.98, 0]}
          s={maya ? [0.38, 0.55, 0.27] : [0.42, 0.56, 0.29]}
          c={color}
          r={0.09}
        />
        <mesh position={[0, 1.48, 0]} castShadow={false}>
          <sphereGeometry args={[0.22, 12, 10]} />
          <meshStandardMaterial color="#d9a37d" />
        </mesh>
        {maya ? (
          <>
            {/* Single rounded hair shell with a face opening, plus long locks. */}
            <mesh position={[0, 1.5, -0.005]} castShadow={false}>
              <sphereGeometry
                args={[
                  0.245,
                  18,
                  10,
                  Math.PI / 2 + 0.68,
                  Math.PI * 2 - 1.36,
                  0,
                  Math.PI * 0.72,
                ]}
              />
              <meshStandardMaterial
                color="#3d342d"
                roughness={0.82}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, 1.5, -0.005]}>
              <sphereGeometry
                args={[0.245, 12, 8, Math.PI / 2 - 0.7, 1.4, 0, Math.PI * 0.36]}
              />
              <meshStandardMaterial
                color="#3d342d"
                roughness={0.82}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh
              position={[0, 1.17, -0.15]}
              scale={[1.35, 1, 0.8]}
              castShadow={false}
            >
              <capsuleGeometry args={[0.12, 0.5, 4, 12]} />
              <meshStandardMaterial color="#3d342d" roughness={0.82} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * 0.195, 1.27, -0.025]}
                scale={[1, 1, 1.3]}
              >
                <capsuleGeometry args={[0.055, 0.32, 4, 8]} />
                <meshStandardMaterial color="#3d342d" roughness={0.82} />
              </mesh>
            ))}
            <mesh position={[0, 0.61, 0]} castShadow={false} receiveShadow>
              <cylinderGeometry args={[0.23, 0.34, 0.4, 14]} />
              <meshStandardMaterial color="#a85d6b" roughness={0.78} />
            </mesh>
          </>
        ) : (
          <mesh position={[0, 1.61, -0.025]}>
            <sphereGeometry
              args={[0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]}
            />
            <meshStandardMaterial color={player ? "#3d342d" : "#4e3c30"} />
          </mesh>
        )}
        <group ref={armL} position={[maya ? -0.27 : -0.29, 1.19, 0]}>
          <CharacterBox
            p={[0, -0.21, 0]}
            s={[0.15, 0.5, 0.17]}
            c={color}
            r={0.06}
          />
        </group>
        <group ref={armR} position={[maya ? 0.27 : 0.29, 1.19, 0]}>
          <CharacterBox
            p={[0, -0.21, 0]}
            s={[0.15, 0.5, 0.17]}
            c={color}
            r={0.06}
          />
        </group>
        <group ref={left} position={[-0.12, 0.72, 0]}>
          <CharacterBox
            p={[0, -0.27, 0]}
            s={[0.17, 0.55, 0.19]}
            c={maya ? "#d9a37d" : "#424945"}
          />
          <CharacterBox p={[0, -0.56, 0.05]} s={[0.2, 0.12, 0.3]} c="#e3dfd1" />
        </group>
        <group ref={right} position={[0.12, 0.72, 0]}>
          <CharacterBox
            p={[0, -0.27, 0]}
            s={[0.17, 0.55, 0.19]}
            c={maya ? "#d9a37d" : "#424945"}
          />
          <CharacterBox p={[0, -0.56, 0.05]} s={[0.2, 0.12, 0.3]} c="#e3dfd1" />
        </group>
        {employee && (
          <CharacterBox
            p={[0.095, 1.1, 0.155]}
            s={[0.13, 0.075, 0.015]}
            c="#f7db98"
          />
        )}
      </group>
    </group>
  );
}
function Hotspot({
  label,
  icon,
  panel,
}: {
  label: string;
  icon: string;
  panel: Panel;
}) {
  return (
    <button
      aria-label={label}
      className="scene-tag"
      onClick={() => useGame.getState().setPanel(panel)}
    >
      <span>{icon}</span>
      {panel === "market" ? (
        <ShoppingBag />
      ) : panel === "qc" ? (
        <CheckCheck />
      ) : panel === "orders" ? (
        <Truck />
      ) : (
        <MessageCircle />
      )}
      <em>{label}</em>
      <b>↗</b>
    </button>
  );
}
function Plant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.27, 0.2, 0.5, 12]} />
        <SurfaceMaterial surface="ceramic" color="#dfd2b7" />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={i}
          position={[
            Math.sin(i * 2) * 0.17,
            0.75 + (i % 3) * 0.16,
            Math.cos(i * 2) * 0.17,
          ]}
          rotation={[0, i, Math.sin(i) * 0.4]}
          castShadow
        >
          <sphereGeometry args={[0.12, 7, 6]} />
          <meshStandardMaterial color={i % 2 ? "#596c46" : "#7c8b55"} />
          <group scale={[1, 3.5, 1]} />
        </mesh>
      ))}
      <Box p={[0, 0.65, 0]} s={[0.04, 0.8, 0.04]} c="#6b7750" />
    </group>
  );
}
function PedalCase({
  units,
  palette,
  scale = 1,
}: {
  units: ReturnType<typeof displayLayout>["cabinet"];
  palette: (typeof storeStyles)[number];
  scale?: number;
}) {
  return (
    <group scale={[1, scale, 1]}>
      <Box p={[0, 0.52, -0.22]} s={[2.15, 1, 0.61]} c={palette.trim} />
      <Box p={[0, 0.075, 0]} s={[2.15, 0.11, 1.05]} c={palette.wood} />
      {[-1.04, 1.04].map((x) => (
        <Box key={x} p={[x, 0.55, 0]} s={[0.07, 0.93, 1.05]} c={palette.wood} />
      ))}
      <Box p={[0, 0.56, 0.285]} s={[2.05, 0.045, 0.48]} c={palette.top} />
      {units.map((unit, i) => (
        <Instrument
          key={unit.id}
          product={unit.product}
          position={[
            ((i % 3) - 1) * 0.65,
            0.79 - Math.floor(i / 3) * 0.45,
            0.345,
          ]}
          rotation={[-0.55, 0, 0]}
          scale={0.45}
        />
      ))}
      <mesh position={[0, 0.56, 0.525]}>
        <planeGeometry args={[2.02, 0.88]} />
        <meshPhysicalMaterial
          transparent
          opacity={0.13}
          depthWrite={false}
          color="#bce6df"
          roughness={0.09}
          metalness={0}
          clearcoat={0.9}
          clearcoatRoughness={0.08}
          ior={1.5}
        />
      </mesh>
    </group>
  );
}

function QCDeskMarker({ remaining }: { remaining?: number }) {
  const progress =
    remaining === undefined ? 1 : (QC_SECONDS - remaining) / QC_SECONDS;
  return (
    <group
      position={[5.02, 1.14, -2.35]}
      rotation={[-Math.PI / 2, 0, 0]}
      userData={{ excludeFromReflection: true }}
    >
      <mesh>
        <circleGeometry args={[0.19, 24]} />
        <meshBasicMaterial color="#344b38" toneMapped={false} />
      </mesh>
      <mesh position={[-0.055, -0.025, 0.008]} rotation={[0, 0, 0.65]}>
        <planeGeometry args={[0.045, 0.11]} />
        <meshBasicMaterial color="#edf2d2" toneMapped={false} />
      </mesh>
      <mesh position={[0.025, 0.015, 0.009]} rotation={[0, 0, -0.65]}>
        <planeGeometry args={[0.045, 0.21]} />
        <meshBasicMaterial color="#edf2d2" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.01]} rotation={[0, 0, Math.PI / 2]}>
        <ringGeometry
          args={[0.205, 0.24, 32, 1, 0, Math.max(0.04, progress * Math.PI * 2)]}
        />
        <meshBasicMaterial
          color={remaining === undefined ? "#a5b777" : "#e8c86e"}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function Room({
  labels,
  setNear,
  stick,
  dynamic,
  lamps,
  aoDensity,
}: OverlayProps & { dynamic: boolean; lamps: boolean; aoDensity: number }) {
  const project = useMemo(createLabelProjector, []);
  const compact = useMobile();
  useFrame(({ camera, size }) => {
    if (useGame.getState().panel || useGame.getState().alerts.length) return;
    for (const station of stations)
      project(
        labels.get(station.id),
        camera,
        size,
        station.position,
        0,
        17,
        compact,
      );
  });
  const game = useGame((s) => s.game)!;
  const appearance = game.appearance ?? defaultAppearance();
  const palette =
    storeStyles.find((s) => s.id === appearance.style) ?? storeStyles[0];
  const slatColor = useMemo(
    () =>
      new THREE.Color(appearance.color)
        .lerp(new THREE.Color("#ffffff"), 0.12)
        .getStyle(),
    [appearance.color],
  );
  const { extra, stages } = premises(game);
  const baked = useGame((s) => s.lighting.baked);
  const { guitars, accessories, table, cabinet } = displayLayout(game);
  const qcItem =
    game.inventory.find((i) => i.id === game.qcJob?.itemId) ??
    game.inventory.find((i) => !i.checked);
  const guitarSlots = guitarDisplay(game);
  // Fit legacy saves with more than six pedals without losing stock.
  const columns = Math.max(3, Math.ceil(Math.sqrt(table.length * 1.5)));
  const rows = Math.max(2, Math.ceil(table.length / columns));
  const pedalScale = Math.min(0.61, 2.1 / columns, 1.25 / rows);
  const { front } = floorSize(stages);
  const racks = tier(game, "rack");
  const cabinets = tier(game, "cabinet");
  const warehouse = tier(game, "storage");
  const workbench = tier(game, "qc");
  const shipping = tier(game, "shipping");
  const cashier = tier(game, "cashier");
  const tableLevel = tier(game, "table");
  return (
    <group>
      {baked && (
        <FloorOcclusion
          extra={extra}
          front={front}
          projected={!dynamic}
          density={aoDensity}
          layout={[
            ...appearance.placedDecorations,
            ...game.upgrades,
            ...guitars.map((item) => item.id),
          ].join("|")}
        />
      )}
      {baked && <WallOcclusion extra={extra} front={front} />}
      <Box
        p={[extra / 2, -0.22, front / 2]}
        s={[11.6 + extra, 0.42, 9.3 + front]}
        c={palette.floor[0]}
        r={0.12}
      />
      <Box
        p={[extra / 2, -0.42, front / 2]}
        s={[11.8 + extra, 0.15, 9.5 + front]}
        c="#e5dcca"
      />
      <Planks
        count={22 + extra * 2}
        origin={[-5.25, 0.005, front / 2]}
        size={[0.48, 0.035, 8.8 + front]}
        spacing={0.5}
        colors={palette.floor}
      />
      <Box
        p={[extra / 2, 1.6, -4.4]}
        s={[11.4 + extra, 3.2, 0.16]}
        c={palette.walls}
        surface="plaster"
      />
      <Box
        p={[-5.6, 1.6, front / 2]}
        s={[0.16, 3.2, 8.9 + front]}
        c={palette.walls}
        surface="plaster"
      />
      <Box
        p={[5.6 + extra, 0.38, front / 2]}
        s={[0.16, 0.76, 8.9 + front]}
        c={palette.walls}
        surface="plaster"
      />
      <Box
        p={[extra / 2, 0.13, -4.25]}
        s={[11.2 + extra, 0.2, 0.12]}
        c={palette.trim}
      />
      <Box
        p={[-5.45, 0.13, front / 2]}
        s={[0.12, 0.2, 8.7 + front]}
        c={palette.trim}
      />
      <Box p={[-1.5, 1.75, -4.26]} s={[6.9, 2.2, 0.13]} c={appearance.color} />
      <Planks
        count={27}
        origin={[-4.8, 1.75, -4.15]}
        size={[0.035, 2.2, 0.045]}
        spacing={0.25}
        colors={[slatColor]}
      />
      <mesh position={[-1.5, 0.915, -4.08]}>
        <boxGeometry args={[6.82, 0.06, 0.065]} />
        <meshBasicMaterial color="#fff9d8" toneMapped={false} />
      </mesh>
      <StoreSign kind="wall" name={appearance.name} logo={appearance.logo} />
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i}>
          <Box
            p={[-4.25 + i * 1.06, 1.15, -4]}
            s={[0.11, 0.13, 0.3]}
            c="#4d5142"
          />
          <Instrument
            product={
              (i < 4 ? guitarSlots.base[4 + i]?.product : undefined) ??
              catalog[[0, 1, 30, 3, 2, 31][i]]
            }
            position={[-4.25 + i * 1.06, 1.26, -3.91]}
            scale={0.74}
            rotation={[0, 0, 0]}
          />
        </group>
      ))}
      <Box p={[0, 0.44, -3.7]} s={[8.8, 0.85, 0.8]} c={palette.wood} />
      {Array.from({ length: 8 }, (_, i) => (
        <Box
          key={i}
          p={[-3.85 + i * 1.1, 0.44, -3.27]}
          s={[1.02, 0.63, 0.04]}
          c={palette.doors}
        />
      ))}
      <Box p={[-5.42, 1.9, -1.6]} s={[0.08, 1.9, 2.4]} c="#a79170" />
      {[0.8, 1.5, 2.2].map((y, row) => (
        <group key={y}>
          <Box p={[-5.1, y, -1.6]} s={[0.65, 0.09, 2.5]} c="#8f7659" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Box
              key={i}
              p={[-5.08, y + 0.16, -2.5 + i * 0.44]}
              s={[0.3, 0.25, 0.27]}
              c={
                accessories[row * 5 + i]?.product.color ??
                ["#797e65", "#c7b283", "#ad8064"][i % 3]
              }
            />
          ))}
        </group>
      ))}
      <Box
        p={[-3.8, 0.58, 1.7]}
        s={[2.8, 1.15, 1.2]}
        c={appearance.color}
        r={0.06}
      />
      <Box
        p={[-3.8, 1.18, 1.7]}
        s={[3.02, 0.14, 1.34]}
        c={palette.top}
        surface="ceramic"
      />
      <Box
        p={[-4.2, 1.65, 1.6]}
        s={[0.82, 0.62, 0.09]}
        c="#333d35"
        surface="plastic"
      />
      <Box
        p={[-4.2, 1.66, 1.66]}
        s={[0.72, 0.49, 0.025]}
        c="#b5c9a4"
        surface="plastic"
      />
      <Box p={[-4.2, 1.34, 1.6]} s={[0.08, 0.4, 0.09]} c="#454c3d" />
      <Box p={[-4.2, 1.28, 1.9]} s={[0.65, 0.04, 0.25]} c="#4d5448" />
      <Box p={[-3, 1.35, 1.8]} s={[0.4, 0.23, 0.35]} c="#465043" />
      <StoreSign kind="counter" name={appearance.name} logo={appearance.logo} />

      <Box
        p={[0.5, 1.07, -0.1]}
        s={[2.3, 0.12, 1.15]}
        c={palette.top}
        surface="ceramic"
      />
      {table.map((item, i) => (
        <Instrument
          key={item.id}
          product={item.product}
          position={[
            0.5 + (((i % columns) + 0.5) / columns - 0.5) * 2.18,
            1.135 + 0.204 * pedalScale,
            -0.1 + ((Math.floor(i / columns) + 0.5) / rows - 0.5) * 1.1,
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={pedalScale}
        />
      ))}
      {cabinets > 0 ? (
        <group position={[0.5, 0, -0.1]}>
          <PedalCase units={cabinet.slice(0, 6)} palette={palette} />
        </group>
      ) : (
        <Box p={[0.5, 0.52, -0.1]} s={[2.15, 1, 1.05]} c={palette.wood} />
      )}
      {Array.from({ length: tableLevel }, (_, i) => (
        <Box
          key={i}
          p={[0.5, 1.135, -0.27 + i * 0.36]}
          s={[2.24, 0.009, 0.018]}
          c={palette.trim}
        />
      ))}
      {Array.from({ length: cashier }, (_, i) => (
        <Box
          key={i}
          p={[-3.74 + i * 0.22, 1.36, 1.42]}
          s={[0.15, 0.22, 0.13]}
          c={["#293b39", "#cb9c53", "#354454"][i]}
          r={0.018}
        />
      ))}
      {Array.from({ length: warehouse }, (_, i) => (
        <group key={i} position={[4.29, 1.31 + i * 0.49, -4.02]}>
          <Box p={[0, 0, 0]} s={[1.76, 0.46, 0.46]} c={palette.wood} />
          <Box p={[0, 0, 0.24]} s={[1.59, 0.35, 0.026]} c={palette.doors} />
          <Box p={[0, 0.03, 0.27]} s={[0.25, 0.04, 0.04]} c={palette.trim} />
        </group>
      ))}
      {Array.from({ length: workbench }, (_, i) => (
        <Box
          key={i}
          p={[3.78 + i * 0.34, 1.23, -3.26]}
          s={[0.31, 0.23, 0.22]}
          c={["#385954", "#bf8351", "#495b76"][i]}
          r={0.025}
        />
      ))}
      {Array.from({ length: shipping }, (_, i) => (
        <Box
          key={i}
          p={[4.3 + (i % 2) * 0.7, 0.5 + Math.floor(i / 2) * 0.57, 3.15]}
          s={[0.63, 0.54, 0.57]}
          c={palette.wood}
        />
      ))}
      <Box p={[4.4, 0.52, -2.8]} s={[1.7, 0.95, 1.1]} c={palette.wood} />
      <Box
        p={[4.4, 1.05, -2.8]}
        s={[1.9, 0.12, 1.3]}
        c={palette.top}
        surface="ceramic"
      />
      {qcItem && (
        <Instrument
          product={catalog.find((p) => p.id === qcItem.productId)!}
          position={[4.3, 1.2, -2.7]}
          rotation={[-Math.PI / 2, 0, Math.PI / 2]}
          scale={0.65}
        />
      )}
      <QCDeskMarker remaining={game.qcJob?.remaining} />
      <Box p={[4.3, 0.55, -4.1]} s={[1.8, 1, 0.45]} c="#a3977c" />
      {guitarSlots.base.slice(0, 4).map(
        (item, i) =>
          item && (
            <group key={item.id} position={[2.6 + i * 0.75, 0, 0.6]}>
              <Box
                p={[0, 0.1, 0]}
                s={[0.5, 0.1, 0.55]}
                c="#414b3e"
                surface="metal"
              />
              <Box
                p={[0, 0.65, -0.12]}
                s={[0.045, 1.2, 0.045]}
                c="#414b3e"
                surface="metal"
              />
              <Instrument
                product={item.product}
                position={[0, 0.455, 0]}
                scale={0.65}
                rotation={[0, 0.32, 0.05]}
              />
            </group>
          ),
      )}
      <Box p={[4.6, 0.15, 2.75]} s={[1.5, 0.25, 1.7]} c="#9c805d" />
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Box
            p={[4.3 + (i % 2) * 0.7, 0.5 + Math.floor(i / 2) * 0.55, 2.5]}
            s={[0.65, 0.55, 0.65]}
            c="#c6a16c"
            surface="paper"
          />
          <Box
            p={[4.3 + (i % 2) * 0.7, 0.78 + Math.floor(i / 2) * 0.55, 2.5]}
            s={[0.12, 0.015, 0.66]}
            c="#ded0a9"
          />
        </group>
      ))}
      <Box
        p={[0, 0.04, 3.5]}
        s={[2.2, 0.04, 1.05]}
        c="#6f7d5f"
        surface="fabric"
      />
      <StoreSign kind="mat" />
      <Plant position={[-5, 0, 3.6]} />
      <Plant position={[2.4, 0, -3.65]} />
      <Plant position={[5, 0, -0.8]} />
      <Box p={[-5.42, 2.1, 2.5]} s={[0.08, 1.2, 1.5]} c="#d5c29e" />
      <StoreSign kind="poster" />
      {[
        [-3.6, 3.5, -2],
        [0, 3.5, -2],
        [3.6, 3.5, -2],
      ].map((p, i) => (
        <group key={i} position={p as [number, number, number]}>
          <Box p={[0, 0.3, 0]} s={[0.025, 0.6, 0.025]} c="#5d6350" />
          <mesh castShadow>
            <coneGeometry args={[0.38, 0.24, 16, 1, true]} />
            <SurfaceMaterial
              surface="metal"
              color={palette.fixtures}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -0.17, 0]}>
            <cylinderGeometry args={[0.38, 0.32, 0.105, 24]} />
            <meshBasicMaterial color="#fffbd8" toneMapped={false} />
          </mesh>
          {lamps && (
            <pointLight
              color="#ffe1ab"
              intensity={5}
              distance={7}
              position={[0, -0.2, 0]}
            />
          )}
        </group>
      ))}
      <StoreDecorations appearance={appearance} lamps={lamps} />
      {candidates
        .filter((p) => onDuty(game, p.id))
        .map((p) => (
          <Person
            key={p.id}
            employee
            maya={p.id === "finance-maya"}
            route={p.roleKey === "quality" ? undefined : routes[p.roleKey]}
            position={p.roleKey === "quality" ? [4.3, 0, -1.7] : undefined}
            facing={p.roleKey === "quality" ? Math.PI : 0}
            working={p.roleKey === "quality" && game.qcJob?.workerId === p.id}
            color={p.roleKey === "finance" ? "#455978" : appearance.color}
          />
        ))}
      {Array.from({ length: stages }, (_, stage) => {
        const wide = stage === 2 || stage === 3;
        const center = stage === 4 ? 13 : 7 + stage * 3;
        const line = 5.8 + (stage - 2) * 3;
        return (
          <group key={stage}>
            {!wide && (
              <>
                <Box
                  p={[center, 1.65, -4.2]}
                  s={[2.8, 2.45, 0.15]}
                  c={appearance.color}
                />
                <Box
                  p={[center, 0.04, 0]}
                  s={[2.6, 0.025, 3.5]}
                  surface="fabric"
                  c={palette.trim}
                />
              </>
            )}
            {wide && (
              <>
                <Box
                  p={[2.3, 0.035, line - 1.1]}
                  s={[14.8, 0.02, 0.84]}
                  surface="fabric"
                  c={stage === 2 ? palette.trim : appearance.color}
                />
                <Box
                  p={[-5.45, 1.8, line]}
                  s={[0.09, 2.12, 2.7]}
                  c={appearance.color}
                />
                <Plant position={[10.45, 0, line]} />
              </>
            )}
            {[0, 1].map((row) => {
              const x = wide ? (row ? 7.25 : -3.15) : center;
              const z = wide ? line : row ? 3.05 : -3.45;
              const glass = stage < 2 && !row && cabinets > stage + 1;
              return (
                <group key={row} position={[x, 0, z]}>
                  {glass ? (
                    <PedalCase
                      units={cabinet.slice(6 * (stage + 1), 6 * (stage + 2))}
                      palette={palette}
                      scale={0.72}
                    />
                  ) : (
                    <Box
                      p={[0, 0.37, 0]}
                      s={[2.8, 0.74, 0.86]}
                      c={palette.wood}
                    />
                  )}
                  <Box
                    p={[0, 0.76, 0]}
                    s={[2.9, 0.08, glass ? 1.1 : 0.93]}
                    c={palette.top}
                    surface="ceramic"
                  />
                  {[-0.9, 0, 0.9].map((offset, i) => {
                    const unit =
                      row && i !== 1
                        ? guitarSlots.wings[stage][i === 0 ? 2 : 5]
                        : undefined;
                    return unit ? (
                      <Instrument
                        key={i}
                        product={unit.product}
                        position={[offset, 1.15, 0]}
                        scale={0.71}
                        rotation={[0, 0.18, 0]}
                      />
                    ) : (
                      <Box
                        key={i}
                        p={[offset, 0.83, 0]}
                        s={[0.48, 0.06, 0.36]}
                        c={palette.trim}
                      />
                    );
                  })}
                </group>
              );
            })}
            {[0, 1].map((i) => {
              const wall = guitarSlots.wings[stage][i * 3];
              const stand = guitarSlots.wings[stage][i * 3 + 1];
              return (
                <group key={`guitar-fixtures-${i}`}>
                  <group
                    position={
                      wide
                        ? [-5.15, 1.26, line - 0.62 + i * 1.24]
                        : [center - 0.65 + i * 1.3, 1.26, -3.91]
                    }
                    rotation={[0, wide ? Math.PI / 2 : 0, 0]}
                  >
                    <Box
                      p={[0, -0.11, -0.09]}
                      s={[0.11, 0.13, 0.28]}
                      c={palette.trim}
                    />
                    {wall && (
                      <Instrument
                        product={wall.product}
                        position={[0, 0, 0]}
                        scale={0.7}
                      />
                    )}
                  </group>
                  <group
                    position={
                      wide
                        ? [-0.9 + i * 1.05, 0, line]
                        : [center - 0.57 + i * 1.14, 0, 0]
                    }
                  >
                    <Box
                      p={[0, 0.1, 0]}
                      s={[0.5, 0.1, 0.55]}
                      surface="metal"
                      c={palette.trim}
                    />
                    <Box
                      p={[0, 0.65, -0.12]}
                      s={[0.045, 1.2, 0.045]}
                      surface="metal"
                      c={palette.trim}
                    />
                    {stand && (
                      <Instrument
                        product={stand.product}
                        position={[0, 0.455, 0]}
                        scale={0.65}
                        rotation={[0, 0.18, 0]}
                      />
                    )}
                  </group>
                </group>
              );
            })}
          </group>
        );
      })}
      <Person
        player
        labels={labels}
        labelId="player"
        stick={stick}
        setNear={setNear}
        position={[-1.6, 0, 1.8]}
        color="#e1be80"
      />
      {game.customers.map((c, i) => (
        <Person
          key={c.id}
          labels={labels}
          labelId={c.id}
          leaving={c.state === "Leave"}
          route={visitorRoutes[c.aisle ?? i]}
          index={i}
          color={["#7f9d94", "#ad7d65", "#8891a4"][(c.aisle ?? i) % 3]}
        />
      ))}
      {Array.from({ length: racks }, (_, n) => (
        <group key={n} position={[2.42, 0, n === 0 ? 3.4 : 5.8 + (n - 1) * 3]}>
          <Box p={[0, 0.35, 0]} s={[2.55, 0.6, 0.5]} c={palette.wood} />
          <Box p={[0, 0.68, 0]} s={[2.62, 0.06, 0.54]} c={palette.trim} />
          {guitarSlots.racks[n].map(
            (item, i) =>
              item && (
                <Instrument
                  key={item.id}
                  position={[-1.05 + i * 0.42, 0.95, 0]}
                  scale={0.5}
                  product={item.product}
                />
              ),
          )}
        </group>
      ))}
    </group>
  );
}
const SKY_DAY = {
  top: new THREE.Color("#c8dcec"),
  mid: new THREE.Color("#f5efe1"),
  bottom: new THREE.Color("#e9e6dc"),
  glow: new THREE.Color("#fff5d8"),
  hemiSky: new THREE.Color("#fff1d5"),
  hemiGround: new THREE.Color("#a0a58d"),
  sun: new THREE.Color("#ffffff"),
  glowPower: 0.1,
  hemiPower: 1.42,
  sunPower: 2.65,
};
const SKY_SUNSET = {
  top: new THREE.Color("#3c3768"),
  mid: new THREE.Color("#ff9a55"),
  bottom: new THREE.Color("#f1c172"),
  glow: new THREE.Color("#ffb057"),
  hemiSky: new THREE.Color("#ffc08a"),
  hemiGround: new THREE.Color("#8d5a43"),
  sun: new THREE.Color("#ff9d5c"),
  glowPower: 0.62,
  hemiPower: 1.1,
  sunPower: 1.8,
};
const SKY_NIGHT = {
  top: new THREE.Color("#040915"),
  mid: new THREE.Color("#0a1730"),
  bottom: new THREE.Color("#081225"),
  glow: new THREE.Color("#34507f"),
  hemiSky: new THREE.Color("#9faed6"),
  hemiGround: new THREE.Color("#434c63"),
  sun: new THREE.Color("#a5bbee"),
  glowPower: 0.05,
  hemiPower: 0.8,
  sunPower: 0.9,
};
function skyLook(w: SkyWeights) {
  const mix = (pick: (p: typeof SKY_DAY) => THREE.Color) => {
    const d = pick(SKY_DAY),
      s = pick(SKY_SUNSET),
      n = pick(SKY_NIGHT);
    return new THREE.Color(
      d.r * w.day + s.r * w.sunset + n.r * w.night,
      d.g * w.day + s.g * w.sunset + n.g * w.night,
      d.b * w.day + s.b * w.sunset + n.b * w.night,
    );
  };
  const scalar = (pick: (p: typeof SKY_DAY) => number) =>
    pick(SKY_DAY) * w.day +
    pick(SKY_SUNSET) * w.sunset +
    pick(SKY_NIGHT) * w.night;
  return {
    top: mix((p) => p.top),
    mid: mix((p) => p.mid),
    bottom: mix((p) => p.bottom),
    glow: mix((p) => p.glow),
    hemiSky: mix((p) => p.hemiSky),
    hemiGround: mix((p) => p.hemiGround),
    sun: mix((p) => p.sun),
    glowPower: scalar((p) => p.glowPower),
    hemiPower: scalar((p) => p.hemiPower),
    sunPower: scalar((p) => p.sunPower),
  };
}
// A screen-space gradient dome behind the diorama gives dusk its warm horizon
// without adding geometry or lights to the shop scene.
function SkyBackdrop({ look }: { look: ReturnType<typeof skyLook> }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          topColor: { value: new THREE.Color() },
          midColor: { value: new THREE.Color() },
          bottomColor: { value: new THREE.Color() },
          glowColor: { value: new THREE.Color() },
          glowPower: { value: 0 },
        },
        vertexShader: `varying vec2 vUv;
    void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,
        fragmentShader: `uniform vec3 topColor;uniform vec3 midColor;uniform vec3 bottomColor;uniform vec3 glowColor;uniform float glowPower;varying vec2 vUv;
    void main(){
      float h=vUv.y;
      vec3 col=mix(bottomColor,midColor,smoothstep(0.,.52,h));
      col=mix(col,topColor,smoothstep(.45,1.,h));
      vec2 p=(vUv-vec2(.5,.38))*vec2(1.6,1.);
      float glow=exp(-dot(p,p)*9.);
      col+=glowColor*glow*glowPower;
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  useLayoutEffect(() => {
    const u = material.uniforms;
    u.topColor.value.copy(look.top);
    u.midColor.value.copy(look.mid);
    u.bottomColor.value.copy(look.bottom);
    u.glowColor.value.copy(look.glow);
    u.glowPower.value = look.glowPower;
  }, [look, material]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  return (
    <mesh
      renderOrder={-100}
      frustumCulled={false}
      material={material}
      userData={{ excludeFromReflection: true }}
    >
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
function Framing({
  mobile,
  extra,
  front,
}: {
  mobile: boolean;
  extra: number;
  front: number;
}) {
  const { camera, size } = useThree();
  useEffect(() => {
    const ratio = size.width / size.height;
    const base = mobile ? Math.min(ratio > 1.35 ? 0.78 : 1, ratio * 1.05) : 1;
    camera.zoom = (base * (mobile ? 13.3 : 12.6)) / (14 + extra + front * 0.78);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height, mobile, extra, front]);
  return null;
}
// Touch drags on the scene walk the player, so movement still works if the
// joystick is out of reach or the device is not detected as mobile.
function TouchMove({ stick, enabled }: { stick: Stick; enabled: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    let pointer: number | null = null;
    let startX = 0,
      startY = 0;
    function release() {
      pointer = null;
      stick.x = stick.y = 0;
    }
    function down(e: PointerEvent) {
      if (!enabled || e.pointerType === "mouse") return;
      if (!e.isPrimary) {
        release();
        return;
      }
      if (pointer !== null) return;
      pointer = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      stick.x = stick.y = 0;
    }
    function move(e: PointerEvent) {
      if (!enabled || e.pointerId !== pointer) return;
      const { x, y } = joystickVector(
        e.clientX - startX,
        e.clientY - startY,
        52,
      );
      stick.x = x;
      stick.y = y;
    }
    function up(e: PointerEvent) {
      if (e.pointerId === pointer) release();
    }
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      release();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("lostpointercapture", up);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
    };
  }, [gl, stick, enabled]);
  return null;
}
export default function StoreScene() {
  const minute = useGame((s) => s.game?.minute ?? 0);
  const skyMode = useGame((s) => s.game?.appearance.sky ?? "auto");
  const weights = useMemo(() => skyWeights(skyMode, minute), [skyMode, minute]);
  const look = useMemo(() => skyLook(weights), [weights]);
  const customers = useGame((s) => s.game?.customers);
  const labels = useMemo<Labels>(() => new Map(), []);
  const [near, setNear] = useState<ReturnType<typeof stationAt>>("customers");
  const mobile = useMobile();
  const stick = useMemo(() => ({ x: 0, y: 0 }), []);
  function anchor(id: string) {
    return (node: HTMLDivElement | null) => {
      if (node) labels.set(id, node);
      else labels.delete(id);
    };
  }
  const stages = useGame((s) => (s.game ? premises(s.game).stages : 0));
  const { extra, front } = floorSize(stages);
  const bloom = useGame((s) => s.bloom);
  const qcJob = useGame((s) => s.game?.qcJob);
  const lighting = useGame((s) => s.lighting);
  const accent = useGame((s) => s.game?.appearance.color ?? "#69755b");
  const bounceColor = useMemo(
    () => new THREE.Color(accent).lerp(look.hemiGround, 0.8),
    [accent, look],
  );
  const lightTarget = useMemo(() => new THREE.Object3D(), []);
  const shadowRadius = Math.hypot((11.8 + extra) / 2, (9.5 + front) / 2) + 2;
  const lightingLayout = useGame((s) =>
    s.game
      ? [
          s.game.appearance.color,
          s.game.appearance.style,
          s.game.qcJob?.itemId ??
            s.game.inventory.find((i) => !i.checked)?.id ??
            "qc-empty",
          ...s.game.appearance.placedDecorations,
          ...s.game.upgrades,
          ...s.game.inventory
            .filter((i) => i.location === "Display")
            .map((i) => `${i.id}:${i.productId}:${i.fixture ?? "table"}`),
        ].join("|")
      : "",
  );
  const reflectionLayout = `${lightingLayout}|${look.sun.getHexString()}|${look.sunPower.toFixed(3)}|${look.hemiPower.toFixed(3)}|${JSON.stringify(lighting)}`;
  const quality = useGame((s) => s.quality);
  const [step, setStep] = useState(0);
  const [viewport, setViewport] = useState({ width: 1920, height: 1080 });
  useLayoutEffect(() => {
    const resize = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => setStep(0), [quality, mobile]);
  useEffect(() => {
    useGame.setState({ performanceStep: step });
  }, [step]);
  const profile = lightingProfile(
    graphicsProfile(mobile, quality, step, viewport),
    lighting,
  );
  const panel = useGame((s) => s.panel ?? (s.alerts.length ? "pause" : null));
  return (
    <>
      <Canvas
        shadows={
          profile.dynamic
            ? lighting.softShadows
              ? "soft"
              : "percentage"
            : false
        }
        frameloop={panel ? "demand" : "always"}
        dpr={profile.dpr}
        camera={{ position: [13 + extra / 2, 12, 17 + front / 2], fov: 36 }}
        gl={{ antialias: true, alpha: false }}
      >
        {!panel && step < 2 && (
          <AdaptiveResolution
            minFPS={mobile ? 27 : 50}
            reduce={() => setStep((n) => Math.min(2, n + 1))}
          />
        )}
        <LightingRenderer
          settings={lighting}
          dynamic={profile.dynamic}
          volumetric={profile.volumetric}
        />
        <StudioReflections indirect={lighting.gi} />
        {profile.dynamic && (
          <ShadowBudget layout={lightingLayout} mapSize={profile.mapSize} />
        )}
        {((bloom && profile.bloom) || profile.detail) && (
          <StorePostEffects
            resolution={profile.bloomSize}
            fps={profile.bloomFPS}
            bloom={bloom && profile.bloom}
            detail={profile.detail}
          />
        )}
        <Framing mobile={mobile} extra={extra} front={front} />
        <SkyBackdrop look={look} />
        <fog attach="fog" args={[`#${look.mid.getHexString()}`, 35, 65]} />
        <NightSky
          active={weights.night > 0.01}
          opacity={weights.night}
          compact={mobile}
        />
        <ambientLight
          intensity={
            lighting.gi
              ? weights.day * (profile.lamps ? 0.52 : 0.72) +
                weights.sunset * (profile.lamps ? 0.45 : 0.58) +
                weights.night * 0.38
              : 0.12
          }
        />
        <hemisphereLight
          color={look.hemiSky}
          groundColor={bounceColor}
          intensity={lighting.gi ? look.hemiPower : 0}
        />
        {lighting.realtime && weights.night > 0.01 && !profile.lamps && (
          <pointLight
            position={[0, 4, 0]}
            color="#ffd59b"
            intensity={18 * weights.night}
            distance={22 + extra + front}
          />
        )}
        <primitive object={lightTarget} position={[extra / 2, 0, front / 2]} />
        <directionalLight
          target={lightTarget}
          position={[extra / 2 - 8, 24, front / 2 + 14]}
          intensity={lighting.realtime ? look.sunPower : 0}
          color={look.sun}
          castShadow={profile.dynamic}
          shadow-mapSize={[profile.mapSize, profile.mapSize]}
          shadow-normalBias={0.012}
          shadow-camera-far={55}
          shadow-camera-left={-shadowRadius}
          shadow-camera-right={shadowRadius}
          shadow-camera-top={shadowRadius}
          shadow-camera-bottom={-shadowRadius}
          shadow-bias={-0.00015}
        />
        <Suspense fallback={null}>
          {profile.volumetric && <VolumetricBeams />}
          {profile.reflection && (
            <FloorReflection
              extra={extra}
              front={front}
              resolution={profile.reflectionSize}
              layout={reflectionLayout}
              hdr={lighting.hdr}
            />
          )}
          <Room
            labels={labels}
            setNear={setNear}
            stick={stick}
            dynamic={profile.dynamic}
            lamps={profile.lamps}
            aoDensity={profile.aoDensity}
          />
          <group position={[extra / 2, 0, front / 2]}>
            <SoftShadow
              width={23 + extra}
              depth={18 + front * 2}
              y={-0.52}
              opacity={0.35}
            />
          </group>
        </Suspense>
        <TouchMove stick={stick} enabled={panel === null} />
        <OrbitControls
          makeDefault
          enabled={panel === null}
          target={[extra / 2, 0.8, front / 2]}
          minDistance={stages ? 7 : 12}
          maxDistance={27 + extra}
          minPolarAngle={0.48}
          maxPolarAngle={1.25}
          enablePan={false}
          maxAzimuthAngle={Math.PI / 2.5}
          minAzimuthAngle={-Math.PI / 2.5}
          touches={{ ONE: undefined, TWO: THREE.TOUCH.DOLLY_ROTATE }}
        />
      </Canvas>
      {mobile && !panel && <TouchControls stick={stick} near={near} />}
      <div className="scene-labels" hidden={panel !== null}>
        {stations.map((station) => (
          <div
            className="scene-anchor"
            key={station.id}
            ref={anchor(station.id)}
            data-qc-desk={
              station.id === "qc" ? (qcJob ? "active" : "idle") : undefined
            }
            data-qc-worker={
              station.id === "qc" && qcJob
                ? (qcJob.workerId ?? "player")
                : undefined
            }
          >
            <Hotspot
              label={
                station.id === "qc" && qcJob
                  ? `QC · ${Math.ceil(qcJob.remaining)} dtk`
                  : station.label
              }
              icon={station.icon}
              panel={station.id}
            />
          </div>
        ))}
        {customers?.map((c) => (
          <div className="scene-anchor" key={c.id} ref={anchor(c.id)}>
            {c.speech ? (
              <div
                className="customer-world-bubble"
                role="status"
                data-customer-speech={c.id}
              >
                <small>{c.name}</small>
                <span>{c.speech}</span>
              </div>
            ) : (
              <Hotspot
                label={c.seller ? c.name + " · Jual barang" : c.name}
                icon="···"
                panel="customers"
              />
            )}
          </div>
        ))}
        <div className="scene-anchor player-label" ref={anchor("player")}>
          <span>KAMU</span>
          <small>E · {stationNames[near]}</small>
        </div>
      </div>
    </>
  );
}
