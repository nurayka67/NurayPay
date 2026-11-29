import { useState } from 'react'
import { useConnection } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js'
import {
  getAssociatedTokenAddressSync,
  TOKEN_2022_PROGRAM_ID
} from '@solana/spl-token'

import Dashboard from './Dashboard'
import Payment from './Payment'
import CpiPayment from './CpiPayment'
import StablecoinPayment from './StablecoinPayment'
import Swap from './Swap'
import './App.css'

const sections = [
  { id: 'home', icon: '⌂', title: 'Overview' },
  { id: 'dashboard', icon: '▥', title: 'Dashboard' },
  { id: 'payment', icon: '↗', title: 'Token Payment' },
  { id: 'swap', icon: '⇄', title: 'DeFi Swap' },
  { id: 'stablecoin', icon: '$', title: 'Global Payment' },
  { id: 'cpi', icon: '◇', title: 'CPI Payment' },
  { id: 'security', icon: '✓', title: 'Security' },
  { id: 'about', icon: 'ⓘ', title: 'About' }
]

const features = [
  {
    id: 'dashboard',
    icon: '▥',
    title: 'Blockchain Dashboard',
    text: 'Monitor your assets and transaction history.'
  },
  {
    id: 'payment',
    icon: '↗',
    title: 'Token Payments',
    text: 'Send NURAY tokens directly to another wallet.'
  },
  {
    id: 'swap',
    icon: '⇄',
    title: 'DeFi Exchange',
    text: 'Exchange NURAY for nUSD using Raydium CLMM.'
  },
  {
    id: 'stablecoin',
    icon: '$',
    title: 'Cross-border Payments',
    text: 'Transfer educational digital dollars.'
  },
  {
    id: 'cpi',
    icon: '◇',
    title: 'Smart Contract Payments',
    text: 'Execute payments through our Anchor program.'
  },
  {
    id: 'security',
    icon: '✓',
    title: 'Security Lab',
    text: 'Review documented smart contract security tests.'
  }
]

const MINT = new PublicKey(
  'GmfZ8323KMsgsVPkLGvtsTbnqQpLpHz5ZfK6fBreVb2y'
)

function WalletLookup() {
  const { connection } = useConnection()
  const [address, setAddress] = useState('')
  const [result, setResult] = useState('')
  const [busy, setBusy] = useState(false)

  async function lookup() {
    setBusy(true)
    try {
      const owner = new PublicKey(address.trim())
      const sol = await connection.getBalance(owner)
      const ata = getAssociatedTokenAddressSync(
        MINT, owner, false, TOKEN_2022_PROGRAM_ID
      )
      const account = await connection.getAccountInfo(ata)
      const token = account
        ? (await connection.getTokenAccountBalance(ata))
            .value.uiAmountString
        : '0'

      setResult(
        `${(sol / LAMPORTS_PER_SOL).toFixed(6)} SOL | ${token} NURAY`
      )
    } catch (error) {
      setResult(String(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <h2>Public Wallet Lookup</h2>
      <p>Inspect any public Solana wallet on Devnet.</p>
      <input
        placeholder="Enter public wallet address"
        value={address}
        onChange={e => setAddress(e.target.value)}
      />
      <button disabled={busy} onClick={lookup}>
        {busy ? 'Loading...' : 'Load wallet'}
      </button>
      {result && <p>{result}</p>}
    </section>
  )
}

function Security() {
  const tests = [
    ['Valid payment', 'PASS'],
    ['Zero amount validation', 'PASS'],
    ['Same account validation', 'PASS'],
    ['Insufficient balance validation', 'PASS'],
    ['Token account ownership', 'PASS']
  ]

  return (
    <section className="panel">
      <div className="cpi-badge">SECURITY LAB · WEEK 12</div>
      <h2>Security & Validation</h2>
      <p>Recorded results from development testing.</p>

      <div className="cap-stats">
        <article>
          <small>Devnet simulation</small>
          <h2>5 / 5</h2>
          <span>Tests passed</span>
        </article>
        <article>
          <small>Localnet testing</small>
          <h2>3 / 3</h2>
          <span>Tests passed</span>
        </article>
      </div>

      {tests.map(([name, result]) => (
        <div className="cap-test" key={name}>
          <span>{name}</span>
          <strong>{result}</strong>
        </div>
      ))}

      <h3>Security controls</h3>
      <p>Wallet signatures, token account ownership,
         amount validation and balance checks.</p>

      <p className="test-notice">
        Historical laboratory results, not a live security
        audit or a guarantee of production security.
      </p>

      <a
        href="https://github.com/nurayka67/NurayPay/tree/week-12"
        target="_blank"
        rel="noreferrer"
      >
        View security testing source code
      </a>
    </section>
  )
}

function About() {
  return (
    <section className="panel">
      <div className="cpi-badge">CAPSTONE PROJECT</div>
      <h2>About NurayPay</h2>

      <p>
        NurayPay is a non-custodial educational Web3
        payment platform built on Solana Devnet.
      </p>

      <h3>Problem</h3>
      <p>
        Blockchain payment tools are often fragmented
        across different applications and interfaces.
      </p>

      <h3>Solution</h3>
      <p>
        A unified interface for wallet analytics,
        token transfers, decentralized exchange and
        smart contract payments.
      </p>

      <h3>Target users</h3>
      <p>
        Students, Web3 beginners and developers
        learning decentralized financial applications.
      </p>

      <h3>Technology stack</h3>

      <div className="cap-tech">
        {[
          'Solana', 'React', 'TypeScript', 'Rust',
          'Anchor', 'Phantom', 'Raydium CLMM',
          'SPL Token', 'Token-2022', 'Solana RPC'
        ].map(tech => <span key={tech}>{tech}</span>)}
      </div>

      <h3>System architecture</h3>

      <div className="cpi-flow">
        <span>React / TypeScript Frontend</span>
        <span>↓</span>
        <span>Phantom Wallet & Solana RPC</span>
        <span>↓</span>
        <span>Anchor CPI / SPL Token / Raydium CLMM</span>
        <span>↓</span>
        <span>Solana Devnet</span>
      </div>

      <h3>Blockchain resources</h3>

      {[
        ['NURAY Token', 'GmfZ8323KMsgsVPkLGvtsTbnqQpLpHz5ZfK6fBreVb2y'],
        ['nUSD Token', 'G9VnURzLLqPutUubT6w2AfDqaUhtkbkx8DBJppnpX6hM'],
        ['Anchor CPI Program', 'C7RKaFNdy4uzXjiPtbz73PNzaYMpQhDU5TsG2jyWkxU'],
        ['Raydium CLMM Pool', 'hV7YZ4eCsRDzmV9ckvpx4jQ71Sb6L8HBrAvDTBaRjQA']
      ].map(([name, address]) => (
        <div className="cap-resource" key={name}>
          <strong>{name}</strong>
          <a
            href={`https://explorer.solana.com/address/${address}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
          >
            {address}
          </a>
        </div>
      ))}

      <h3>Developer</h3>
      <p>Koshan Nuray · IT Startup · Week 14</p>
      <a
        href="https://github.com/nurayka67/NurayPay"
        target="_blank"
        rel="noreferrer"
      >
        GitHub Repository
      </a>
    </section>
  )
}

export default function App() {
  const [active, setActive] = useState('home')

  function navigate(id: string) {
    setActive(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main className="capstone">
      <aside className="cap-sidebar">
        <div className="logo">NURAY<span>PAY</span></div>
        <p className="cap-subtitle">WEB3 FINANCE</p>

        <nav aria-label="Main navigation">
          {sections.map(section => (
            <button
              key={section.id}
              className={
                active === section.id ? 'nav-active' : ''
              }
              aria-current={
                active === section.id ? 'page' : undefined
              }
              onClick={() => navigate(section.id)}
            >
              <span>{section.icon}</span>
              {section.title}
            </button>
          ))}
        </nav>

        <div className="cap-sidebar-bottom">
          <span className="cap-dot"></span>
          Solana Devnet
          <p>Educational environment</p>
        </div>
      </aside>

      <div className="cap-content">
        <header className="cap-topbar">
          <div>
            <small>NURAYPAY PLATFORM</small>
            <h2>
              {sections.find(s => s.id === active)?.title}
            </h2>
          </div>
          <WalletMultiButton />
        </header>

        <section className="cap-notice">
          Devnet only · Test tokens · No real monetary value
        </section>

        <div hidden={active !== 'home'}>
          <section className="cap-hero">
            <div className="cpi-badge">
              FINAL PRODUCT · WEEK 14
            </div>
            <h1>Your assets.<br />Your control.</h1>
            <p>
              A unified Solana platform for payments,
              decentralized exchange and blockchain analytics.
            </p>
            <button onClick={() => navigate('dashboard')}>
              Open Dashboard →
            </button>
          </section>

          <div className="cap-grid">
            {features.map(feature => (
              <button
                className="cap-feature"
                key={feature.id}
                onClick={() => navigate(feature.id)}
              >
                <span className="cap-feature-icon">
                  {feature.icon}
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
                <span className="cap-feature-link">
                  Open module →
                </span>
              </button>
            ))}
          </div>

          <WalletLookup />
        </div>

        <div hidden={active !== 'dashboard'}>
          <Dashboard />
        </div>

        <div hidden={active !== 'payment'}>
          <Payment />
        </div>

        <div hidden={active !== 'swap'}>
          <Swap />
        </div>

        <div hidden={active !== 'stablecoin'}>
          <StablecoinPayment />
        </div>

        <div hidden={active !== 'cpi'}>
          <CpiPayment />
        </div>

        <div hidden={active !== 'security'}>
          <Security />
        </div>

        <div hidden={active !== 'about'}>
          <About />
        </div>

        <footer>
          NurayPay • IT Startup • Capstone W14 • Koshan Nuray
        </footer>
      </div>
    </main>
  )
}
