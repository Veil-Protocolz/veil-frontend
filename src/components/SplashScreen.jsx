import { useEffect, useState, lazy, Suspense } from 'react'
import { POOL_CONTRACT, EXPLORER_BASE } from '../config'

// 3D seal is code-split: three.js only loads for the splash, never in the main bundle.
const SealCanvas = lazy(() => import('./SealCanvas'))

/**
 * Decide whether to run the heavy WebGL seal. We skip it (and never even
 * download three.js) on phones and constrained devices, where the dossier card
 * covers most of the seal anyway — a pure-CSS glow stands in. Returns true when
 * the 3D is NOT worth it.
 */
function preferLightSeal() {
  if (typeof window === 'undefined') return true
  const mm = window.matchMedia
  if (mm && mm('(prefers-reduced-motion: reduce)').matches) return true
  if (mm && mm('(max-width: 640px)').matches) return true
  const nav = typeof navigator !== 'undefined' ? navigator : null
  if (nav?.connection?.saveData) return true
  if (typeof nav?.deviceMemory === 'number' && nav.deviceMemory <= 2) return true
  if (typeof nav?.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) return true
  return false
}

// Lightweight stand-in for the 3D seal: a single CSS radial glow, no JS/GPU loop.
function SealFallback() {
  return <div style={s.sealGlow} />
}

/**
 * Entry screen — the "Case File" cover of the dossier.
 * Classified-document styling: aged vellum on ink, a single wax-gold seal,
 * redaction bars. Copy is honest: no compliance claims, testnet only.
 */
export default function SplashScreen({ onEnter }) {
  const [visible, setVisible] = useState(false)
  const [leaving, setLeaving] = useState(false)
  // Decide once on mount; the splash is short-lived so we don't track resizes.
  const [render3D] = useState(() => {
    try { return !preferLightSeal() } catch { return false }
  })

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60)
    return () => clearTimeout(t)
  }, [])

  function enter() {
    setLeaving(true)
    setTimeout(onEnter, 550)
  }

  return (
    <div
      style={{
        ...s.root,
        opacity: leaving ? 0 : visible ? 1 : 0,
        transform: leaving ? 'scale(1.02)' : 'scale(1)',
        transition: 'opacity 0.55s ease, transform 0.55s ease',
      }}
    >
      {render3D ? (
        <Suspense fallback={<div style={s.sealLayer} aria-hidden="true"><SealFallback /></div>}>
          <div style={s.sealLayer} aria-hidden="true">
            <SealCanvas />
          </div>
        </Suspense>
      ) : (
        <div style={s.sealLayer} aria-hidden="true">
          <SealFallback />
        </div>
      )}

      <div style={s.frame}>
        {/* file header */}
        <div style={s.fileHead}>
          <span className="eyebrow">Case File · VEIL-26 · Stellar Testnet</span>
          <span style={s.stamp}>Classified</span>
        </div>
        <div style={s.rule} />

        {/* wordmark */}
        <div style={s.logoRow}>
          <Seal />
          <span style={s.logoText}>Veil</span>
        </div>

        {/* headline */}
        <h1 style={s.headline}>
          Private payments,<br />
          <em style={s.headlineSeal}>sealed by proof.</em>
        </h1>

        <p style={s.lede}>
          A zero-knowledge shielded pool on Stellar testnet. Deposits go on the
          record; the matching withdrawal is <span className="redact">redacted</span>.
          The link between the two is sealed by a cryptographic proof — not by a
          middleman, and not by trusting us.
        </p>

        {/* chain of custody */}
        <div style={s.custody}>
          <Step n="01" label="Deposit" sub="on the record" />
          <Dash />
          <Step n="02" label="Proof" sub="sealed" seal />
          <Dash />
          <Step n="03" label="Withdraw" sub="redacted" />
        </div>

        {/* file tags */}
        <div style={s.tags}>
          {[
            ['BLS12-381', 'curve'],
            ['Groth16', 'proof'],
            ['Poseidon', 'hash'],
            ['Soroban', 'on-chain'],
          ].map(([k, v]) => (
            <div key={k} style={s.tag}>
              <span style={s.tagKey}>{k}</span>
              <span style={s.tagVal}>{v}</span>
            </div>
          ))}
        </div>

        <button
          style={s.cta}
          onClick={enter}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--seal)'; e.currentTarget.style.color = 'var(--void)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--seal-hi)' }}
        >
          Open the file <span style={{ fontSize: 17 }}>→</span>
        </button>

        <div style={s.footRow}>
          <span style={s.foot}>
            <span style={s.dot} /> Stellar Testnet — not for real funds
          </span>
          {POOL_CONTRACT && (
            <a
              href={`${EXPLORER_BASE}/contract/${POOL_CONTRACT}`}
              target="_blank"
              rel="noreferrer"
              style={s.foot}
            >
              Contract on record ↗
            </a>
          )}
        </div>
      </div>

      <div style={s.credit}>
        A portfolio rebuild of a ZK-hackathon project · read the honest limits inside
      </div>
    </div>
  )
}

function Seal() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden>
      <circle cx="20" cy="20" r="13" fill="var(--seal-wash)" />
      <circle cx="20" cy="20" r="13" fill="none" stroke="var(--seal)" strokeWidth="1.6" />
      <circle cx="20" cy="20" r="9" fill="none" stroke="var(--seal)" strokeWidth="0.7" opacity="0.55" />
      <path d="M13 14 L20 27 L27 14" stroke="var(--vellum)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  )
}

function Step({ n, label, sub, seal }) {
  return (
    <div style={{ ...s.step, ...(seal ? s.stepSeal : {}) }}>
      <span style={{ ...s.stepNum, ...(seal ? { color: 'var(--seal)' } : {}) }}>{n}</span>
      <span style={s.stepLabel}>{label}</span>
      <span style={s.stepSub}>{sub}</span>
    </div>
  )
}

function Dash() {
  return <span style={s.dash}>— — —</span>
}

const s = {
  root: {
    position: 'fixed', inset: 0, zIndex: 100,
    background: 'var(--app-backdrop)',
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'auto', padding: '32px 20px',
  },
  sealLayer: {
    position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none',
  },
  sealGlow: {
    position: 'absolute', inset: 0,
    background:
      'radial-gradient(circle at 50% 46%, rgba(228,190,107,0.20) 0%, rgba(201,154,59,0.10) 26%, rgba(201,154,59,0) 58%)',
  },
  frame: {
    position: 'relative', zIndex: 1,
    width: '100%', maxWidth: 640,
    background: 'linear-gradient(180deg, rgba(20,20,23,0.74) 0%, rgba(12,12,14,0.88) 100%)',
    backdropFilter: 'blur(3px)',
    WebkitBackdropFilter: 'blur(3px)',
    border: '1px solid var(--seal-line)',
    borderRadius: 4,
    padding: '28px clamp(20px, 5vw, 44px) 32px',
    boxShadow: '0 40px 120px rgba(0,0,0,0.6)',
    animation: 'veil-rise 0.7s ease both',
  },
  fileHead: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
  },
  stamp: {
    fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 500,
    letterSpacing: '0.18em', textTransform: 'uppercase',
    color: 'var(--seal)',
    border: '1.5px solid var(--seal-line)', borderRadius: 3,
    padding: '3px 9px',
    transform: 'rotate(-3deg)',
    animation: 'veil-stamp 0.8s ease 0.2s both',
  },
  rule: { height: 1, background: 'var(--line)', margin: '16px 0 22px' },
  logoRow: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 },
  logoText: { fontFamily: 'var(--serif)', fontSize: 34, fontWeight: 600, letterSpacing: '0.5px', color: 'var(--vellum)' },
  headline: {
    fontFamily: 'var(--serif)', fontWeight: 500,
    fontSize: 'clamp(30px, 5.5vw, 46px)', lineHeight: 1.12,
    color: 'var(--vellum)', letterSpacing: '-0.5px', marginBottom: 18,
  },
  headlineSeal: { fontStyle: 'italic', color: 'var(--seal)' },
  lede: {
    fontSize: 15.5, color: 'var(--paper)', lineHeight: 1.75,
    marginBottom: 30, maxWidth: 540,
  },
  custody: {
    display: 'flex', alignItems: 'stretch', gap: 8,
    marginBottom: 28, flexWrap: 'wrap',
  },
  step: {
    flex: '1 1 110px',
    display: 'flex', flexDirection: 'column', gap: 3,
    padding: '12px 14px', borderRadius: 3,
    background: 'var(--ink-2)', border: '1px solid var(--line)',
  },
  stepSeal: { borderColor: 'var(--seal-line)', background: 'var(--seal-wash)' },
  stepNum: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--mist-dim)', letterSpacing: '0.1em' },
  stepLabel: { fontFamily: 'var(--serif)', fontSize: 17, color: 'var(--vellum)' },
  stepSub: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--mist)', textTransform: 'uppercase', letterSpacing: '0.08em' },
  dash: { alignSelf: 'center', color: 'var(--line)', fontFamily: 'var(--mono)', fontSize: 12 },
  tags: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 30 },
  tag: {
    display: 'flex', flexDirection: 'column', gap: 1,
    padding: '6px 12px', borderRadius: 3,
    background: 'var(--ink-2)', border: '1px solid var(--line)',
  },
  tagKey: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 500, color: 'var(--seal-hi)' },
  tagVal: { fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--mist-dim)', textTransform: 'uppercase', letterSpacing: '0.08em' },
  cta: {
    display: 'inline-flex', alignItems: 'center', gap: 9,
    padding: '12px 26px', borderRadius: 3,
    background: 'transparent', border: '1.5px solid var(--seal)',
    color: 'var(--seal-hi)', fontFamily: 'var(--mono)', fontSize: 14,
    fontWeight: 500, letterSpacing: '0.04em', cursor: 'pointer',
    transition: 'background 0.2s ease, color 0.2s ease', marginBottom: 24,
  },
  footRow: { display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  foot: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--mist)', fontFamily: 'var(--mono)' },
  dot: { display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--ok)', animation: 'veil-pulse 2.4s ease infinite' },
  credit: { position: 'relative', zIndex: 1, marginTop: 20, fontSize: 12, color: 'var(--mist-dim)', fontFamily: 'var(--mono)', textAlign: 'center', maxWidth: 560 },
}
