import { useState } from 'react'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import {
  PublicKey,
  Transaction,
  TransactionInstruction
} from '@solana/web3.js'
import {
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction
} from '@solana/spl-token'
import { Buffer } from 'buffer'

const PROGRAM_ID = new PublicKey(
  'C7RKaFNdy4uzXjiPtbz73PNzaYMpQhDU5TsG2jyWkxU'
)

const MINT = new PublicKey(
  'GmfZ8323KMsgsVPkLGvtsTbnqQpLpHz5ZfK6fBreVb2y'
)

export default function CpiPayment() {
  const { connection } = useConnection()
  const { publicKey, sendTransaction } = useWallet()

  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState('Ready')
  const [signature, setSignature] = useState('')
  const [busy, setBusy] = useState(false)

  async function pay() {
    if (!publicKey) return

    setBusy(true)
    setSignature('')

    try {
      const receiver = new PublicKey(recipient.trim())
      const value = amount.trim()

      if (receiver.equals(publicKey)) {
        throw new Error('Recipient must be different from sender')
      }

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
        MINT,
        publicKey,
        false,
        TOKEN_2022_PROGRAM_ID
      )

      const destination = getAssociatedTokenAddressSync(
        MINT,
        receiver,
        false,
        TOKEN_2022_PROGRAM_ID
      )

      const balance =
        await connection.getTokenAccountBalance(source)

      if (BigInt(balance.value.amount) < units) {
        throw new Error('Insufficient NURAY balance')
      }

      const data = Buffer.alloc(16)

      Buffer.from([
        119, 18, 216, 65,
        192, 117, 122, 220
      ]).copy(data, 0)

      data.writeBigUInt64LE(units, 8)

      const instruction = new TransactionInstruction({
        programId: PROGRAM_ID,
        keys: [
          {
            pubkey: publicKey,
            isSigner: true,
            isWritable: false
          },
          {
            pubkey: MINT,
            isSigner: false,
            isWritable: false
          },
          {
            pubkey: source,
            isSigner: false,
            isWritable: true
          },
          {
            pubkey: destination,
            isSigner: false,
            isWritable: true
          },
          {
            pubkey: TOKEN_2022_PROGRAM_ID,
            isSigner: false,
            isWritable: false
          }
        ],
        data
      })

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

      transaction.add(instruction)

      const blockhash =
        await connection.getLatestBlockhash('confirmed')

      transaction.recentBlockhash = blockhash.blockhash
      transaction.feePayer = publicKey

      setStatus('Waiting for Phantom confirmation...')

      const tx = await sendTransaction(
        transaction,
        connection
      )

      setSignature(tx)
      setStatus('Confirming CPI transaction...')

      const result = await connection.confirmTransaction(
        { signature: tx, ...blockhash },
        'confirmed'
      )

      if (result.value.err) {
        throw new Error('CPI transaction failed')
      }

      setStatus('CPI payment completed successfully')
    } catch (error) {
      setStatus(String(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <div className="cpi-badge">
        WEEK 11 · CROSS-PROGRAM INVOCATION
      </div>

      <h2>CPI Payment</h2>

      <p>
        Send NURAY through the NurayPay smart contract.
      </p>

      <div className="cpi-flow">
        <span>Phantom Wallet</span>
        <span>↓</span>
        <span>NurayPay CPI Program</span>
        <span>↓</span>
        <span>Token-2022 · TransferChecked</span>
      </div>

      <WalletMultiButton />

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
        onClick={pay}
      >
        {busy ? 'Processing...' : 'Send via CPI'}
      </button>

      <p>Status: {status}</p>

      <p>
        <a
          href={`https://explorer.solana.com/address/${PROGRAM_ID.toBase58()}?cluster=devnet`}
          target="_blank"
          rel="noreferrer"
        >
          View deployed CPI Program
        </a>
      </p>

      {signature && (
        <p>
          <a
            href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
          >
            View CPI transaction in Solana Explorer
          </a>
        </p>
      )}
    </section>
  )
}
