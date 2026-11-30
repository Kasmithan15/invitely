import { Canvas, useFrame } from '@react-three/fiber';
import { motion } from 'framer-motion';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { formatDate, formatTime } from '../../api.js';
import { Countdown, Drift, GuestInfo, RsvpForm, Schedule, Venue } from '../shared/index.jsx';
import { Reflections } from '../shared/three.jsx';
import './engagement.css';

function Ring({ gold, stone, spin }) {
  const group = useRef();
  const gemProfile = useMemo(
    () => [new THREE.Vector2(0, -0.34), new THREE.Vector2(0.3, -0.02), new THREE.Vector2(0.3, 0.04), new THREE.Vector2(0.19, 0.15), new THREE.Vector2(0, 0.15)],
    [],
  );
  useFrame((state, dt) => {
    const g = group.current;
    // camera glides in on load
    state.camera.position.z += (5.2 - state.camera.position.z) * Math.min(1, dt * 1.2);
    spin.current.vel *= 0.95;
    g.rotation.y += dt * 0.45 + spin.current.vel;
    g.rotation.x = -0.35 + Math.sin(state.clock.elapsedTime * 0.5) * 0.08;
    g.position.y = -0.35 + Math.sin(state.clock.elapsedTime * 0.8) * 0.05;
  });
  return (
    <group ref={group}>
      <mesh>
        <torusGeometry args={[1, 0.11, 48, 180]} />
        <meshStandardMaterial color={gold} metalness={1} roughness={0.16} envMapIntensity={1.4} />
      </mesh>
      {/* setting */}
      <mesh position={[0, 1.13, 0]}>
        <cylinderGeometry args={[0.2, 0.12, 0.12, 24]} />
        <meshStandardMaterial color={gold} metalness={1} roughness={0.2} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.25, 1.33, Math.sin(a) * 0.25]} rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]}>
            <cylinderGeometry args={[0.022, 0.03, 0.34, 8]} />
            <meshStandardMaterial color={gold} metalness={1} roughness={0.2} />
          </mesh>
        );
      })}
      <mesh position={[0, 1.5, 0]}>
        <latheGeometry args={[gemProfile, 10]} />
        <meshPhysicalMaterial color={stone} metalness={0} roughness={0} transmission={0.92} ior={2.2} thickness={0.6} envMapIntensity={2.5} flatShading clearcoat={1} />
      </mesh>
    </group>
  );
}

export default function EngagementRing({ invitation, onRsvp, preview }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const spin = useRef({ vel: 0 });
  const drag = useRef(null);

  const vars = {
    '--i-ink': th.primary,
    '--i-accent': th.accent,
    '--i-on-accent': th.background,
    '--i-bg': th.background,
    '--i-surface': `color-mix(in srgb, ${th.primary} 6%, ${th.background})`,
    '--i-line': `color-mix(in srgb, ${th.primary} 18%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 62%, ${th.background})`,
    '--i-font': "'Jost', system-ui, sans-serif",
    '--i-display': "'Bodoni Moda', Georgia, serif",
  };

  const onDown = (e) => { drag.current = e.clientX; };
  const onMove = (e) => {
    if (drag.current == null) return;
    spin.current.vel = (e.clientX - drag.current) * 0.004;
    drag.current = e.clientX;
  };
  const onUp = () => { drag.current = null; };

  return (
    <div className="inv eng" style={vars}>
      <Drift count={18} className="eng-spark" seed={5} />
      <header className="eng-hero">
        <div className="eng-canvas" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} aria-label="A 3D engagement ring. Drag to spin it." role="img">
          <Canvas camera={{ position: [0, 0.4, 10], fov: 35 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}>
            <Reflections />
            <ambientLight intensity={0.3} />
            <directionalLight position={[4, 6, 5]} intensity={2} />
            <pointLight position={[-3, 2, 3]} intensity={20} color={th.accent} />
            <Ring gold={th.accent} stone={th.stone} spin={spin} />
          </Canvas>
          <span className="eng-hint">Drag to spin</span>
        </div>
        <motion.div className="eng-names" initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.8, duration: 1.1 }}>
          {invitation.guest && <p className="eng-guest">Dear {invitation.guest.name}</p>}
          <h1>{d.partner1} <i>&amp;</i> {d.partner2}</h1>
          {d.headline && <p className="eng-headline">{d.headline}</p>}
        </motion.div>
      </header>

      <motion.section className="eng-intro" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
        {d.photo && <img src={d.photo} alt={`${d.partner1} and ${d.partner2}`} className="eng-photo" />}
        <div>
          {d.message && <p className="eng-msg">{d.message}</p>}
          <p className="eng-date">
            <span>{formatDate(d.date)}</span>
            {d.time && <span>{formatTime(d.time)}</span>}
            {d.venueName && <span>{d.venueName}</span>}
          </p>
        </div>
      </motion.section>

      <section className="eng-grid">
        <div className="eng-panel"><h2>The evening</h2><Schedule items={d.schedule} /></div>
        <div className="eng-panel"><h2>Until then</h2><Countdown details={d} /><GuestInfo details={d} /></div>
        <div className="eng-panel"><h2>Venue</h2><Venue details={d} title={event.title} /></div>
      </section>

      <section className="eng-rsvp">
        <RsvpForm invitation={invitation} onSubmit={onRsvp} preview={preview} burstColors={[th.accent, th.stone, '#ffffff']} labels={{ title: 'Kindly reply' }} />
      </section>
    </div>
  );
}
