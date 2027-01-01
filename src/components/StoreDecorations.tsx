"use client";

import type { Appearance } from "@/game/customization";
import SurfaceMaterial from "./SurfaceMaterial";
import type { Surface } from "@/game/pbr";

function Block({
  position,
  size,
  color,
  surface = "wood",
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  surface?: Surface;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <SurfaceMaterial color={color} surface={surface} />
    </mesh>
  );
}
function TallPlant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.19, 0.6, 12]} />
        <SurfaceMaterial color="#b68565" surface="ceramic" />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[
            Math.sin(i * 2) * 0.16,
            0.95 + (i % 2) * 0.15,
            Math.cos(i * 2) * 0.16,
          ]}
          rotation={[Math.sin(i) * 0.4, i, Math.cos(i) * 0.4]}
          scale={[1, 3.1, 1]}
          castShadow
        >
          <sphereGeometry args={[0.13, 8, 8]} />
          <meshStandardMaterial color={i % 2 ? "#658152" : "#88a26a"} />
        </mesh>
      ))}
    </group>
  );
}
export default function StoreDecorations({
  appearance,
  lamps = true,
}: {
  appearance: Appearance;
  lamps?: boolean;
}) {
  const placed = appearance.placedDecorations;
  return (
    <group>
      {placed.includes("plants") && (
        <>
          <TallPlant position={[5.1, 0, -3.8]} />
          <TallPlant position={[-1.5, 0, -3.05]} />
        </>
      )}
      {placed.includes("vinyl") &&
        [0, 1, 2].map((i) => (
          <group
            key={i}
            position={[3.1 + i * 0.75, 2.5, -4.29]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <mesh castShadow>
              <cylinderGeometry args={[0.28, 0.28, 0.025, 32]} />
              <meshStandardMaterial color="#303734" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.018, 0]}>
              <cylinderGeometry args={[0.095, 0.095, 0.012, 24]} />
              <meshStandardMaterial
                color={["#b48b5b", appearance.color, "#b795a9"][i]}
              />
            </mesh>
          </group>
        ))}
      {placed.includes("rug") && (
        <group position={[0, 0.035, 1.8]}>
          <Block
            position={[0, 0, 0]}
            size={[3.25, 0.018, 1.65]}
            surface="fabric"
            color="#c4ac7b"
          />
          <Block
            position={[0, 0.011, 0]}
            size={[2.96, 0.006, 1.39]}
            surface="fabric"
            color={appearance.color}
          />
          {[-1, 0, 1].map((i) => (
            <mesh
              key={i}
              position={[i * 0.83, 0.017, 0]}
              rotation={[-Math.PI / 2, 0, Math.PI / 4]}
            >
              <planeGeometry args={[0.44, 0.44]} />
              <SurfaceMaterial color="#dfd3ae" surface="fabric" />
            </mesh>
          ))}
        </group>
      )}
      {placed.includes("bench") && (
        <group position={[-3.25, 0, 3.5]}>
          <Block
            position={[0, 0.51, 0]}
            size={[2.4, 0.16, 0.7]}
            color="#b89b70"
          />
          <Block
            position={[0, 0.96, 0.29]}
            size={[2.4, 0.7, 0.12]}
            color={appearance.color}
          />
          {[-1, 1].map((x) => (
            <group key={x}>
              <Block
                position={[x, 0.25, 0]}
                size={[0.13, 0.5, 0.53]}
                surface="metal"
                color="#485646"
              />
              <Block
                position={[x, 0.78, 0]}
                size={[0.11, 0.13, 0.74]}
                surface="metal"
                color="#485646"
              />
            </group>
          ))}
        </group>
      )}
      {placed.includes("speakers") &&
        [-4.4, 2.9].map((x) => (
          <group key={x} position={[x, 0, -2.75]}>
            <Block
              position={[0, 0.53, 0]}
              size={[0.6, 1.02, 0.46]}
              surface="plastic"
              color="#414c44"
            />
            {[0.35, 0.76].map((y) => (
              <mesh
                key={y}
                position={[0, y, 0.244]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry
                  args={[
                    y === 0.35 ? 0.19 : 0.1,
                    y === 0.35 ? 0.19 : 0.1,
                    0.025,
                    24,
                  ]}
                />
                <meshStandardMaterial color="#202a24" roughness={0.4} />
              </mesh>
            ))}
            <Block
              position={[0, 0.1, 0]}
              size={[0.72, 0.13, 0.58]}
              color="#929780"
            />
          </group>
        ))}
      {placed.includes("lights") && (
        <>
          <mesh position={[-1.5, 2.86, -4.09]}>
            <boxGeometry args={[6.5, 0.045, 0.04]} />
            <meshStandardMaterial
              color="#ffe5ab"
              emissive="#ffd38a"
              emissiveIntensity={2}
            />
          </mesh>
          {lamps && (
            <>
              <pointLight
                position={[-3.8, 2.6, -3.5]}
                color="#ffdc9c"
                intensity={3}
                distance={4}
              />
              <pointLight
                position={[0.9, 2.6, -3.5]}
                color="#ffdc9c"
                intensity={3}
                distance={4}
              />
            </>
          )}
        </>
      )}
    </group>
  );
}
