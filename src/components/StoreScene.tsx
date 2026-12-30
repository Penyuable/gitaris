"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  OrbitControls,
  Html,
  RoundedBox,
} from "@react-three/drei";
import { Suspense, useEffect, useRef, useState, useMemo } from "react";
import * as THREE from "three";
import { useGame, type Panel } from "@/stores/game";
import { catalog } from "@/game/catalog";
import StoreSign from "./StoreSign";
import StoreDecorations from "./StoreDecorations";
import { defaultAppearance, storeStyles } from "@/game/customization";

function Box({
  p,
  s,
  c,
  r = 0,
  ...props
}: {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  r?: number;
  rotation?: [number, number, number];
}) {
  return (
    <RoundedBox
      position={p}
      args={s}
      radius={r || 0.015}
      smoothness={2}
      castShadow
      receiveShadow
      {...props}
    >
      <meshStandardMaterial color={c} roughness={0.78} />
    </RoundedBox>
  );
}
export function Guitar({
  color = "#d7a36a",
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: {
  color?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.5);
    s.bezierCurveTo(-0.6, -0.5, -0.58, 0, -0.32, 0.14);
    s.bezierCurveTo(-0.16, 0.22, -0.3, 0.45, -0.2, 0.49);
    s.lineTo(-0.08, 0.3);
    s.lineTo(0.08, 0.3);
    s.bezierCurveTo(0.18, 0.53, 0.29, 0.54, 0.24, 0.28);
    s.bezierCurveTo(0.15, 0.08, 0.56, 0.06, 0.46, -0.25);
    s.bezierCurveTo(0.42, -0.49, 0.2, -0.53, 0, -0.5);
    return s;
  }, []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh castShadow>
        <extrudeGeometry
          args={[
            shape,
            {
              depth: 0.12,
              bevelEnabled: true,
              bevelSize: 0.045,
              bevelThickness: 0.04,
              bevelSegments: 2,
              steps: 1,
            },
          ]}
        />
        <meshStandardMaterial color={color} roughness={0.34} />
      </mesh>
      <Box p={[0, 0.76, 0.065]} s={[0.12, 1.05, 0.085]} c="#5a3f2d" />
      <Box p={[0, 1.39, 0.06]} s={[0.19, 0.3, 0.1]} c="#ddb97e" />
      <Box p={[0, -0.06, 0.19]} s={[0.17, 0.09, 0.025]} c="#e8e3d9" />
      <Box p={[0, 0.16, 0.19]} s={[0.17, 0.08, 0.025]} c="#e8e3d9" />
      <Box p={[0, -0.3, 0.18]} s={[0.2, 0.07, 0.04]} c="#aaa9a1" />
      {Array.from({ length: 6 }, (_, i) => (
        <Box
          key={i}
          p={[(i - 2.5) * 0.015, 0.44, 0.207]}
          s={[0.003, 1.47, 0.003]}
          c="#c8c9bb"
        />
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <Box
          key={i}
          p={[0, 0.3 + i * 0.085, 0.115]}
          s={[0.115, 0.008, 0.008]}
          c="#c3bca8"
        />
      ))}
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Box
            p={[-0.13, 1.3 + i * 0.075, 0.06]}
            s={[0.06, 0.035, 0.04]}
            c="#c0c1b5"
          />
          <Box
            p={[0.13, 1.3 + i * 0.075, 0.06]}
            s={[0.06, 0.035, 0.04]}
            c="#c0c1b5"
          />
        </group>
      ))}
      <mesh position={[0.26, -0.17, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.037, 0.037, 0.04, 10]} />
        <meshStandardMaterial color="#dfd6bb" />
      </mesh>
    </group>
  );
}
function Person({
  position,
  color = "#657b5c",
  player = false,
  index = 0,
}: {
  position: [number, number, number];
  color?: string;
  player?: boolean;
  index?: number;
}) {
  const group = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const keys = useRef(new Set<string>());
  const pos = useRef(new THREE.Vector3(...position));
  const [near, setNear] = useState("");
  const panel = useGame((s) => s.panel);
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
        const x = pos.current.x,
          z = pos.current.z;
        if (x > 2 && z < -1) setPanel("qc");
        else if (x > 2 && z > 1) setPanel("orders");
        else if (x < -2 && z > 0.8) setPanel("market");
        else setPanel("customers");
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
  useFrame(({ clock }, dt) => {
    if (!group.current) return;
    let moving = false;
    if (player) {
      if (!panel && !paused) {
        const k = keys.current;
        let dx = (k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0),
          dz = (k.has("KeyS") ? 1 : 0) - (k.has("KeyW") ? 1 : 0);
        moving = !!(dx || dz);
        const length = Math.hypot(dx, dz) || 1;
        const speed = (k.has("ShiftLeft") ? 4 : 2.3) * Math.min(dt, 0.05);
        const nx = THREE.MathUtils.clamp(
          pos.current.x + (dx / length) * speed,
          -4.6,
          4.6,
        );
        const nz = THREE.MathUtils.clamp(
          pos.current.z + (dz / length) * speed,
          -3.2,
          3.7,
        );
        const blocked = (x: number, z: number) =>
          (x < -2.4 && z > 0.8 && z < 2.5) ||
          (x > 3.1 && z < -1.9) ||
          (x > 3.3 && z > 1.6) ||
          (x > -0.6 && x < 1.5 && z > -0.9 && z < 0.7) ||
          (hasBench && x > -4.7 && x < -1.8 && z > 2.9) ||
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
      const n =
        pos.current.x > 2 && pos.current.z < -1
          ? "Meja quality control"
          : pos.current.x > 2 && pos.current.z > 1
            ? "Area pengiriman"
            : pos.current.x < -2 && pos.current.z > 0.8
              ? "Komputer · Tokopaedi"
              : "Pelanggan & kasir";
      if (near !== n) setNear(n);
      target.current.set(pos.current.x * 0.16, 0.7, pos.current.z * 0.14);
      if (camera.userData.follow) camera.lookAt(target.current);
    } else if (!paused) {
      const t = clock.elapsedTime * 0.25 + index * 2;
      group.current.position.x = position[0] + Math.sin(t) * 0.6;
      group.current.position.z = position[2] + Math.cos(t) * 0.5;
      group.current.rotation.y = Math.sin(t) * 0.7;
      moving = true;
    }
    if (left.current && right.current) {
      left.current.rotation.x = moving
        ? Math.sin(clock.elapsedTime * 8) * 0.35
        : 0;
      right.current.rotation.x = -left.current.rotation.x;
    }
  });
  return (
    <group ref={group} position={position}>
      <Box p={[0, 0.98, 0]} s={[0.42, 0.56, 0.29]} c={color} r={0.09} />
      <mesh position={[0, 1.48, 0]} castShadow>
        <sphereGeometry args={[0.22, 12, 10]} />
        <meshStandardMaterial color="#d9a37d" />
      </mesh>
      <mesh position={[0, 1.61, -0.025]}>
        <sphereGeometry args={[0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={player ? "#3d342d" : "#4e3c30"} />
      </mesh>
      <Box p={[-0.29, 0.98, 0]} s={[0.15, 0.5, 0.17]} c={color} r={0.06} />
      <Box p={[0.29, 0.98, 0]} s={[0.15, 0.5, 0.17]} c={color} r={0.06} />
      <group ref={left} position={[-0.12, 0.72, 0]}>
        <Box p={[0, -0.27, 0]} s={[0.17, 0.55, 0.19]} c="#424945" />
        <Box p={[0, -0.56, 0.05]} s={[0.2, 0.12, 0.3]} c="#e3dfd1" />
      </group>
      <group ref={right} position={[0.12, 0.72, 0]}>
        <Box p={[0, -0.27, 0]} s={[0.17, 0.55, 0.19]} c="#424945" />
        <Box p={[0, -0.56, 0.05]} s={[0.2, 0.12, 0.3]} c="#e3dfd1" />
      </group>
      {player && !panel && (
        <Html
          zIndexRange={[20, 0]}
          position={[0, 2.1, 0]}
          center
          distanceFactor={18}
        >
          <div className="player-label">
            <span>KAMU</span>
            <small>E · {near}</small>
          </div>
        </Html>
      )}
    </group>
  );
}
function Hotspot({
  position,
  label,
  icon,
  panel,
}: {
  position: [number, number, number];
  label: string;
  icon: string;
  panel: Panel;
}) {
  return (
    <Html position={position} center distanceFactor={17} zIndexRange={[30, 0]}>
      <button
        className="scene-tag"
        onClick={() => useGame.getState().setPanel(panel)}
      >
        <span>{icon}</span>
        {label}
        <b>↗</b>
      </button>
    </Html>
  );
}
function Plant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.27, 0.2, 0.5, 12]} />
        <meshStandardMaterial color="#dfd2b7" />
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
function Room() {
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
  const display = game.inventory.filter((i) => i.location === "Display");
  return (
    <group>
      <Box
        p={[0, -0.22, 0]}
        s={[11.6, 0.42, 9.3]}
        c={palette.floor[0]}
        r={0.12}
      />
      <Box p={[0, -0.42, 0]} s={[11.8, 0.15, 9.5]} c="#e5dcca" />
      {Array.from({ length: 22 }, (_, i) => (
        <Box
          key={i}
          p={[-5.25 + i * 0.5, 0.005, 0]}
          s={[0.48, 0.035, 8.8]}
          c={palette.floor[i % 4]}
        />
      ))}
      <Box p={[0, 1.6, -4.4]} s={[11.4, 3.2, 0.16]} c={palette.walls} />
      <Box p={[-5.6, 1.6, 0]} s={[0.16, 3.2, 8.9]} c={palette.walls} />
      <Box p={[5.6, 0.38, 0]} s={[0.16, 0.76, 8.9]} c={palette.walls} />
      <Box p={[0, 0.13, -4.25]} s={[11.2, 0.2, 0.12]} c={palette.trim} />
      <Box p={[-5.45, 0.13, 0]} s={[0.12, 0.2, 8.7]} c={palette.trim} />
      <Box p={[-1.5, 1.75, -4.26]} s={[6.9, 2.2, 0.13]} c={appearance.color} />
      {Array.from({ length: 27 }, (_, i) => (
        <Box
          key={i}
          p={[-4.8 + i * 0.25, 1.75, -4.15]}
          s={[0.035, 2.2, 0.045]}
          c={slatColor}
        />
      ))}
      <StoreSign kind="wall" name={appearance.name} />
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i}>
          <Box
            p={[-4.25 + i * 1.06, 1.15, -4]}
            s={[0.11, 0.13, 0.3]}
            c="#4d5142"
          />
          <Guitar
            color={catalog[i].color}
            position={[-4.25 + i * 1.06, 1.15, -3.91]}
            scale={0.74}
            rotation={[0, 0, 0.08 * (i % 2 ? 1 : -1)]}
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
      {[0.8, 1.5, 2.2].map((y) => (
        <group key={y}>
          <Box p={[-5.1, y, -1.6]} s={[0.65, 0.09, 2.5]} c="#8f7659" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Box
              key={i}
              p={[-5.08, y + 0.16, -2.5 + i * 0.44]}
              s={[0.3, 0.25, 0.27]}
              c={["#797e65", "#c7b283", "#ad8064"][i % 3]}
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
      <Box p={[-3.8, 1.18, 1.7]} s={[3.02, 0.14, 1.34]} c={palette.top} />
      <Box p={[-4.2, 1.65, 1.6]} s={[0.82, 0.62, 0.09]} c="#333d35" />
      <Box p={[-4.2, 1.66, 1.66]} s={[0.72, 0.49, 0.025]} c="#b5c9a4" />
      <Box p={[-4.2, 1.34, 1.6]} s={[0.08, 0.4, 0.09]} c="#454c3d" />
      <Box p={[-4.2, 1.28, 1.9]} s={[0.65, 0.04, 0.25]} c="#4d5448" />
      <Box p={[-3, 1.35, 1.8]} s={[0.4, 0.23, 0.35]} c="#465043" />
      <StoreSign kind="counter" name={appearance.name} />
      <Box p={[0.5, 0.52, -0.1]} s={[2.15, 1, 1.05]} c={palette.wood} />
      <Box p={[0.5, 1.07, -0.1]} s={[2.3, 0.12, 1.15]} c={palette.top} />
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i}>
          <Box
            p={[-0.2 + (i % 3) * 0.65, 1.2, -0.4 + Math.floor(i / 3) * 0.48]}
            s={[0.36, 0.15, 0.3]}
            c={["#b47958", "#7d998c", "#bcad75"][i % 3]}
          />
          <Box
            p={[-0.2 + (i % 3) * 0.65, 1.3, -0.42 + Math.floor(i / 3) * 0.48]}
            s={[0.04, 0.05, 0.04]}
            c="#373f36"
          />
        </group>
      ))}
      <Box p={[4.4, 0.52, -2.8]} s={[1.7, 0.95, 1.1]} c={palette.wood} />
      <Box p={[4.4, 1.05, -2.8]} s={[1.9, 0.12, 1.3]} c={palette.top} />
      <Guitar
        color="#c28e5b"
        position={[4.3, 1.2, -2.7]}
        rotation={[-Math.PI / 2, 0, Math.PI / 2]}
        scale={0.65}
      />
      <Box p={[4.3, 0.55, -4.1]} s={[1.8, 1, 0.45]} c="#a3977c" />
      {display.slice(0, 4).map((item, i) => (
        <group key={item.id} position={[2.6 + i * 0.75, 0, 0.6]}>
          <Box p={[0, 0.1, 0]} s={[0.5, 0.1, 0.55]} c="#414b3e" />
          <Box p={[0, 0.65, -0.12]} s={[0.045, 1.2, 0.045]} c="#414b3e" />
          <Guitar
            color={catalog.find((p) => p.id === item.productId)?.color}
            position={[0, 0.6, 0]}
            scale={0.65}
            rotation={[0, -0.35, 0.05]}
          />
        </group>
      ))}
      <Box p={[4.6, 0.15, 2.75]} s={[1.5, 0.25, 1.7]} c="#9c805d" />
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Box
            p={[4.3 + (i % 2) * 0.7, 0.5 + Math.floor(i / 2) * 0.55, 2.5]}
            s={[0.65, 0.55, 0.65]}
            c="#c6a16c"
          />
          <Box
            p={[4.3 + (i % 2) * 0.7, 0.78 + Math.floor(i / 2) * 0.55, 2.5]}
            s={[0.12, 0.015, 0.66]}
            c="#ded0a9"
          />
        </group>
      ))}
      <Box p={[0, 0.04, 3.5]} s={[2.2, 0.04, 1.05]} c="#6f7d5f" />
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
            <meshStandardMaterial
              color={palette.fixtures}
              side={THREE.DoubleSide}
            />
          </mesh>
          <pointLight
            color="#ffe1ab"
            intensity={5}
            distance={7}
            position={[0, -0.2, 0]}
          />
        </group>
      ))}
      <Hotspot
        position={[-3.7, 2.65, 1.7]}
        label="Komputer toko"
        icon="⌘"
        panel="market"
      />
      <Hotspot
        position={[4.3, 2.1, -2.9]}
        label="Quality control"
        icon="✓"
        panel="qc"
      />
      <Hotspot
        position={[4.4, 1.9, 2.6]}
        label="Pengiriman"
        icon="↙"
        panel="orders"
      />
      <StoreDecorations appearance={appearance} />
      <Person player position={[-1.6, 0, 1.8]} color="#e1be80" />
      {game.customers.map((c, i) => (
        <group key={c.id}>
          <Person
            position={[-2 + i * 1.9, 0, -1.2 + i * 0.4]}
            index={i}
            color={["#7f9d94", "#ad7d65", "#8891a4"][i]}
          />
          <Hotspot
            position={[-2 + i * 1.9, 2.1, -1.2 + i * 0.4]}
            label={c.name}
            icon="···"
            panel="customers"
          />
        </group>
      ))}
      {game.upgrades.includes("rack") && (
        <>
          <Box p={[2, 0.35, 3.4]} s={[2, 0.6, 0.5]} c="#8b785b" />
          {[0, 1, 2].map((i) => (
            <Guitar
              key={i}
              position={[1.3 + i * 0.65, 0.9, 3.4]}
              scale={0.55}
              color={catalog[i + 3].color}
            />
          ))}
        </>
      )}
    </group>
  );
}
export default function StoreScene() {
  const quality = useGame((s) => s.quality);
  const panel = useGame((s) => s.panel);
  return (
    <Canvas
      shadows={quality !== "Rendah"}
      dpr={quality === "Tinggi" ? [1, 2] : [1, 1.3]}
      camera={{ position: [13, 12, 17], fov: 36 }}
      gl={{ antialias: true, alpha: true }}
    >
      <color attach="background" args={["#e9e6dc"]} />
      <fog attach="fog" args={["#e9e6dc", 35, 65]} />
      <ambientLight intensity={1.5} />
      <hemisphereLight args={["#fff1d5", "#a0a58d", 1.5]} />
      <directionalLight
        position={[-4, 12, 7]}
        intensity={3}
        castShadow
        shadow-mapSize={quality === "Tinggi" ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.001}
      />
      <Suspense fallback={null}>
        <Room />
        <ContactShadows
          position={[0, -0.51, 0]}
          opacity={0.28}
          scale={24}
          blur={2.7}
          far={8}
          resolution={256}
        />
      </Suspense>
      <OrbitControls
        makeDefault
        enabled={panel === null}
        target={[0, 0.8, 0]}
        minDistance={12}
        maxDistance={27}
        minPolarAngle={0.48}
        maxPolarAngle={1.25}
        enablePan={false}
        maxAzimuthAngle={Math.PI / 2.5}
        minAzimuthAngle={-Math.PI / 2.5}
      />
    </Canvas>
  );
}
