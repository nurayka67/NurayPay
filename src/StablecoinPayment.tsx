import { useState } from 'react'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import {
  PublicKey,
  Transaction,
  LAMPORTS_PER_SOL
} from '@solana/web3.js'
import {
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction
} from '@solana/spl-token'

const MINT = new PublicKey(
  'G9VnURzLLqPutUubT6w2AfDqaUhtkbkx8DBJppnpX6hM'
)

export default function StablecoinPayment() {
  const { connection } = useConnection()
  const { publicKey, sendTransaction } = useWallet()

  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [balance, setBalance] = useState('Not loaded')
  const [fee, setFee] = useState('')
  const [rent, setRent] = useState('')
  const [status, setStatus] = useState('Ready')
  const [signature, setSignature] = useState('')
  const [busy, setBusy] = useState(false)

  async function loadBalance() {
    if (!publicKey) return

    try {
      const ata = getAssociatedTokenAddressSync(
        MINT, publicKey, false, TOKEN_PROGRAM_ID
      )

      const account = await connection.getAccountInfo(ata)

      if (!account) {
        setBalance('0')
        return
      }

      const result =
        await connection.getTokenAccountBalance(ata)

      setBalance(result.value.uiAmountString || '0')
    } catch (error) {
      setStatus(String(error))
    }
  }

  async function payment(send: boolean) {
    if (!publicKey) return

    setBusy(true)
    setFee('')
    setRent('')
    setSignature('')

    try {
      const receiver = new PublicKey(recipient.trim())
      const value = amount.trim()

      if (receiver.equals(publicKey)) {
        throw new Error('Recipient must differ from sender')
      }

      if (!/^\d+(\.\d{1,6})?$/.test(value)) {
        throw new Error('Enter a valid nUSD amount')
      }

      const [whole, fraction = ''] = value.split('.')

      const units =
        BigInt(whole) * 1000000n +
        BigInt(fraction.padEnd(6, '0'))

      if (units <= 0n || units > 18446744073709551615n) {
        throw new Error('Invalid amount')
      }

      const source = getAssociatedTokenAddressSync(
        MINT, publicKey, false, TOKEN_PROGRAM_ID
      )

      const destination = getAssociatedTokenAddressSync(
        MINT, receiver, false, TOKEN_PROGRAM_ID
      )

      const tokenBalance =
        await connection.getTokenAccountBalance(source)

      setBalance(tokenBalance.value.uiAmountString || '0')

      if (BigInt(tokenBalance.value.amount) < units) {
        throw new Error('Insufficient nUSD balance')
      }

      const transaction = new Transaction()

      const destinationAccount =
        await connection.getAccountInfo(destination)

      const rentLamports = destinationAccount
        ? 0
        : await connection.getMinimumBalanceForRentExemption(165)

      transaction.add(
        createAssociatedTokenAccountIdempotentInstruction(
          publicKey,
          destination,
          receiver,
          MINT,
          TOKEN_PROGRAM_ID
        )
      )

      transaction.add(
        createTransferCheckedInstruction(
          source,
          MINT,
          destination,
          publicKey,
          units,
          6,
          [],
          TOKEN_PROGRAM_ID
        )
      )

      const blockhash =
        await connection.getLatestBlockhash('confirmed')

      transaction.recentBlockhash = blockhash.blockhash
      transaction.feePayer = publicKey

      const estimatedFee = await connection.getFeeForMessage(
        transaction.compileMessage(),
        'confirmed'
      )

      if (estimatedFee.value === null) {
        throw new Error('Unable to estimate network fee')
      }

      setFee(
        (estimatedFee.value / LAMPORTS_PER_SOL).toFixed(9)
      )

      setRent(
        (rentLamports / LAMPORTS_PER_SOL).toFixed(9)
      )

      if (!send) {
        setStatus('Payment estimate ready')
        return
      }

      const solBalance = await connection.getBalance(publicKey)

      if (solBalance < estimatedFee.value + rentLamports) {
        throw new Error('Insufficient SOL for network costs')
      }

      setStatus('Waiting for Phantom confirmation...')

      const tx = await sendTransaction(transaction, connection)

      setSignature(tx)
      setStatus('Confirming payment...')

      const result = await connection.confirmTransaction(
        { signature: tx, ...blockhash },
        'confirmed'
      )

      if (result.value.err) {
        throw new Error('Payment failed')
      }

      setStatus('International payment completed successfully')

      await loadBalance()

    } catch (error) {
      setStatus(String(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <div className="cpi-badge">
        WEEK 13 · STABLECOIN PAYMENTS
      </div>

      <h2>Cross-border Payment</h2>

      <p>Send educational digital dollars globally on Solana.</p>

      <WalletMultiButton />

      <div className="stable-balance">
        <p>Available balance</p>
        <h2>{balance} nUSD</h2>
        <button disabled={!publicKey || busy}
          onClick={loadBalance}>
          Refresh nUSD balance
        </button>
      </div>

      <input
        placeholder="Recipient wallet address"
        value={recipient}
        onChange={e => {
          setRecipient(e.target.value)
          setFee('')
          setRent('')
        }}
      />

      <input
        placeholder="Amount of nUSD"
        value={amount}
        onChange={e => {
          setAmount(e.target.value)
          setFee('')
          setRent('')
        }}
      />

      <div className="stable-details">
        <p>Network: Solana Devnet</p>
        <p>Currency: nUSD</p>
        <p>Estimated network fee: {fee || '—'} SOL</p>
        <p>Token account creation deposit: {rent || '—'} SOL</p>
        <p>Recipient receives: {amount || '0'} nUSD</p>
      </div>

      <button
        disabled={!publicKey || busy}
        onClick={() => payment(false)}
      >
        Calculate payment fee
      </button>

      <button
        disabled={!publicKey || busy || !fee}
        onClick={() => payment(true)}
      >
        {busy ? 'Processing...' : 'Send international payment'}
      </button>

      <p>Status: {status}</p>

      {signature && (
        <a
          href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}
          target="_blank"
          rel="noreferrer"
        >
          View stablecoin payment in Solana Explorer
        </a>
      )}

      <p className="stable-note">
        nUSD is an educational test token.
        It is not backed by real US dollars.
      </p>
    </section>
  )
}
