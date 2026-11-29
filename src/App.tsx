import StablecoinPayment from './StablecoinPayment'
import CpiPayment from './CpiPayment'
import Dashboard from './Dashboard'
import Swap from './Swap'
import Payment from './Payment'
import { useState } from 'react'
import {
  Connection,
  PublicKey,
  LAMPORTS_PER_SOL,
  clusterApiUrl
} from '@solana/web3.js'
import {
  getAssociatedTokenAddressSync,
  TOKEN_2022_PROGRAM_ID
} from '@solana/spl-token'
import './App.css'


const connection = new Connection(clusterApiUrl('devnet'), 'confirmed')

const MINT = new PublicKey(
  'GmfZ8323KMsgsVPkLGvtsTbnqQpLpHz5ZfK6fBreVb2y'
)

function App() {
  const [wallet, setWallet] = useState('')
  const [sol, setSol] = useState(0)
  const [tokens, setTokens] = useState(0)
  const [status, setStatus] = useState('Ready')
  const [loading, setLoading] = useState(false)

  async function loadBalance() {
    setLoading(true)
    try {
      const owner = new PublicKey(wallet.trim())
      const balance = await connection.getBalance(owner)
      setSol(balance / LAMPORTS_PER_SOL)

      const ata = getAssociatedTokenAddressSync(
        MINT, owner, false, TOKEN_2022_PROGRAM_ID
      )

      const account = await connection.getAccountInfo(ata)
      if (account) {
        const tokenBalance =
          await connection.getTokenAccountBalance(ata)
        setTokens(tokenBalance.value.uiAmount ?? 0)
      } else {
        setTokens(0)
      }
      setStatus('Wallet loaded successfully')
    } catch (error) {
      setStatus(String(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="dashboard">
      <header>
        <div className="logo">NURAY<span>PAY</span></div>
        <div className="network">● Solana Devnet</div>
      </header>

      <section className="hero">
        <p>WEB3 FINANCIAL PLATFORM</p>
        <h1>Your digital assets.<br />Your control.</h1>
        <p>Manage your Solana assets in one place.</p>
      </section>

      <section className="panel">
        <h2>Wallet overview</h2>
        <input
          placeholder="Enter your public wallet address"
          value={wallet}
          onChange={e => setWallet(e.target.value)}
        />
        <button disabled={loading} onClick={loadBalance}>
          {loading ? 'Loading...' : 'Load wallet'}
        </button>
      </section>

      <div className="balances">
        <article className="panel">
          <p>Solana balance</p>
          <h2>{sol.toFixed(4)} SOL</h2>
        </article>
        <article className="panel">
          <p>Nuray Token</p>
          <h2>{tokens.toLocaleString()} NURAY</h2>
        </article>
      </div>

      <section className="panel">
        <p>Status: {status}</p>
        <a href={`https://explorer.solana.com/address/${wallet}?cluster=devnet`}
          target="_blank" rel="noreferrer">
          View wallet in Solana Explorer
        </a>
      </section>

      <Dashboard />
      <Payment />
      <CpiPayment />
      <StablecoinPayment />
      <Swap />
      <footer>NurayPay • IT Startup • Week 13 • Koshan Nuray</footer>
    </main>
  )
}

export default App
