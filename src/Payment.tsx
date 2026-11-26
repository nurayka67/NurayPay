import { useState } from 'react'
import { useWallet, useConnection } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { PublicKey, Transaction } from '@solana/web3.js'
import {
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  TOKEN_2022_PROGRAM_ID
} from '@solana/spl-token'

const MINT = new PublicKey(
  'GmfZ8323KMsgsVPkLGvtsTbnqQpLpHz5ZfK6fBreVb2y'
)

export default function Payment() {
  const { connection } = useConnection()
  const { publicKey, sendTransaction } = useWallet()
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState('Ready')
  const [signature, setSignature] = useState('')
  const [busy, setBusy] = useState(false)

  async function transfer() {
    if (!publicKey) {
      setStatus('Connect your wallet first')
      return
    }

    setBusy(true)
    setSignature('')

    try {
      const receiver = new PublicKey(recipient.trim())
      const value = amount.trim()

      if (!/^\d+(\.\d{1,9})?$/.test(value)) {
        throw new Error('Enter a valid token amount')
      }

      const [whole, fraction = ''] = value.split('.')
      const units =
        BigInt(whole) * 1000000000n +
        BigInt(fraction.padEnd(9, '0'))

      if (units <= 0n || units > 18446744073709551615n) {
        throw new Error('Invalid amount')
      }

      const source = getAssociatedTokenAddressSync(
        MINT, publicKey, false, TOKEN_2022_PROGRAM_ID
      )

      const destination = getAssociatedTokenAddressSync(
        MINT, receiver, false, TOKEN_2022_PROGRAM_ID
      )

      const balance =
        await connection.getTokenAccountBalance(source)

      if (BigInt(balance.value.amount) < units) {
        throw new Error('Insufficient NURAY balance')
      }

      const transaction = new Transaction()

      transaction.add(
        createAssociatedTokenAccountIdempotentInstruction(
          publicKey,
          destination,
          receiver,
          MINT,
          TOKEN_2022_PROGRAM_ID
        )
      )

      transaction.add(
        createTransferCheckedInstruction(
          source,
          MINT,
          destination,
          publicKey,
          units,
          9,
          [],
          TOKEN_2022_PROGRAM_ID
        )
      )

      setStatus('Waiting for wallet confirmation...')

      const blockhash =
        await connection.getLatestBlockhash('confirmed')

      transaction.recentBlockhash = blockhash.blockhash
      transaction.feePayer = publicKey

      const tx = await sendTransaction(transaction, connection)

      setSignature(tx)
      setStatus('Transaction submitted...')

      const result = await connection.confirmTransaction(
        { signature: tx, ...blockhash },
        'confirmed'
      )

      if (result.value.err) {
        throw new Error('Transaction failed')
      }

      setStatus('Transfer completed successfully')
    } catch (error) {
      setStatus(String(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <h2>Send NURAY</h2>
      <p>Connect your wallet to make a Devnet payment.</p>

      <WalletMultiButton />

      {publicKey && (
        <p>Connected: {publicKey.toBase58()}</p>
      )}

      <input
        placeholder="Recipient wallet address"
        value={recipient}
        onChange={e => setRecipient(e.target.value)}
      />

      <input
        placeholder="Amount of NURAY"
        value={amount}
        onChange={e => setAmount(e.target.value)}
      />

      <button
        disabled={!publicKey || busy}
        onClick={transfer}
      >
        {busy ? 'Processing...' : 'Send tokens'}
      </button>

      <p>Status: {status}</p>

      {signature && (
        <a
          href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}
          target="_blank"
          rel="noreferrer"
        >
          View transaction in Solana Explorer
        </a>
      )}
    </section>
  )
}
