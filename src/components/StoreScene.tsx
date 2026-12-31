"use client";
import { ShoppingBag,Truck,CheckCheck,MessageCircle } from "lucide-react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls, RoundedBox } from "@react-three/drei";
import { Suspense, useEffect, useRef, useState, useMemo } from "react";
import * as THREE from "three";
import { useGame, type Panel } from "@/stores/game";
import { staff, onDuty, premises } from "@/game/business";
import { catalog } from "@/game/catalog";
import { createLabelProjector } from "./scene-label";
import TouchControls, { type Stick } from "./TouchControls";
import { useMobile } from "./useMobile";
import { groundMotion, stationAt, stationNames } from "@/game/mobile";
import { Instrument } from "./Instrument";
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
    position: new THREE.Vector3(4.4, 1.9, 2.6),
  },
] as const;
type Labels = Map<string, HTMLDivElement>;
type OverlayProps = {
  labels: Labels;
  stick: Stick;
  setNear: (station: ReturnType<typeof stationAt>) => void;
};
function Person({
  position,
  color = "#657b5c",
  player = false,
  employee = false,
  index = 0,
  labels,
  labelId,
  stick,
  setNear,
}: {
  position: [number, number, number];
  color?: string;
  player?: boolean;
  employee?: boolean;
  index?: number;
  labels?: Labels;
  labelId?: string;
  stick?: Stick;
  setNear?: OverlayProps["setNear"];
}) {
  const group = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const keys = useRef(new Set<string>());
  const pos = useRef(new THREE.Vector3(...position));
  const near = useRef("");
  const project = useMemo(createLabelProjector, []);
  const compact=useMobile();
  const panel = useGame((s) => s.panel);
  const extra = useGame((s) => (s.game ? premises(s.game).extra : 0));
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
          3.7,
        );
        const blocked = (x: number, z: number) =>
          (x < -2.4 && z > 0.8 && z < 2.5) ||
          (x > 3.1 && x < 5.55 && z < -1.9) ||
          (x > 5.55 && (z < -2.3 || z > 2.4)) ||
          (x > 3.3 && x < 5.55 && z > 1.6) ||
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
      const n = stationAt(pos.current.x, pos.current.z);
      if (near.current !== n) {
        near.current = n;
        setNear?.(n);
      }
      target.current.set(pos.current.x * 0.16, 0.7, pos.current.z * 0.14);
      if (camera.userData.follow) camera.lookAt(target.current);
    } else if (employee) {
      group.current.rotation.y = paused
        ? 0
        : Math.sin(clock.elapsedTime * 0.8) * 0.18;
    } else if (!paused) {
      const t = clock.elapsedTime * 0.25 + index * 2;
      group.current.position.x = position[0] + Math.sin(t) * 0.6;
      group.current.position.z = position[2] + Math.cos(t) * 0.5;
      group.current.rotation.y = Math.sin(t) * 0.7;
      moving = true;
    }
    if (labelId && !panel)
      project(
        labels?.get(labelId),
        camera,
        size,
        group.current.position,
        2.1,
        player ? 18 : 17,compact,
      );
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
      {employee && (
        <Box p={[0.095, 1.1, 0.155]} s={[0.13, 0.075, 0.015]} c="#f7db98" />
      )}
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
      {panel==="market"?<ShoppingBag/>:panel==="qc"?<CheckCheck/>:panel==="orders"?<Truck/>:<MessageCircle/>}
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
function Room({ labels, setNear, stick }: OverlayProps) {
  const project = useMemo(createLabelProjector, []);
  const compact=useMobile();
  useFrame(({ camera, size }) => {
    if (useGame.getState().panel) return;
    for (const station of stations)
      project(labels.get(station.id), camera, size, station.position,0,17,compact);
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
  const display = game.inventory.filter((i) => i.location === "Display");
  return (
    <group>
      <Box
        p={[extra / 2, -0.22, 0]}
        s={[11.6 + extra, 0.42, 9.3]}
        c={palette.floor[0]}
        r={0.12}
      />
      <Box
        p={[extra / 2, -0.42, 0]}
        s={[11.8 + extra, 0.15, 9.5]}
        c="#e5dcca"
      />
      {Array.from({ length: 22 + extra * 2 }, (_, i) => (
        <Box
          key={i}
          p={[-5.25 + i * 0.5, 0.005, 0]}
          s={[0.48, 0.035, 8.8]}
          c={palette.floor[i % 4]}
        />
      ))}
      <Box
        p={[extra / 2, 1.6, -4.4]}
        s={[11.4 + extra, 3.2, 0.16]}
        c={palette.walls}
      />
      <Box p={[-5.6, 1.6, 0]} s={[0.16, 3.2, 8.9]} c={palette.walls} />
      <Box p={[5.6 + extra, 0.38, 0]} s={[0.16, 0.76, 8.9]} c={palette.walls} />
      <Box
        p={[extra / 2, 0.13, -4.25]}
        s={[11.2 + extra, 0.2, 0.12]}
        c={palette.trim}
      />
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
      <StoreSign kind="wall" name={appearance.name} logo={appearance.logo} />
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i}>
          <Box
            p={[-4.25 + i * 1.06, 1.15, -4]}
            s={[0.11, 0.13, 0.3]}
            c="#4d5142"
          />
          <Instrument
            product={catalog[[0, 1, 30, 3, 2, 31][i]]}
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
      <StoreSign kind="counter" name={appearance.name} logo={appearance.logo} />
      <Box p={[0.5, 0.52, -0.1]} s={[2.15, 1, 1.05]} c={palette.wood} />
      <Box p={[0.5, 1.07, -0.1]} s={[2.3, 0.12, 1.15]} c={palette.top} />
      {[12, 14, 16, 13, 17, 19].map((index, i) => (
        <Instrument
          key={index}
          product={catalog[index]}
          position={[
            -0.2 + (i % 3) * 0.67,
            1.26,
            -0.38 + Math.floor(i / 3) * 0.55,
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={0.56}
        />
      ))}
      <Box p={[4.4, 0.52, -2.8]} s={[1.7, 0.95, 1.1]} c={palette.wood} />
      <Box p={[4.4, 1.05, -2.8]} s={[1.9, 0.12, 1.3]} c={palette.top} />
      <Instrument
        product={
          catalog.find(
            (p) => p.id === game.inventory.find((i) => !i.checked)?.productId,
          ) ?? catalog[2]
        }
        position={[4.3, 1.2, -2.7]}
        rotation={[-Math.PI / 2, 0, Math.PI / 2]}
        scale={0.65}
      />
      <Box p={[4.3, 0.55, -4.1]} s={[1.8, 1, 0.45]} c="#a3977c" />
      {display.slice(0, 4).map((item, i) => (
        <group key={item.id} position={[2.6 + i * 0.75, 0, 0.6]}>
          <Box p={[0, 0.1, 0]} s={[0.5, 0.1, 0.55]} c="#414b3e" />
          <Box p={[0, 0.65, -0.12]} s={[0.045, 1.2, 0.045]} c="#414b3e" />
          <Instrument
            product={catalog.find((p) => p.id === item.productId)!}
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
      <StoreDecorations appearance={appearance} />
      {staff
        .filter((p) => onDuty(game, p.id))
        .map((p) => (
          <Person
            key={p.id}
            employee
            position={[...p.position]}
            color={appearance.color}
          />
        ))}
      {Array.from({ length: stages }, (_, stage) => {
        const x = 7 + stage * 3;
        return (
          <group key={stage} position={[x, 0, 0]}>
            <Box
              p={[0, 1.65, -4.2]}
              s={[2.8, 2.45, 0.15]}
              c={appearance.color}
            />
            <Box p={[0, 0.04, 0]} s={[2.6, 0.025, 3.5]} c={palette.trim} />
            {[-3.45, 3.05].map((z, row) => (
              <group key={z} position={[0, 0, z]}>
                <Box p={[0, 0.37, 0]} s={[2.8, 0.74, 0.86]} c={palette.wood} />
                <Box p={[0, 0.76, 0]} s={[2.9, 0.08, 0.93]} c={palette.top} />
                {[-0.9, 0, 0.9].map((offset, i) => {
                  const index = stage * 6 + row * 3 + i;
                  const unit = display[4 + index];
                  return (
                    <Instrument
                      key={i}
                      product={
                        catalog.find((p) => p.id === unit?.productId) ??
                        catalog[[0, 1, 30, 3, 2, 31][index % 6]]
                      }
                      position={[offset, 1.19, 0]}
                      scale={0.71}
                      rotation={[0, -0.15, 0]}
                    />
                  );
                })}
              </group>
            ))}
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
          position={[-2 + i * 1.9, 0, -1.2 + i * 0.4]}
          index={i}
          color={["#7f9d94", "#ad7d65", "#8891a4"][i]}
        />
      ))}
      {game.upgrades.includes("rack") && (
        <>
          <Box p={[2, 0.35, 3.4]} s={[2, 0.6, 0.5]} c="#8b785b" />
          {[0, 1, 2].map((i) => (
            <Instrument
              key={i}
              position={[1.3 + i * 0.65, 0.9, 3.4]}
              scale={0.55}
              product={catalog[i + 3]}
            />
          ))}
        </>
      )}
    </group>
  );
}
function Framing({ mobile, extra }: { mobile: boolean; extra: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const ratio = size.width / size.height;
    camera.zoom = mobile
      ? (Math.min(ratio > 1.35 ? 0.78 : 1, ratio * 1.05) * 14) / (14 + extra)
      : 1;
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height, mobile, extra]);
  return null;
}
export default function StoreScene() {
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
  const extra = useGame((s) => (s.game ? premises(s.game).extra : 0));
  const quality = useGame((s) => s.quality);
  const panel = useGame((s) => s.panel);
  return (
    <>
      <Canvas
        shadows={quality !== "Rendah" && (!mobile || quality === "Tinggi")}
        dpr={quality === "Tinggi" ? [1, 2] : mobile ? 1 : [1, 1.3]}
        camera={{ position: [13, 12, 17], fov: 36 }}
        gl={{ antialias: true, alpha: true }}
      >
        <Framing mobile={mobile} extra={extra} />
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
          <Room labels={labels} setNear={setNear} stick={stick} />
          {(!mobile || quality === "Tinggi") && (
            <ContactShadows
              position={[0, -0.51, 0]}
              opacity={0.28}
              scale={24 + extra * 2}
              blur={2.7}
              far={8}
              resolution={256}
            />
          )}
        </Suspense>
        <OrbitControls
          makeDefault
          enabled={panel === null}
          target={[extra / 2, 0.8, 0]}
          minDistance={12}
          maxDistance={27 + extra}
          minPolarAngle={0.48}
          maxPolarAngle={1.25}
          enablePan={false}
          maxAzimuthAngle={Math.PI / 2.5}
          minAzimuthAngle={-Math.PI / 2.5}
        />
      </Canvas>
      {mobile && !panel && <TouchControls stick={stick} near={near} />}
      <div className="scene-labels" hidden={panel !== null}>
        {stations.map((station) => (
          <div
            className="scene-anchor"
            key={station.id}
            ref={anchor(station.id)}
          >
            <Hotspot
              label={station.label}
              icon={station.icon}
              panel={station.id}
            />
          </div>
        ))}
        {customers?.map((c) => (
          <div className="scene-anchor" key={c.id} ref={anchor(c.id)}>
            <Hotspot
              label={c.seller ? c.name + " · Jual barang" : c.name}
              icon="···"
              panel="customers"
            />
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
