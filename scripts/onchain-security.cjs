const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
  LAMPORTS_PER_SOL
} = require('@solana/web3.js');

const connection = new Connection(
  'http://127.0.0.1:8899',
  'confirmed'
);

const PROGRAM = new PublicKey(
  'AnrYff3MTKWTBfcfujhVU3P2VzcxLWzFUyRfLMp51mAV'
);

const owner = Keypair.generate();
const attacker = Keypair.generate();

const vulnerableVault = Keypair.generate();
const secureVault = Keypair.generate();

function discriminator(name) {
  return crypto.createHash('sha256')
    .update('global:' + name)
    .digest()
    .subarray(0, 8);
}

async function fund(wallet) {
  const signature = await connection.requestAirdrop(
    wallet.publicKey,
    2 * LAMPORTS_PER_SOL
  );

  await connection.confirmTransaction(
    signature, 'confirmed'
  );
}

async function initialize(vault) {
  const ix = new TransactionInstruction({
    programId: PROGRAM,
    keys: [
      {
        pubkey: owner.publicKey,
        isSigner: true,
        isWritable: true
      },
      {
        pubkey: vault.publicKey,
        isSigner: true,
        isWritable: true
      },
      {
        pubkey: SystemProgram.programId,
        isSigner: false,
        isWritable: false
      }
    ],
    data: discriminator('initialize')
  });

  return sendAndConfirmTransaction(
    connection,
    new Transaction().add(ix),
    [owner, vault]
  );
}

async function balance(vault) {
  const account = await connection.getAccountInfo(
    vault.publicKey
  );

  assert.ok(account);
  return Number(account.data.readBigUInt64LE(40));
}

async function withdraw(name, vault, signer, amount) {
  const data = Buffer.alloc(16);

  discriminator(name).copy(data, 0);
  data.writeBigUInt64LE(BigInt(amount), 8);

  const ix = new TransactionInstruction({
    programId: PROGRAM,
    keys: [
      {
        pubkey: signer.publicKey,
        isSigner: true,
        isWritable: false
      },
      {
        pubkey: vault.publicKey,
        isSigner: false,
        isWritable: true
      }
    ],
    data
  });

  return sendAndConfirmTransaction(
    connection,
    new Transaction().add(ix),
    [signer]
  );
}

async function main() {
  console.log('=== W12 | ON-CHAIN SECURITY LAB ===');
  console.log('Student: Koshan Nuray');
  console.log('Network: Localnet');
  console.log('Real Solana program, fictional assets');
  console.log('----------------------------------------');

  await fund(owner);
  await fund(attacker);

  await initialize(vulnerableVault);
  await initialize(secureVault);

  assert.equal(await balance(vulnerableVault), 100);
  assert.equal(await balance(secureVault), 100);

  console.log('BEFORE: Missing authority validation');
  console.log('Initial balance: 100');

  const exploit = await withdraw(
    'vulnerable_withdraw',
    vulnerableVault,
    attacker,
    30
  );

  assert.equal(await balance(vulnerableVault), 70);

  console.log('[PASS] Unauthorized operation reproduced');
  console.log('Balance: 100 -> 70');
  console.log('Transaction: ' + exploit);
  console.log('----------------------------------------');

  console.log('FIX: Authority validation added');
  console.log('AFTER: Testing secure instruction');

  let rejected = false;

  try {
    await withdraw(
      'secure_withdraw',
      secureVault,
      attacker,
      30
    );
  } catch (error) {
    const logs = (error.logs || []).join('\n');
    assert.match(
      String(error) + logs,
      /Unauthorized|0x1770|6000/
    );
    rejected = true;
  }

  assert.ok(rejected);
  assert.equal(await balance(secureVault), 100);

  console.log('[PASS] Unauthorized operation rejected');
  console.log('Error: Unauthorized');
  console.log('Balance preserved: 100');
  console.log('----------------------------------------');

  const valid = await withdraw(
    'secure_withdraw',
    secureVault,
    owner,
    30
  );

  assert.equal(await balance(secureVault), 70);

  console.log('[PASS] Authorized operation successful');
  console.log('Balance: 100 -> 70');
  console.log('Transaction: ' + valid);
  console.log('----------------------------------------');
  console.log('ON-CHAIN TEST RESULTS: 3/3');
  console.log('ALL ON-CHAIN SECURITY TESTS PASSED');
}

main().catch(error => {
  console.error('TEST FAILED:', error);
  process.exitCode = 1;
});
