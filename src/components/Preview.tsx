"use client";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { StudioReflections } from "./StoreEffects";
import { Instrument } from "./Instrument";
import type { Product } from "@/game/catalog";
export default function Preview({ product }: { product: Product }) {
  const guitar = product.category === "Gitar";
  return (
    <div className="instrument-preview">
      <Canvas
        frameloop="demand"
        camera={{ position: [0.32, 0.14, 3.15], fov: 40 }}
        dpr={[1, 2]}
      >
        <StudioReflections />
        <hemisphereLight intensity={1.1} />
        <directionalLight position={[-3, 4, 5]} intensity={1.95} />
        <directionalLight position={[-4, 1, -2]} intensity={1.5} />
        <Instrument
          product={product}
          position={[0, guitar ? -0.5 : 0, 0]}
          scale={guitar ? 1 : 1.65}
        />
        <OrbitControls enablePan={false} minDistance={1.2} maxDistance={5} />
      </Canvas>
    </div>
  );
}
