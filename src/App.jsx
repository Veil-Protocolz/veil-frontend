import { useState, useCallback } from 'react'
import DepositPanel from './components/DepositPanel'
import WithdrawPanel from './components/WithdrawPanel'
import PoolStatus from './components/PoolStatus'
import SplashScreen from './components/SplashScreen'
import ConnectWallet from './components/ConnectWallet'
import { NetworkProvider, useNetwork } from './NetworkContext'
import { WalletProvider } from './WalletContext'
import { useMediaQuery } from './hooks/useMediaQuery'
import './App.css'

function AppInner() {
  const { network, networkKey, setNetworkKey } = useNetwork()
  const [splash, setSplash] = useState(true)
  const [tab, setTab] = useState('deposit')
  const [refreshTick, setRefreshTick] = useState(0)
  const narrow = useMediaQuery('(max-width: 860px)')  // stack the two columns
  const mobile = useMediaQuery('(max-width: 560px)')  // tighten header + padding

  const refresh = useCallback(() => setRefreshTick(t => t + 1), [])

  if (splash) return <SplashScreen onEnter={() => setSplash(false)} />

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <div style={{ ...styles.headerInner, ...(mobile ? styles.headerInnerMobile : {}) }}>
          <div style={styles.logo}>
            <span style={styles.logoIcon}>⬡</span>
            <span style={styles.logoText}>Veil</span>
            <NetworkToggle networkKey={networkKey} setNetworkKey={setNetworkKey} />
          </div>
          <div style={styles.headerRight}>
            <span style={{ ...styles.tagline, ...(narrow ? { display: 'none' } : {}) }}>Private payments on Stellar · zero-knowledge · testnet</span>
            {network.poolContract ? (
              <a
                href={`${network.explorerBase}/contract/${network.poolContract}`}
                target="_blank"
                rel="noreferrer"
                style={styles.contractLink}
              >
                {network.poolContract.slice(0, 8)}…{network.poolContract.slice(-6)}
              </a>
            ) : (
              <span style={styles.comingSoon}>Mainnet coming soon</span>
            )}
            <ConnectWallet />
          </div>
        </div>
      </header>

      <div style={{ ...styles.layout, ...(narrow ? { flexDirection: 'column', gap: 16, padding: mobile ? '16px 12px' : '20px 16px' } : {}) }}>
        <main style={styles.main}>
          <TabBar tab={tab} setTab={setTab} />
          <div style={{ ...styles.panel, ...(mobile ? { padding: 18, borderRadius: 10 } : {}) }}>
            {network.poolContract === null ? (
              <MainnetPlaceholder />
            ) : (
              <>
                {tab === 'deposit'  && <DepositPanel onDeposited={refresh} />}
                {tab === 'withdraw' && <WithdrawPanel onWithdrawn={refresh} />}
                {tab === 'how'      && <HowItWorks />}
              </>
            )}
          </div>
        </main>
        <aside style={{ ...styles.aside, ...(narrow ? { width: '100%', position: 'static', top: 'auto' } : {}) }}>
          <PoolStatus refreshTick={refreshTick} />
        </aside>
      </div>
    </div>
  )
}

function NetworkToggle({ networkKey, setNetworkKey }) {
  return (
    <div style={styles.netToggle}>
      {['testnet', 'mainnet'].map(k => (
        <button
          key={k}
          onClick={() => setNetworkKey(k)}
          style={{ ...styles.netBtn, ...(networkKey === k ? styles.netBtnActive : {}) }}
        >
          {k}
        </button>
      ))}
    </div>
  )
}

function TabBar({ tab, setTab }) {
  const tabs = [
    { id: 'deposit',  label: 'Draw a note' },
    { id: 'withdraw', label: 'Declassify' },
    { id: 'how',      label: 'The dossier' },
  ]
  return (
    <div style={styles.tabBar}>
      {tabs.map(t => (
        <button
          key={t.id}
          onClick={() => setTab(t.id)}
          style={{ ...styles.tab, ...(tab === t.id ? styles.tabActive : {}) }}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

function MainnetPlaceholder() {
  return (
    <div style={styles.mainnetMsg}>
      <div style={{ fontSize: 36, marginBottom: 12 }}>🔜</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>Mainnet coming soon</div>
      <div style={{ fontSize: 14, color: 'var(--muted)' }}>Switch to Testnet to try Veil today.</div>
    </div>
  )
}

function HowItWorks() {
  const steps = [
    { icon: '🔑', title: '1 · Deposit — you lock 1 XLM', body: 'Your browser makes a secret note (two random numbers). It sends only a fingerprint of that note — Poseidon(note, amount) — to the pool contract, together with 1 XLM. The note itself never leaves your device. Save it: it is the only way to withdraw later.' },
    { icon: '🌳', title: '2 · The pool records your deposit', body: 'The contract adds your fingerprint as a leaf in an on-chain Merkle tree and updates the tree’s root itself. Your deposit looks identical to every other — just one more leaf among many.' },
    { icon: '🔒', title: '3 · Withdraw — prove it without revealing it', body: 'Later, your browser builds a zero-knowledge proof that your note is one of the leaves in the tree, without saying which one. The contract checks the proof on Stellar, confirms the note was never spent before, and sends 1 XLM to any address you choose.' },
  ]
  return (
    <div>
      <h2 style={styles.sectionTitle}>How Veil works</h2>
      <p style={{ color: 'var(--muted)', marginBottom: 28, lineHeight: 1.7 }}>
        Veil lets you move a fixed amount of XLM on Stellar without the public ledger
        showing who paid whom. You put 1 XLM in; later you (or anyone you hand the secret
        note to) take 1 XLM out to a fresh address. On-chain, the deposit and the
        withdrawal cannot be linked to each other.
      </p>
      <div style={styles.steps}>
        {steps.map((s, i) => (
          <div key={i} style={styles.step}>
            <div style={styles.stepIcon}>{s.icon}</div>
            <div>
              <div style={styles.stepTitle}>{s.title}</div>
              <div style={styles.stepBody}>{s.body}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={styles.circuitBox}>
        <div style={styles.circuitTitle}>Filed under · ZK stack</div>
        <div style={styles.circuitGrid}>
          {[
            ['Circuit',          'Circom · ShieldedTransfer(20)'],
            ['Curve',            'BLS12-381'],
            ['Proof system',     'Groth16'],
            ['Hash',             'Poseidon (BLS12-381 native)'],
            ['On-chain verifier','Soroban · BLS12-381 host functions'],
            ['Merkle tree',      '20 levels, built & verified on-chain'],
          ].map(([k, v]) => (
            <div key={k} style={styles.circuitRow}>
              <span style={styles.circuitKey}>{k}</span>
              <span style={styles.circuitVal}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ ...styles.circuitBox, marginTop: 16, borderColor: 'rgba(234,179,8,0.35)' }}>
        <div style={{ ...styles.circuitTitle, color: 'var(--cyan)' }}>Honest limits — please read</div>
        <ul style={styles.limits}>
          <li><b>Testnet only.</b> This runs on Stellar testnet. Do not send real funds.</li>
          <li><b>Single-contributor trusted setup.</b> The Groth16 setup was run once, on one machine, for this demo. Whoever ran it could in principle forge proofs. A real deployment needs a multi-party ceremony and a fresh key.</li>
          <li><b>Your privacy is only as big as the pool.</b> You are hidden among the other deposits. With few deposits there is little to hide among.</li>
          <li><b>Fixed amount only.</b> Every deposit and withdrawal is exactly 1 XLM. That keeps amounts from leaking — but timing, gas payer, and your own wallet habits still can.</li>
          <li><b>Not audited.</b> This is a learning / portfolio project, not reviewed for production use.</li>
        </ul>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <NetworkProvider>
      <WalletProvider>
        <AppInner />
      </WalletProvider>
    </NetworkProvider>
  )
}

const styles = {
  app: { minHeight: '100vh', display: 'flex', flexDirection: 'column' },
  header: { borderBottom: '1px solid var(--border)', background: 'var(--surface)', position: 'sticky', top: 0, zIndex: 10 },
  headerInner: { maxWidth: 1200, margin: '0 auto', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  headerInnerMobile: { padding: '10px 14px', flexWrap: 'wrap', rowGap: 10 },
  logo: { display: 'flex', alignItems: 'center', gap: 10 },
  logoIcon: { fontSize: 22, color: 'var(--accent)' },
  logoText: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 600, letterSpacing: '0.3px', color: 'var(--text)' },
  netToggle: { display: 'flex', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', marginLeft: 4 },
  netBtn: { padding: '3px 10px', fontSize: 11, fontWeight: 600, background: 'transparent', border: 'none', color: 'var(--muted)', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.04em' },
  netBtnActive: { background: 'var(--seal-wash)', color: 'var(--accent)' },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  tagline: { fontSize: 13, color: 'var(--muted)' },
  contractLink: { fontSize: 12, fontFamily: 'var(--mono)', color: 'var(--cyan)', textDecoration: 'none', padding: '3px 8px', background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)', borderRadius: 6 },
  comingSoon: { fontSize: 12, color: 'var(--muted)', fontStyle: 'italic' },
  layout: { flex: 1, maxWidth: 1200, margin: '0 auto', width: '100%', padding: '24px 16px', display: 'flex', gap: 24, alignItems: 'flex-start' },
  main: { flex: 1, minWidth: 0 },
  aside: { width: 320, flexShrink: 0, position: 'sticky', top: 72 },
  panel: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 28 },
  tabBar: { display: 'flex', gap: 4, marginBottom: 16, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 4 },
  tab: { flex: 1, padding: '8px 12px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, fontWeight: 500 },
  tabActive: { background: 'var(--surface2)', color: 'var(--text)', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' },
  mainnetMsg: { textAlign: 'center', padding: '60px 0' },
  sectionTitle: { fontFamily: 'var(--serif)', fontSize: 24, fontWeight: 600, marginBottom: 12, color: 'var(--text)' },
  steps: { display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 28 },
  step: { display: 'flex', gap: 14, padding: 16, background: 'var(--surface2)', borderRadius: 10, border: '1px solid var(--border)' },
  stepIcon: { fontSize: 22, flexShrink: 0, marginTop: 1 },
  stepTitle: { fontWeight: 600, color: 'var(--text)', marginBottom: 4 },
  stepBody: { fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 },
  circuitBox: { background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 10, padding: 20 },
  circuitTitle: { fontSize: 13, fontWeight: 600, color: 'var(--accent)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' },
  circuitGrid: { display: 'flex', flexDirection: 'column', gap: 8 },
  circuitRow: { display: 'flex', gap: 12, alignItems: 'baseline' },
  circuitKey: { fontSize: 12, color: 'var(--muted)', width: 130, flexShrink: 0 },
  circuitVal: { fontSize: 13, fontFamily: 'var(--mono)', color: 'var(--text)' },
  limits: { margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 },
}
