import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* Realistic real-time 3D layers shared by the designs.
   Reflections gives metal, glass and gloss a studio environment to reflect. */

export function Reflections() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

export function Scene3D({ children, className = '', camera = { position: [0, 0, 8], fov: 40 } }) {
  return (
    <div className={`inv-3d ${className}`} aria-hidden="true">
      <Canvas dpr={[1, 1.75]} camera={camera} gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}>
        <Reflections />
        <ambientLight intensity={0.45} />
        <directionalLight position={[3, 5, 4]} intensity={1.8} />
        <directionalLight position={[-4, -2, 2]} intensity={0.5} />
        {children}
      </Canvas>
    </div>
  );
}

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Shared animation for a field of instanced objects that drift, sway and tumble
function useDrift(ref, items, { fall = 0.6, top = 6, bottom = -6, spin = 1 }) {
  const reduce = useReducedMotion();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((state, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    const step = reduce ? 0 : Math.min(dt, 0.05);
    items.forEach((p, i) => {
      p.y -= fall * p.speed * step;
      if (fall > 0 && p.y < bottom) p.y = top;
      if (fall < 0 && p.y > top) p.y = bottom;
      p.rx += p.vx * step * spin;
      p.rz += p.vz * step * spin;
      dummy.position.set(p.x + Math.sin(t * 0.7 + p.phase) * 0.5, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry + t * 0.3 * spin * (reduce ? 0 : 1), p.rz);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
}

function makeItems(count, seed, spreadX = 7, spreadY = 12, depth = 4) {
  const r = seeded(seed);
  return Array.from({ length: count }, () => ({
    x: (r() - 0.5) * spreadX * 2,
    y: (r() - 0.5) * spreadY,
    z: -r() * depth,
    rx: r() * 6, ry: r() * 6, rz: r() * 6,
    vx: 0.6 + r() * 1.2, vz: 0.4 + r() * 1,
    speed: 0.6 + r() * 0.8,
    phase: r() * 6,
    s: 0.75 + r() * 0.6,
  }));
}

// Rose petals: a curved, cupped petal shape with soft satin shading
export function PetalShower({ colors, count = 70, seed = 9 }) {
  const ref = useRef();
  const items = useMemo(() => makeItems(count, seed), [count, seed]);
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.22);
    shape.bezierCurveTo(0.2, -0.16, 0.24, 0.12, 0.08, 0.22);
    shape.bezierCurveTo(0.03, 0.25, -0.03, 0.25, -0.08, 0.22);
    shape.bezierCurveTo(-0.24, 0.12, -0.2, -0.16, 0, -0.22);
    const g = new THREE.ShapeGeometry(shape, 14);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, x * x * 2.2 - (y + 0.22) * 0.25);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => {
    const c = new THREE.Color();
    items.forEach((_, i) => ref.current.setColorAt(i, c.set(colors[i % colors.length])));
    ref.current.instanceColor.needsUpdate = true;
  }, [items, colors]);
  useDrift(ref, items, { fall: 0.55 });
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]}>
      <meshPhysicalMaterial side={THREE.DoubleSide} roughness={0.55} sheen={1} sheenRoughness={0.4} sheenColor="#ffffff" />
    </instancedMesh>
  );
}

// Polished gold hearts rising slowly
export function GoldHearts({ color = '#c9a25a', count = 26, seed = 4 }) {
  const ref = useRef();
  const items = useMemo(() => makeItems(count, seed, 7, 12, 5).map((p) => ({ ...p, s: p.s * 0.55 })), [count, seed]);
  const geometry = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.5);
    s.bezierCurveTo(-0.15, -0.35, -0.6, -0.1, -0.55, 0.2);
    s.bezierCurveTo(-0.5, 0.5, -0.1, 0.55, 0, 0.3);
    s.bezierCurveTo(0.1, 0.55, 0.5, 0.5, 0.55, 0.2);
    s.bezierCurveTo(0.6, -0.1, 0.15, -0.35, 0, -0.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 6, curveSegments: 18 });
    g.center();
    return g;
  }, []);
  useDrift(ref, items, { fall: -0.35, spin: 0.5 });
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]}>
      <meshStandardMaterial color={color} metalness={1} roughness={0.22} envMapIntensity={1.3} />
    </instancedMesh>
  );
}

// Glass, chrome and brand-coloured shapes floating with pointer parallax (corporate)
export function FloatingShapes({ accent, highlight }) {
  const group = useRef();
  const reduce = useReducedMotion();
  const { pointer } = useThree();
  useFrame((state, dt) => {
    const g = group.current;
    const t = reduce ? 0 : state.clock.elapsedTime;
    g.children.forEach((m, i) => {
      m.position.y = m.userData.y + Math.sin(t * 0.6 + i) * 0.25;
      m.rotation.x = t * 0.15 * (i % 2 ? 1 : -1);
      m.rotation.y = t * 0.2;
    });
    g.rotation.y += ((pointer.x * 0.25) - g.rotation.y) * Math.min(1, dt * 2);
    g.rotation.x += ((-pointer.y * 0.15) - g.rotation.x) * Math.min(1, dt * 2);
  });
  return (
    <group ref={group}>
      <mesh position={[-3.6, 1.6, -1]} userData={{ y: 1.6 }}>
        <sphereGeometry args={[0.9, 64, 64]} />
        <meshPhysicalMaterial color="#ffffff" transmission={1} roughness={0.05} thickness={1.2} ior={1.45} />
      </mesh>
      <mesh position={[3.8, -1.4, -1.5]} userData={{ y: -1.4 }}>
        <torusGeometry args={[0.8, 0.28, 48, 120]} />
        <meshStandardMaterial color={accent} metalness={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[3.2, 2.1, -2.5]} userData={{ y: 2.1 }}>
        <icosahedronGeometry args={[0.6, 0]} />
        <meshStandardMaterial color="#d9dee8" metalness={1} roughness={0.12} />
      </mesh>
      <mesh position={[-3, -1.9, -2]} userData={{ y: -1.9 }}>
        <boxGeometry args={[0.9, 0.9, 0.9]} />
        <meshPhysicalMaterial color={highlight} roughness={0.15} clearcoat={1} />
      </mesh>
    </group>
  );
}
