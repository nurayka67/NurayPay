import { useState, useEffect } from 'react'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import {
  PublicKey,
  LAMPORTS_PER_SOL
} from '@solana/web3.js'
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync
} from '@solana/spl-token'

const NURAY = new PublicKey(
  'GmfZ8323KMsgsVPkLGvtsTbnqQpLpHz5ZfK6fBreVb2y'
)

const NUSD = new PublicKey(
  'G9VnURzLLqPutUubT6w2AfDqaUhtkbkx8DBJppnpX6hM'
)

type HistoryItem = {
  signature: string
  time: string
  status: string
  fee: string
  slot: number
}

export default function Dashboard() {
  const { connection } = useConnection()
  const { publicKey } = useWallet()

  const [sol, setSol] = useState('—')
  const [nuray, setNuray] = useState('—')
  const [nusd, setNusd] = useState('—')
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [slot, setSlot] = useState(0)
  const [updated, setUpdated] = useState('—')
  const [status, setStatus] = useState('Connect Phantom')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setSol('—')
    setNuray('—')
    setNusd('—')
    setHistory([])
    setUpdated('—')
    setStatus(publicKey ? 'Ready to load' : 'Connect Phantom')
  }, [publicKey])

  async function tokenBalance(
    mint: PublicKey,
    program: PublicKey,
    owner: PublicKey
  ) {
    const ata = getAssociatedTokenAddressSync(
      mint, owner, false, program
    )

    const account = await connection.getAccountInfo(ata)

    if (!account) return '0'

    const result = await connection.getTokenAccountBalance(ata)
    return result.value.uiAmountString || '0'
  }

  async function refresh() {
    if (!publicKey) return

    setLoading(true)
    setStatus('Fetching blockchain data...')

    try {
      const [balance, nBalance, uBalance, currentSlot, signatures] =
        await Promise.all([
          connection.getBalance(publicKey),
          tokenBalance(NURAY, TOKEN_2022_PROGRAM_ID, publicKey),
          tokenBalance(NUSD, TOKEN_PROGRAM_ID, publicKey),
          connection.getSlot('confirmed'),
          connection.getSignaturesForAddress(
            publicKey, { limit: 8 }, 'confirmed'
          )
        ])

      setSol((balance / LAMPORTS_PER_SOL).toFixed(6))
      setNuray(nBalance)
      setNusd(uBalance)
      setSlot(currentSlot)

      const rows: HistoryItem[] = []

      for (const item of signatures) {
        let fee = 'Unavailable'

        try {
          const tx = await connection.getTransaction(
            item.signature,
            {
              commitment: 'confirmed',
              maxSupportedTransactionVersion: 0
            }
          )

          if (tx?.meta) {
            fee = (tx.meta.fee / LAMPORTS_PER_SOL)
              .toFixed(9) + ' SOL'
          }
        } catch {
          // Keep signature data if transaction details are unavailable.
        }

        rows.push({
          signature: item.signature,
          time: item.blockTime
            ? new Date(item.blockTime * 1000).toLocaleString()
            : 'Unavailable',
          status: item.err ? 'Failed' : 'Success',
          fee,
          slot: item.slot
        })
      }

      setHistory(rows)
      setUpdated(new Date().toLocaleString())
      setStatus('Blockchain data loaded successfully')

    } catch (error) {
      console.error('DASHBOARD RPC:', error)
      setStatus(String(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="panel rpc-dashboard">
      <div className="swap-heading">
        <h2>Blockchain Dashboard</h2>
        <span className="network">Solana Devnet</span>
      </div>

      <p>Live wallet analytics and transaction history.</p>

      <WalletMultiButton />

      {publicKey && (
        <p className="wallet-address">
          Wallet: {publicKey.toBase58()}
        </p>
      )}

      <div className="dashboard-assets">
        <article>
          <p>Solana</p>
          <h2>{sol}</h2>
          <span>SOL</span>
        </article>

        <article>
          <p>Nuray Token</p>
          <h2>{nuray}</h2>
          <span>NURAY</span>
        </article>

        <article>
          <p>Educational USD</p>
          <h2>{nusd}</h2>
          <span>nUSD</span>
        </article>
      </div>

      <button
        disabled={loading || !publicKey}
        onClick={refresh}
      >
        {loading ? 'Loading...' : 'Refresh dashboard'}
      </button>

      <div className="rpc-info">
        <p>RPC endpoint: {connection.rpcEndpoint}</p>
        <p>Current slot: {slot || '—'}</p>
        <p>Last updated: {updated}</p>
        <p>Status: {status}</p>
      </div>

      <h2>Recent transactions</h2>

      <div className="history-scroll">
        <table className="history-table">
          <thead>
            <tr>
              <th>Signature</th>
              <th>Status</th>
              <th>Fee</th>
              <th>Slot</th>
              <th>Date / Time</th>
            </tr>
          </thead>

          <tbody>
            {history.map(tx => (
              <tr key={tx.signature}>
                <td>
                  <a
                    href={`https://explorer.solana.com/tx/${tx.signature}?cluster=devnet`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {tx.signature.slice(0, 6)}...
                    {tx.signature.slice(-6)}
                  </a>
                </td>

                <td className={
                  tx.status === 'Success'
                    ? 'tx-success' : 'tx-failed'
                }>
                  {tx.status}
                </td>

                <td>{tx.fee}</td>
                <td>{tx.slot}</td>
                <td>{tx.time}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!history.length && (
          <p>No transactions loaded yet.</p>
        )}
      </div>
    </section>
  )
}
