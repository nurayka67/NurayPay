import { useState } from 'react'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { PublicKey, VersionedTransaction } from '@solana/web3.js'
import BN from 'bn.js'
import {
  Raydium,
  DEV_API_URLS,
  PoolUtils,
  TxVersion
} from '@raydium-io/raydium-sdk-v2'

const POOL = 'hV7YZ4eCsRDzmV9ckvpx4jQ71Sb6L8HBrAvDTBaRjQA'
const NURAY = 'GmfZ8323KMsgsVPkLGvtsTbnqQpLpHz5ZfK6fBreVb2y'
const NUSD = 'G9VnURzLLqPutUubT6w2AfDqaUhtkbkx8DBJppnpX6hM'

export default function Swap() {
  const { connection } = useConnection()
  const { publicKey, sendTransaction } = useWallet()

  const [amount, setAmount] = useState('5')
  const [expected, setExpected] = useState('')
  const [minimum, setMinimum] = useState('')
  const [status, setStatus] = useState('Ready')
  const [signature, setSignature] = useState('')
  const [busy, setBusy] = useState(false)

  async function getQuote() {
    if (!/^\d+(\.\d{1,9})?$/.test(amount.trim())) {
      throw new Error('Invalid amount')
    }

    const [whole, fraction = ''] = amount.trim().split('.')
    const amountIn = new BN(whole)
      .mul(new BN('1000000000'))
      .add(new BN(fraction.padEnd(9, '0')))

    if (amountIn.lte(new BN(0)) ||
        amountIn.gt(new BN('18446744073709551615'))) {
      throw new Error('Invalid amount')
    }

    const raydium = await Raydium.load({
      owner: publicKey ?? undefined,
      connection,
      cluster: 'devnet',
      disableFeatureCheck: true,
      disableLoadToken: true,
      urlConfigs: DEV_API_URLS
    })

    const {
      poolInfo,
      poolKeys,
      computePoolInfo,
      tickData
    } = await raydium.clmm.getPoolInfoFromRpc(POOL)

    const output = poolInfo.mintA.address === NUSD
      ? poolInfo.mintA : poolInfo.mintB

    const quote = PoolUtils.computeAmountOutFormat({
      poolInfo: computePoolInfo,
      tickarrayBitmapExtension: computePoolInfo.exBitmapInfo,
      tickArrayCache: tickData[POOL],
      amountIn,
      tokenOut: output,
      slippage: 0.01,
      epochInfo: await raydium.fetchEpochInfo(),
      blockTimestamp: Math.floor(Date.now() / 1000)
    } as Parameters<typeof PoolUtils.computeAmountOutFormat>[0])

    setExpected(quote.amountOut.amount.toExact())
    setMinimum(quote.minAmountOut.amount.toExact())

    return {
      raydium, poolInfo, poolKeys,
      computePoolInfo, quote, amountIn
    }
  }

  async function calculate() {
    setBusy(true)
    try {
      await getQuote()
      setStatus('Quote calculated successfully')
    } catch (error) {
      console.error('SWAP ERROR:', error)
      setStatus(String(error))
    } finally {
      setBusy(false)
    }
  }

  async function swap() {
    if (!publicKey) {
      setStatus('Connect Phantom first')
      return
    }

    setBusy(true)
    setSignature('')

    try {
      const {
        raydium, poolInfo, poolKeys,
        computePoolInfo, quote, amountIn
      } = await getQuote()

      const { transaction } = await raydium.clmm.swap({
        poolInfo,
        poolKeys,
        inputMint: new PublicKey(NURAY),
        amountIn,
        amountOutMin: quote.minAmountOut.amount.raw,
        observationId: computePoolInfo.observationId,
        ownerInfo: {
          useSOLBalance: false
        },
        remainingAccounts: quote.remainingAccounts,
        txVersion: TxVersion.LEGACY,
        computeBudgetConfig: {
          units: 600000,
          microLamports: 1000
        }
      })

      const blockhash =
        await connection.getLatestBlockhash('confirmed')

      transaction.recentBlockhash = blockhash.blockhash
      transaction.feePayer = publicKey

      setStatus('Simulating transaction...')

      const simulation = await connection.simulateTransaction(
        new VersionedTransaction(transaction.compileMessage()),
        {
          sigVerify: false,
          commitment: 'confirmed'
        }
      )

      console.log('SWAP SIMULATION:', simulation.value)
      console.log('SWAP LOGS:', simulation.value.logs)

      if (simulation.value.err) {
        throw new Error(
          'Simulation failed: ' +
          JSON.stringify(simulation.value.err) +
          ' | ' +
          (simulation.value.logs || []).slice(-8).join(' | ')
        )
      }

      setStatus('Simulation successful. Confirm in Phantom...')

      const tx = await sendTransaction(
        transaction, connection
      )

      setSignature(tx)
      setStatus('Confirming transaction...')

      const result = await connection.confirmTransaction(
        { signature: tx, ...blockhash },
        'confirmed'
      )

      if (result.value.err) {
        throw new Error('Swap transaction failed')
      }

      setStatus('Swap completed successfully')
    } catch (error) {
      console.error('SWAP ERROR:', error)
      setStatus(String(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel swap-panel">
      <div className="swap-heading">
        <h2>DeFi Swap</h2>
        <span className="protocol">Raydium CLMM</span>
      </div>

      <p>Exchange test tokens on Solana Devnet.</p>

      <WalletMultiButton />

      <div className="swap-box">
        <label>You pay — NURAY</label>
        <input
          value={amount}
          disabled={busy}
          onChange={e => {
            setAmount(e.target.value)
            setExpected('')
            setMinimum('')
          }}
          placeholder="Amount"
        />
      </div>

      <div className="swap-arrow">↓</div>

      <div className="swap-box">
        <label>You receive — nUSD</label>
        <h2>{expected || '—'} nUSD</h2>
        <p>Minimum received: {minimum || '—'} nUSD</p>
      </div>

      <p>Slippage tolerance: 1%</p>

      <div className="swap-actions">
        <button disabled={busy} onClick={calculate}>
          Get quote
        </button>

        <button disabled={busy || !publicKey} onClick={swap}>
          {busy ? 'Processing...' : 'Swap tokens'}
        </button>
      </div>

      <p>Status: {status}</p>

      {signature && (
        <p>
          <a
            href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
          >
            View swap transaction
          </a>
        </p>
      )}

      <a
        href={`https://explorer.solana.com/address/${POOL}?cluster=devnet`}
        target="_blank"
        rel="noreferrer"
      >
        View Raydium liquidity pool
      </a>

      <p className="test-notice">
        nUSD is an educational test token.
        No real monetary value.
      </p>
    </section>
  )
}
