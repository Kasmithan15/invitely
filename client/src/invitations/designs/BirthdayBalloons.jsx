import { Canvas, useFrame } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import { formatDate, formatTime } from '../../api.js';
import { Burst, Countdown, GuestInfo, RsvpForm, Schedule, Venue } from '../shared/index.jsx';
import { Reflections } from '../shared/three.jsx';
import './birthday.css';

// One glossy 3D balloon that bobs, sways and pops when tapped, then floats back up.
function Balloon({ position, color, phase, onPop }) {
  const ref = useRef();
  const scale = useRef(0);
  const [popped, setPopped] = useState(false);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const g = ref.current;
    g.position.y = position[1] + Math.sin(t * 0.8 + phase) * 0.22;
    g.rotation.z = Math.sin(t * 0.6 + phase) * 0.12;
    g.rotation.y += dt * 0.2;
    const target = popped ? 0 : 1;
    scale.current += (target - scale.current) * Math.min(1, dt * (popped ? 18 : 3));
    g.scale.setScalar(Math.max(0.001, scale.current));
  });
  const pop = (e) => {
    e.stopPropagation();
    if (popped) return;
    setPopped(true);
    onPop();
    setTimeout(() => setPopped(false), 2500);
  };
  return (
    <group ref={ref} position={position} onClick={pop} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
      <mesh scale={[1, 1.18, 1]}>
        <sphereGeometry args={[0.55, 40, 40]} />
        <meshPhysicalMaterial color={color} roughness={0.22} metalness={0} clearcoat={1} clearcoatRoughness={0.08} sheen={0.3} envMapIntensity={1.1} />
      </mesh>
      <mesh position={[0, -0.68, 0]}>
        <coneGeometry args={[0.09, 0.14, 16]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      <mesh position={[0, -1.55, 0]}>
        <cylinderGeometry args={[0.007, 0.007, 1.7, 4]} />
        <meshBasicMaterial color="#3a3550" />
      </mesh>
    </group>
  );
}

function Balloons({ colors, onPop }) {
  const list = useMemo(() => {
    let s = 11;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 9 }, (_, i) => ({
      position: [-3.6 + i * 0.9 + (r() - 0.5) * 0.3, 0.2 + (i % 3) * 0.45 - 0.3 + r() * 0.3, -r() * 1.6],
      color: colors[i % colors.length],
      phase: r() * 6,
    }));
  }, [colors]);
  return list.map((b, i) => <Balloon key={i} {...b} onPop={onPop} />);
}

function Cake({ candles, out, accent, ink }) {
  const n = Math.max(1, Math.min(candles, 7));
  const span = 100;
  return (
    <svg viewBox="0 0 240 210" className="bd-cake" aria-hidden="true">
      <ellipse cx="120" cy="196" rx="104" ry="10" fill={ink} opacity=".15" />
      <rect x="30" y="130" width="180" height="62" rx="12" fill="#fff" />
      <path d="M30 146 q15 14 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 v-6 a12 12 0 0 0 -12 -10 h-156 a12 12 0 0 0 -12 10z" fill={accent} />
      <rect x="55" y="88" width="130" height="46" rx="10" fill="#fff" />
      <path d="M55 102 q13 12 26 0 t26 0 t26 0 t26 0 t26 0 v-4 a10 10 0 0 0 -10 -10 h-110 a10 10 0 0 0 -10 10z" fill={ink} opacity=".9" />
      {[50, 90, 130, 170].map((x) => <circle key={x} cx={x + 12} cy={170} r="4" fill={accent} opacity=".6" />)}
      {Array.from({ length: n }, (_, i) => {
        const x = n === 1 ? 120 : 120 - span / 2 + (i * span) / (n - 1);
        return (
          <g key={i} transform={`translate(${x} 0)`}>
            <rect x="-4" y="56" width="8" height="34" rx="2" fill={i % 2 ? accent : '#3dc6ff'} />
            <rect x="-4" y="62" width="8" height="4" fill="#fff" opacity=".7" />
            <rect x="-4" y="74" width="8" height="4" fill="#fff" opacity=".7" />
            <line x1="0" y1="56" x2="0" y2="50" stroke={ink} strokeWidth="1.5" />
            {out ? (
              <circle className="bd-smoke" cx="0" cy="44" r="5" fill={ink} opacity=".2" />
            ) : (
              <g className="bd-flame" style={{ animationDelay: `${i * 0.13}s` }}>
                <path d="M0 30 C7 39 6 47 0 50 C-6 47 -7 39 0 30Z" fill="#ffb020" />
                <path d="M0 38 C3 42 3 47 0 49 C-3 47 -3 42 0 38Z" fill="#fff6c9" />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function BirthdayBalloons({ invitation, onRsvp, preview }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const [out, setOut] = useState(false);
  const [bursts, setBursts] = useState(0);
  const colors = useMemo(() => [th.balloon1, th.balloon2, th.balloon3, th.accent, '#ffffff'], [th]);
  const burstColors = [th.balloon1, th.balloon2, th.balloon3, th.primary];

  const vars = {
    '--i-ink': th.primary,
    '--i-accent': th.accent,
    '--i-bg': th.background,
    '--i-surface': '#ffffff',
    '--i-line': `color-mix(in srgb, ${th.primary} 14%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 65%, #fff)`,
    '--i-font': "'Fredoka', system-ui, sans-serif",
    '--i-display': "'Fredoka', system-ui, sans-serif",
    '--b2': th.balloon2,
    '--b3': th.balloon3,
  };

  return (
    <div className="inv bd" style={vars}>
      <header className="bd-hero">
        <div className="bd-sky">
          <Canvas camera={{ position: [0, 0, 6], fov: 45 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
            <Reflections />
            <ambientLight intensity={0.75} />
            <directionalLight position={[3, 4, 5]} intensity={1.6} />
            <pointLight position={[-4, -2, 3]} intensity={12} color={th.balloon2} />
            <Balloons colors={colors} onPop={() => setBursts((b) => b + 1)} />
          </Canvas>
          <AnimatePresence>{bursts > 0 && <Burst key={bursts} colors={burstColors} count={18} origin={{ x: '50%', y: '45%' }} />}</AnimatePresence>
          <span className="bd-tip">Tap a balloon</span>
        </div>
        <motion.div className="bd-title" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 90, damping: 12, delay: 0.2 }}>
          {d.photo && <img className="bd-photo" src={d.photo} alt={d.name} />}
          <p className="bd-kicker">{invitation.guest ? `${invitation.guest.name}, you’re invited!` : 'You’re invited!'}</p>
          <h1>
            {d.name} is turning
            {d.age !== '' && d.age != null && <span className="bd-age">{d.age}</span>}
          </h1>
          {d.message && <p className="bd-msg">{d.message}</p>}
          <p className="bd-when"><b>{formatDate(d.date)}</b>{d.time && <> at {formatTime(d.time)}</>}{d.venueName && <> · {d.venueName}</>}</p>
        </motion.div>
      </header>

      <section className="bd-cake-band">
        <div className="bd-cake-wrap">
          <Cake candles={Number(d.age) || 5} out={out} accent={th.accent} ink={th.primary} />
          {out && <Burst colors={burstColors} count={40} origin={{ x: '50%', y: '30%' }} />}
        </div>
        <div className="bd-cake-copy">
          <h2>{out ? 'Make a wish!' : 'Help blow out the candles'}</h2>
          <p>{out ? 'Now come and celebrate in person.' : 'Tap the button and make a wish for the birthday star.'}</p>
          <button type="button" className="inv-btn" onClick={() => setOut((o) => !o)}>{out ? 'Light them again' : 'Blow out the candles'}</button>
        </div>
      </section>

      <section className="bd-grid">
        <div className="bd-panel"><h2>Party plan</h2><Schedule items={d.schedule} /></div>
        <div className="bd-panel"><h2>Countdown</h2><Countdown details={d} /><GuestInfo details={d} /></div>
        <div className="bd-panel"><h2>Where</h2><Venue details={d} title={event.title} /></div>
      </section>

      <section className="bd-rsvp">
        <RsvpForm invitation={invitation} onSubmit={onRsvp} preview={preview} burstColors={burstColors} labels={{ title: 'Are you coming?', attending: 'Count me in!', maybe: 'Maybe', declined: 'Can’t make it' }} />
      </section>
    </div>
  );
}
