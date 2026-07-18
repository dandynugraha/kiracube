"use client";

// Rubik 3D renderer + animasi move — Three.js via @react-three/fiber.
// State cube direpresentasikan sebagai facelet string 54 char (urutan URFDLB, konvensi cubejs).

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import { useMemo, useRef, useEffect } from "react";
import * as THREE from "three";
import { STICKER_COLORS } from "@/lib/constants";

const PLASTIC = "#14121C";
const GAP = 1.06;

type Vec3 = [number, number, number];

interface FaceletDef {
  pos: Vec3; // koordinat cubie (-1..1)
  normal: Vec3; // arah sticker
}

// Mapping index facelet (0..53) → posisi cubie + normal, konvensi kociemba/cubejs:
// U dilihat dengan B di atas; F/R/L/B dilihat frontal dengan U di atas; D dilihat dengan F di atas.
function buildFaceletDefs(): FaceletDef[] {
  const defs: FaceletDef[] = [];
  const faces: { origin: Vec3; right: Vec3; down: Vec3; normal: Vec3 }[] = [
    { origin: [-1, 1, -1], right: [1, 0, 0], down: [0, 0, 1], normal: [0, 1, 0] }, // U
    { origin: [1, 1, 1], right: [0, 0, -1], down: [0, -1, 0], normal: [1, 0, 0] }, // R
    { origin: [-1, 1, 1], right: [1, 0, 0], down: [0, -1, 0], normal: [0, 0, 1] }, // F
    { origin: [-1, -1, 1], right: [1, 0, 0], down: [0, 0, -1], normal: [0, -1, 0] }, // D
    { origin: [-1, 1, -1], right: [0, 0, 1], down: [0, -1, 0], normal: [-1, 0, 0] }, // L
    { origin: [1, 1, -1], right: [-1, 0, 0], down: [0, -1, 0], normal: [0, 0, -1] }, // B
  ];
  for (const f of faces) {
    for (let i = 0; i < 9; i++) {
      const c = i % 3;
      const r = Math.floor(i / 3);
      defs.push({
        pos: [
          f.origin[0] + f.right[0] * c + f.down[0] * r,
          f.origin[1] + f.right[1] * c + f.down[1] * r,
          f.origin[2] + f.right[2] * c + f.down[2] * r,
        ],
        normal: f.normal,
      });
    }
  }
  return defs;
}

const FACELET_DEFS = buildFaceletDefs();

// normal → index material BoxGeometry: [+x, -x, +y, -y, +z, -z]
function normalToMatIndex(n: Vec3): number {
  if (n[0] === 1) return 0;
  if (n[0] === -1) return 1;
  if (n[1] === 1) return 2;
  if (n[1] === -1) return 3;
  if (n[2] === 1) return 4;
  return 5;
}

/** Peta warna sticker per cubie: key "x,y,z" → warna[6 sisi box]. */
function stickerMap(facelets: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        if (x === 0 && y === 0 && z === 0) continue;
        map.set(`${x},${y},${z}`, Array(6).fill(PLASTIC));
      }
  for (let i = 0; i < 54; i++) {
    const def = FACELET_DEFS[i];
    const key = def.pos.join(",");
    const colors = map.get(key);
    if (colors) colors[normalToMatIndex(def.normal)] = STICKER_COLORS[facelets[i]] ?? PLASTIC;
  }
  return map;
}

/** Parse notasi move → { axis, layer, angle }. Sudut = rotasi grup (radian). */
function parseMove(move: string): { axis: "x" | "y" | "z"; layer: number; angle: number } {
  const face = move[0];
  const suffix = move.slice(1);
  const base: Record<string, { axis: "x" | "y" | "z"; layer: number; dir: number }> = {
    R: { axis: "x", layer: 1, dir: -1 },
    L: { axis: "x", layer: -1, dir: 1 },
    U: { axis: "y", layer: 1, dir: -1 },
    D: { axis: "y", layer: -1, dir: 1 },
    F: { axis: "z", layer: 1, dir: -1 },
    B: { axis: "z", layer: -1, dir: 1 },
  };
  const b = base[face];
  const turns = suffix === "2" ? 2 : 1;
  const sign = suffix === "'" ? -1 : 1;
  return { axis: b.axis, layer: b.layer, angle: b.dir * sign * turns * (Math.PI / 2) };
}

function Cubie({ position, colors }: { position: Vec3; colors: string[] }) {
  return (
    <RoundedBox args={[0.96, 0.96, 0.96]} radius={0.07} smoothness={3} position={[position[0] * GAP, position[1] * GAP, position[2] * GAP]}>
      {colors.map((c, i) => (
        <meshStandardMaterial key={i} attach={`material-${i}`} color={c} roughness={0.35} metalness={0.05} />
      ))}
    </RoundedBox>
  );
}

function CubeModel({
  facelets,
  animMove,
  onAnimDone,
}: {
  facelets: string;
  animMove: string | null;
  onAnimDone: () => void;
}) {
  const stickers = useMemo(() => stickerMap(facelets), [facelets]);
  const rotGroup = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const parsed = useMemo(() => (animMove ? parseMove(animMove) : null), [animMove]);

  useEffect(() => {
    progress.current = 0;
    if (rotGroup.current) rotGroup.current.rotation.set(0, 0, 0);
  }, [animMove]);

  useFrame((_, delta) => {
    if (!parsed || !rotGroup.current) return;
    progress.current = Math.min(1, progress.current + delta * 1.8);
    // easing halus (smoothstep)
    const t = progress.current;
    const eased = t * t * (3 - 2 * t);
    rotGroup.current.rotation.set(0, 0, 0);
    rotGroup.current.rotation[parsed.axis] = parsed.angle * eased;
    if (progress.current >= 1) {
      onAnimDone();
    }
  });

  const cubies: { key: string; pos: Vec3; colors: string[]; moving: boolean }[] = [];
  stickers.forEach((colors, key) => {
    const pos = key.split(",").map(Number) as Vec3;
    const moving = parsed
      ? (parsed.axis === "x" && pos[0] === parsed.layer) ||
        (parsed.axis === "y" && pos[1] === parsed.layer) ||
        (parsed.axis === "z" && pos[2] === parsed.layer)
      : false;
    cubies.push({ key, pos, colors, moving });
  });

  return (
    <group>
      <group ref={rotGroup}>
        {cubies
          .filter((c) => c.moving)
          .map((c) => (
            <Cubie key={c.key} position={c.pos} colors={c.colors} />
          ))}
      </group>
      {cubies
        .filter((c) => !c.moving)
        .map((c) => (
          <Cubie key={c.key} position={c.pos} colors={c.colors} />
        ))}
    </group>
  );
}

export default function Cube3D({
  facelets,
  animMove = null,
  onAnimDone = () => {},
  height = 300,
}: {
  facelets: string;
  animMove?: string | null;
  onAnimDone?: () => void;
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full touch-none">
      <Canvas dpr={[1, 2]} camera={{ position: [4.2, 4, 5], fov: 42 }}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[6, 8, 5]} intensity={1.2} />
        <directionalLight position={[-6, -4, -5]} intensity={0.4} />
        <CubeModel facelets={facelets} animMove={animMove} onAnimDone={onAnimDone} />
        <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0.6} maxPolarAngle={2.4} />
      </Canvas>
    </div>
  );
}
