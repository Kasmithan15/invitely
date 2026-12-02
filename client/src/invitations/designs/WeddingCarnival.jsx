import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { formatDate, formatTime } from '../../api.js';
import { Countdown, GuestInfo, RsvpForm, Schedule, SinkAfter, SinkHero, Venue } from '../shared/index.jsx';
import './carnival.css';

/* Wedding Carnival: a pastel garden-carnival scene (arches, Ferris wheel, lanterns, pampas, balloons).
   On opening, curtains part and the couple walk in from either side and meet hand in hand.
   The couple is an original vector illustration; an uploaded couple picture replaces it. */

const SKIN_GROOM = '#e2a982';
const SKIN_BRIDE = '#efbf9c';
const HAIR = '#2a1b15';

function Groom({ walking }) {
  return (
    <g>
      <ellipse cx="100" cy="432" rx="62" ry="9" fill="#000" opacity=".12" />
      {/* legs swing while walking */}
      <g className={walking ? 'cv-leg a' : 'cv-leg'} style={{ transformOrigin: '86px 305px' }}>
        <rect x="74" y="300" width="24" height="122" rx="10" fill="#f3ede4" />
        <ellipse cx="84" cy="424" rx="17" ry="8" fill="#3b2a22" />
      </g>
      <g className={walking ? 'cv-leg b' : 'cv-leg'} style={{ transformOrigin: '114px 305px' }}>
        <rect x="102" y="300" width="24" height="122" rx="10" fill="#ebe3d8" />
        <ellipse cx="118" cy="424" rx="17" ry="8" fill="#3b2a22" />
      </g>
      {/* left arm */}
      <path d="M58 158 Q38 210 42 272" stroke="#f7f2ea" strokeWidth="24" strokeLinecap="round" fill="none" />
      <path d="M58 158 Q38 210 42 272" stroke="#d9cfc2" strokeWidth="24" strokeLinecap="round" fill="none" opacity=".25" />
      <circle cx="43" cy="282" r="11" fill={SKIN_GROOM} />
      {/* sherwani */}
      <path d="M60 148 Q100 132 140 148 L158 334 Q100 348 42 334 Z" fill="#fbf8f2" />
      <path d="M100 150 L100 340" stroke="#e4dbcf" strokeWidth="2" />
      <path d="M60 148 Q100 132 140 148 L158 334 Q100 348 42 334 Z" fill="url(#cv-shade)" />
      <path d="M86 146 L100 184 L114 146 Z" fill="#7fb4b1" />
      <path d="M118 172 l14 -4 l-3 10 Z" fill="#7fb4b1" />
      {/* floral embroidery */}
      {[[74, 186, '#e7a3ad'], [80, 206, '#f0c08f'], [70, 226, '#a9c3a3'], [82, 246, '#e7a3ad'], [64, 300, '#f0c08f'], [132, 304, '#e7a3ad'], [140, 318, '#a9c3a3'], [56, 318, '#e7a3ad']].map(([x, y, c], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-4" rx="2.6" ry="4.2" fill={c} transform={`rotate(${a})`} />)}
          <circle r="2" fill="#c9a35a" />
        </g>
      ))}
      {/* right arm reaches to the bride's hand */}
      <path d="M142 158 Q168 200 176 252" stroke="#f7f2ea" strokeWidth="24" strokeLinecap="round" fill="none" />
      <circle cx="178" cy="262" r="11" fill={SKIN_GROOM} />
      {/* neck and head */}
      <rect x="89" y="118" width="22" height="26" rx="8" fill={SKIN_GROOM} />
      <ellipse cx="62" cy="96" rx="7" ry="11" fill={SKIN_GROOM} />
      <ellipse cx="138" cy="96" rx="7" ry="11" fill={SKIN_GROOM} />
      <ellipse cx="100" cy="92" rx="38" ry="44" fill={SKIN_GROOM} />
      <path d="M64 98 Q68 140 100 142 Q132 140 136 98 Q128 124 100 126 Q72 124 64 98Z" fill="#3a2a22" />
      <path d="M62 86 Q58 38 100 34 Q146 34 140 84 Q134 60 106 58 Q80 54 62 86Z" fill={HAIR} />
      <path d="M78 46 Q100 26 128 44 Q106 40 92 52Z" fill="#3d2a22" />
      <path d="M78 80 Q86 75 94 80" stroke={HAIR} strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M106 80 Q114 75 122 80" stroke={HAIR} strokeWidth="4" strokeLinecap="round" fill="none" />
      <ellipse cx="86" cy="92" rx="4.5" ry="5.5" fill={HAIR} />
      <ellipse cx="114" cy="92" rx="4.5" ry="5.5" fill={HAIR} />
      <circle cx="87.5" cy="90" r="1.5" fill="#fff" />
      <circle cx="115.5" cy="90" r="1.5" fill="#fff" />
      <path d="M98 96 Q100 104 103 104" stroke="#b97b5f" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M88 112 Q100 120 112 112" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Bride({ walking, outfit }) {
  const lotus = useMemo(() => {
    const out = [];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5 - (row === 0 ? 1 : 0); i++) out.push([42 + i * 30 + (row % 2 ? 15 : 0) + row * 3, 300 + row * 40]);
    }
    return out;
  }, []);
  return (
    <g>
      <ellipse cx="100" cy="432" rx="80" ry="9" fill="#000" opacity=".12" />
      {/* long hair behind */}
      <path d="M60 90 Q54 30 100 32 Q148 30 142 92 L152 196 Q124 182 122 140 L78 140 Q76 182 48 196 Z" fill={HAIR} />
      {/* lehenga skirt, sways while walking */}
      <g className={walking ? 'cv-skirt' : ''} style={{ transformOrigin: '100px 232px' }}>
        <path d="M54 228 Q100 214 146 228 L186 418 Q100 438 14 418 Z" fill="#fbf2e8" />
        <path d="M54 228 Q100 214 146 228 L186 418 Q100 438 14 418 Z" fill="url(#cv-shade)" />
        <path d="M18 400 Q100 420 182 400 L186 418 Q100 438 14 418 Z" fill={outfit} />
        <path d="M22 392 Q100 410 178 392" stroke="#c9a35a" strokeWidth="2" fill="none" />
        {lotus.map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M0 -12 Q6 -4 0 4 Q-6 -4 0 -12Z" fill={outfit} />
            <path d="M-2 2 Q-12 -6 -12 -12 Q-4 -8 -1 0Z" fill={outfit} opacity=".8" />
            <path d="M2 2 Q12 -6 12 -12 Q4 -8 1 0Z" fill={outfit} opacity=".8" />
            <path d="M-6 6 Q0 10 6 6" stroke="#c9a35a" strokeWidth="1.5" fill="none" />
          </g>
        ))}
      </g>
      {/* blouse */}
      <path d="M66 148 Q100 138 134 148 L130 232 Q100 240 70 232 Z" fill={outfit} />
      <path d="M84 146 Q100 166 116 146" stroke="#c9a35a" strokeWidth="3" fill="none" />
      {/* arms: left reaches to the groom */}
      <path d="M68 160 Q40 204 26 252" stroke={outfit} strokeWidth="20" strokeLinecap="round" fill="none" />
      <path d="M40 222 Q30 240 26 252" stroke={SKIN_BRIDE} strokeWidth="16" strokeLinecap="round" fill="none" />
      <circle cx="22" cy="262" r="10" fill={SKIN_BRIDE} />
      <path d="M132 160 Q152 210 150 262" stroke={outfit} strokeWidth="20" strokeLinecap="round" fill="none" />
      <circle cx="150" cy="270" r="10" fill={SKIN_BRIDE} />
      {/* dupatta */}
      <path d="M128 150 Q172 210 160 300 Q150 370 176 420 L150 422 Q122 340 132 280 Q140 214 116 160Z" fill={outfit} opacity=".55" />
      <path d="M66 150 Q34 220 46 300 L58 300 Q52 226 80 156Z" fill={outfit} opacity=".45" />
      {/* neck, face */}
      <rect x="90" y="116" width="20" height="28" rx="8" fill={SKIN_BRIDE} />
      <path d="M86 140 Q100 152 114 140" stroke="#c9a35a" strokeWidth="4" fill="none" />
      <ellipse cx="100" cy="90" rx="36" ry="42" fill={SKIN_BRIDE} />
      <path d="M64 84 Q62 40 100 40 Q140 40 136 84 Q130 58 100 56 Q74 56 64 84Z" fill={HAIR} />
      <path d="M100 42 L100 56" stroke="#d6466e" strokeWidth="2" />
      <circle cx="66" cy="106" r="4" fill="#c9a35a" />
      <path d="M66 110 L66 122" stroke="#c9a35a" strokeWidth="2" />
      <circle cx="66" cy="124" r="3" fill="#c9a35a" />
      <circle cx="134" cy="106" r="4" fill="#c9a35a" />
      <path d="M134 110 L134 122" stroke="#c9a35a" strokeWidth="2" />
      <circle cx="134" cy="124" r="3" fill="#c9a35a" />
      <ellipse cx="86" cy="90" rx="5.5" ry="6.5" fill={HAIR} />
      <ellipse cx="114" cy="90" rx="5.5" ry="6.5" fill={HAIR} />
      <circle cx="88" cy="88" r="1.8" fill="#fff" />
      <circle cx="116" cy="88" r="1.8" fill="#fff" />
      <path d="M78 79 Q86 74 94 78 M106 78 Q114 74 122 79" stroke={HAIR} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M80.5 87 l-3.5 -2 M119.5 87 l3.5 -2" stroke={HAIR} strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="76" cy="104" rx="7" ry="4" fill="#ec8f9f" opacity=".45" />
      <ellipse cx="124" cy="104" rx="7" ry="4" fill="#ec8f9f" opacity=".45" />
      <path d="M90 110 Q100 118 110 110" stroke="#c8456a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="100" cy="72" r="2.2" fill="#d6466e" />
    </g>
  );
}

function Arch({ x, w, h, color, inner, y = 560 }) {
  const r = w / 2;
  return (
    <g>
      <path d={`M${x} ${y} V${y - h + r} A${r} ${r} 0 0 1 ${x + w} ${y - h + r} V${y} Z`} fill={color} />
      <path d={`M${x + w * 0.16} ${y} V${y - h + r + 10} A${r * 0.68} ${r * 0.68} 0 0 1 ${x + w * 0.84} ${y - h + r + 10} V${y} Z`} fill={inner} />
    </g>
  );
}

function Pampas({ x, y, s = 1, flip = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s * flip} ${s})`}>
      {[-50, -30, -12, 8, 26, 44].map((a, i) => (
        <g key={i} transform={`rotate(${a})`}>
          <path d="M0 0 L0 -120" stroke="#b89c74" strokeWidth="2" />
          <ellipse cx="0" cy="-122" rx="11" ry="40" fill="#e2cfae" opacity=".9" />
        </g>
      ))}
      {[[-16, -30, '#efb7b4'], [14, -40, '#f6d2c4'], [0, -16, '#e79aa2']].map(([cx, cy, c], i) => (
        <g key={i} transform={`translate(${cx} ${cy})`}>
          <circle r="13" fill={c} />
          <circle r="7" fill="#fff" opacity=".35" />
        </g>
      ))}
    </g>
  );
}

function Lantern({ x, len, delay }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d={`M0 0 V${len}`} stroke="#b89c74" strokeWidth="1.5" />
      <g className="cv-lantern" style={{ animationDelay: `${delay}s`, transformOrigin: `0px 0px` }}>
        <circle cy={len + 26} r="34" fill="url(#cv-glow)" />
        <path d={`M-12 ${len + 6} H12 L16 ${len + 14} V${len + 40} L12 ${len + 46} H-12 L-16 ${len + 40} V${len + 14} Z`} fill="#c9a35a" />
        <rect x="-10" y={len + 16} width="20" height="22" rx="3" fill="#ffe2a6" />
        <path d={`M0 ${len + 16} V${len + 38} M-10 ${len + 27} H10`} stroke="#c9a35a" strokeWidth="1.5" />
      </g>
    </g>
  );
}

function Scene({ theme, stage, photoCouple, bgPhoto, reduce }) {
  const walking = stage === 'walk';
  const walked = stage === 'walk' || stage === 'done';
  const fairy = useMemo(() => {
    let s = 9;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 40 }, () => [r() * 1000, 30 + r() * 300, 1 + r() * 2.2, r() * 3]);
  }, []);
  const walkT = reduce ? { duration: 0 } : { duration: 2.6, ease: [0.3, 0.1, 0.3, 1] };
  return (
    <svg className="cv-scene" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="cv-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`color-mix(in srgb, #fff 55%, ${theme.background})`} />
          <stop offset="1" stopColor={theme.background} />
        </linearGradient>
        <linearGradient id="cv-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`color-mix(in srgb, ${theme.background} 80%, #c9b9a4)`} />
          <stop offset="1" stopColor={`color-mix(in srgb, ${theme.background} 60%, #b8a58c)`} />
        </linearGradient>
        <linearGradient id="cv-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".06" />
          <stop offset=".45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".1" />
        </linearGradient>
        <radialGradient id="cv-vignette" cx=".5" cy=".45" r=".75">
          <stop offset=".55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#2a1520" stopOpacity=".35" />
        </radialGradient>
        <radialGradient id="cv-glow">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {bgPhoto ? (
        <g className="cv-kenburns">
          <image href={bgPhoto} x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid slice" />
          <rect width="1000" height="700" fill="url(#cv-vignette)" />
        </g>
      ) : (
      <>
      <rect width="1000" height="700" fill="url(#cv-sky)" />
      {/* Ferris wheel, slowly turning */}
      <g transform="translate(500 210)" opacity=".55">
        <g className="cv-wheel">
          <circle r="170" fill="none" stroke="#fff" strokeWidth="6" />
          <circle r="150" fill="none" stroke="#fff" strokeWidth="2" />
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2;
            return (
              <g key={i}>
                <line x1="0" y1="0" x2={Math.cos(a) * 170} y2={Math.sin(a) * 170} stroke="#fff" strokeWidth="2" />
                <rect x={Math.cos(a) * 176 - 9} y={Math.sin(a) * 176 - 7} width="18" height="14" rx="4" fill="#fff" />
              </g>
            );
          })}
          <circle r="14" fill="#fff" />
        </g>
        <path d="M-60 260 L0 0 L60 260" stroke="#fff" strokeWidth="6" fill="none" />
      </g>
      <rect x="0" y="380" width="1000" height="40" fill={`color-mix(in srgb, ${theme.background} 85%, #fff)`} />
      {/* arches */}
      <Arch x={-40} w={250} h={420} color={theme.blush} inner={`color-mix(in srgb, ${theme.blush} 45%, #fff)`} />
      <Arch x={150} w={230} h={480} color={theme.sage} inner={`color-mix(in srgb, ${theme.sage} 40%, #fff)`} />
      <Arch x={620} w={230} h={480} color={theme.sage} inner={`color-mix(in srgb, ${theme.sage} 40%, #fff)`} />
      <Arch x={800} w={250} h={420} color={theme.blush} inner={`color-mix(in srgb, ${theme.blush} 45%, #fff)`} />
      <Arch x={360} w={280} h={360} color={`color-mix(in srgb, ${theme.background} 70%, #fff)`} inner={`color-mix(in srgb, ${theme.background} 30%, #fff)`} />
      {/* fairy lights */}
      {fairy.map(([fx, fy, fr, d], i) => <circle key={i} className="cv-twinkle" style={{ animationDelay: `${d}s` }} cx={fx} cy={fy} r={fr} fill="#fff6d8" />)}
      {/* dreamcatchers */}
      {[[268, 250], [732, 230]].map(([dx, dy], i) => (
        <g key={i} transform={`translate(${dx} ${dy})`} opacity=".9">
          <path d={`M0 ${-dy} V-34`} stroke="#b89c74" strokeWidth="1.5" />
          <circle r="34" fill="none" stroke="#d8c6a8" strokeWidth="4" />
          <circle r="22" fill="none" stroke="#e8dcc6" strokeWidth="1.5" strokeDasharray="4 4" />
          {[-20, -8, 4, 16].map((sx) => <path key={sx} d={`M${sx} 30 V${70 + Math.abs(sx)}`} stroke="#e8dcc6" strokeWidth="3" />)}
        </g>
      ))}
      <Lantern x={120} len={150} delay={0} />
      <Lantern x={880} len={110} delay={0.8} />
      <Lantern x={640} len={70} delay={1.4} />
      {/* floor */}
      <rect x="0" y="560" width="1000" height="140" fill="url(#cv-floor)" />
      {/* balloons */}
      <g transform="translate(870 430)">
        {[[0, 0, '#f3c5c0'], [40, -30, '#b9d3c4'], [-36, -40, '#f6dccb'], [20, -80, '#f0b6c0'], [-10, -120, '#cfe0d3']].map(([bx, by, c], i) => (
          <g key={i} className="cv-bob" style={{ animationDelay: `${i * 0.4}s` }}>
            <path d={`M${bx} ${by + 30} Q${bx - 6} ${by + 80} 0 130`} stroke="#b89c74" strokeWidth="1" fill="none" />
            <ellipse cx={bx} cy={by} rx="26" ry="30" fill={c} />
            <ellipse cx={bx - 8} cy={by - 10} rx="7" ry="10" fill="#fff" opacity=".45" />
          </g>
        ))}
      </g>
      <Pampas x={70} y={600} s={1.25} />
      <Pampas x={930} y={610} s={1.1} flip={-1} />
      </>
      )}
      {bgPhoto && fairy.map(([fx, fy, fr, d], i) => <circle key={`p${i}`} className="cv-twinkle" style={{ animationDelay: `${d}s` }} cx={fx} cy={fy * 0.7} r={fr} fill="#fff6d8" opacity=".9" />)}
      {/* the couple walk in from either side and meet in the middle */}
      {!photoCouple && (
        <g transform="translate(545 250)">
          <motion.g initial={{ x: -620 }} animate={{ x: walked ? 0 : -620 }} transition={walkT}>
            <g className={walking ? 'cv-bodybob' : ''}><g transform="translate(-200 0)"><Groom walking={walking} /></g></g>
          </motion.g>
          <motion.g initial={{ x: 620 }} animate={{ x: walked ? 0 : 620 }} transition={walkT}>
            <g className={walking ? 'cv-bodybob b' : ''}><g transform="translate(-44 2)"><Bride walking={walking} outfit={theme.outfit} /></g></g>
          </motion.g>
        </g>
      )}
    </svg>
  );
}

export default function WeddingCarnival({ invitation, onRsvp, preview, intro = true }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const reduce = useReducedMotion();
  const [stage, setStage] = useState(intro ? 'closed' : 'done'); // closed -> walk -> done

  useEffect(() => {
    if (stage !== 'walk') return undefined;
    const t = setTimeout(() => setStage('done'), reduce ? 0 : 2700);
    return () => clearTimeout(t);
  }, [stage, reduce]);

  const date = d.date ? new Date(`${d.date}T00:00:00`) : null;
  const vars = {
    '--i-ink': th.primary,
    '--i-accent': th.accent,
    '--i-bg': th.background,
    '--i-surface': `color-mix(in srgb, #fff 70%, ${th.background})`,
    '--i-line': `color-mix(in srgb, ${th.primary} 14%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 65%, ${th.background})`,
    '--i-font': "'Jost', system-ui, sans-serif",
    '--i-display': "'Cormorant Garamond', Georgia, serif",
    '--cv-blush': th.blush,
    '--cv-sage': th.sage,
    '--cv-outfit': th.outfit,
  };

  return (
    <div className="inv cv" style={vars}>
      <SinkHero>
        <section className="cv-stage">
          <Scene theme={th} stage={stage} photoCouple={Boolean(d.couplePhoto || (d.groomPhoto && d.bridePhoto))} bgPhoto={d.backgroundPhoto} reduce={reduce} />
          {d.groomPhoto && d.bridePhoto && (
            <div className="cv-pair">
              {[['groom', d.groomPhoto, -1, d.partner1], ['bride', d.bridePhoto, 1, d.partner2]].map(([who, src, side, name]) => (
                <motion.div
                  key={who}
                  className={`cv-person ${who}`}
                  initial={{ x: `${side * 110}cqw` }}
                  animate={{ x: stage === 'closed' ? `${side * 110}cqw` : '0cqw' }}
                  transition={{ duration: reduce ? 0 : 2.6, ease: [0.3, 0.1, 0.3, 1] }}
                >
                  <img className={stage === 'walk' ? 'cv-stepping' : ''} src={src} alt={name} />
                </motion.div>
              ))}
            </div>
          )}
          {d.couplePhoto && !(d.groomPhoto && d.bridePhoto) && (
            <motion.img
              className="cv-photo"
              src={d.couplePhoto}
              alt={`${d.partner1} and ${d.partner2}`}
              initial={{ y: 120, opacity: 0, scale: 0.9 }}
              animate={stage === 'closed' ? { y: 120, opacity: 0, scale: 0.9 } : { y: [120, 0, -6, 0], opacity: 1, scale: 1 }}
              transition={{ duration: reduce ? 0 : 2.2, ease: 'easeOut' }}
            />
          )}
          <AnimatePresence>
            {stage === 'done' && !reduce && (
              <div className="cv-hearts" aria-hidden="true">
                {Array.from({ length: 9 }, (_, i) => (
                  <motion.span key={i} initial={{ y: 0, opacity: 0, scale: 0.4 }} animate={{ y: -220 - i * 12, opacity: [0, 1, 0], scale: 1 }} transition={{ duration: 2.6, delay: i * 0.15 }} style={{ left: `${44 + ((i * 37) % 13)}%` }}>♥</motion.span>
                ))}
              </div>
            )}
          </AnimatePresence>
          <motion.aside
            className="cv-sign"
            initial={{ x: -40, opacity: 0, rotate: -3 }}
            animate={stage === 'done' ? { x: 0, opacity: 1, rotate: -2 } : { x: -40, opacity: 0, rotate: -3 }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            <p className="cv-sign-title">{d.headline || 'Wedding Carnival'}</p>
            <p className="cv-sign-names">{d.partner1} &amp; {d.partner2}</p>
            {date && <p className="cv-sign-date">{date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}{d.time && ` · ${formatTime(d.time)} onwards`}</p>}
            {d.venueName && <p className="cv-sign-venue">{d.venueName}{d.venueAddress && <><br />{d.venueAddress}</>}</p>}
            {d.themeNote && <p className="cv-sign-theme">{d.themeNote}</p>}
          </motion.aside>

          <AnimatePresence>
            {stage === 'closed' && (
              <motion.div className="cv-curtains" key="curtains" exit={{ opacity: 0 }} transition={{ delay: 0.9, duration: 0.3 }}>
                <motion.div className="cv-curtain left" exit={{ x: '-102%' }} transition={{ duration: 1, ease: [0.6, 0, 0.3, 1] }} />
                <motion.div className="cv-curtain right" exit={{ x: '102%' }} transition={{ duration: 1, ease: [0.6, 0, 0.3, 1] }} />
                <motion.button type="button" className="cv-open" onClick={() => setStage('walk')} exit={{ opacity: 0, scale: 0.9 }}>
                  <small>{invitation.guest ? `Dear ${invitation.guest.name}, you’re invited to` : 'You’re invited to'}</small>
                  <b>{d.partner1} &amp; {d.partner2}</b>
                  <span>Tap to open</span>
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </SinkHero>

      <SinkAfter>
        <div className="cv-body">
          {d.message && <p className="cv-msg">{d.message}</p>}
          <div className="cv-grid">
            <section className="cv-panel"><h2>The celebration</h2><Schedule items={d.schedule} /></section>
            <section className="cv-panel"><h2>Counting down</h2><Countdown details={d} /><GuestInfo details={d} /></section>
            <section className="cv-panel"><h2>Where and when</h2><Venue details={d} title={event.title} /></section>
          </div>
          <div className="cv-rsvp">
            <RsvpForm invitation={invitation} onSubmit={onRsvp} preview={preview} burstColors={[th.outfit, th.blush, th.sage, th.accent]} />
          </div>
          <p className="cv-foot">{formatDate(d.date)} · With love, {d.partner1} &amp; {d.partner2}</p>
        </div>
      </SinkAfter>
    </div>
  );
}
