const assert = require('node:assert/strict');

const {
  Connection,
  PublicKey,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction
} = require('@solana/web3.js');

const {
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync
} = require('@solana/spl-token');

const connection = new Connection(
  'https://api.devnet.solana.com',
  'confirmed'
);

const PROGRAM = new PublicKey(
  'C7RKaFNdy4uzXjiPtbz73PNzaYMpQhDU5TsG2jyWkxU'
);

const MINT = new PublicKey(
  'GmfZ8323KMsgsVPkLGvtsTbnqQpLpHz5ZfK6fBreVb2y'
);

const CLI = new PublicKey(
  'ANsbkXxmwcfpB6PLzyjk6jxXxpmYzAoUGCKfr2yLYC5P'
);

const PHANTOM = new PublicKey(
  '5sZSen27n3dLh25SHMi6FKsGVMfAkfQAdbjdmVoKmc45'
);

const source = getAssociatedTokenAddressSync(
  MINT, CLI, false, TOKEN_2022_PROGRAM_ID
);

const destination = getAssociatedTokenAddressSync(
  MINT, PHANTOM, false, TOKEN_2022_PROGRAM_ID
);

let passed = 0;

async function test(
  name, amount, from, to, expectedError
) {
  const data = Buffer.alloc(16);

  Buffer.from([
    119, 18, 216, 65,
    192, 117, 122, 220
  ]).copy(data);

  data.writeBigUInt64LE(amount, 8);

  const instruction = new TransactionInstruction({
    programId: PROGRAM,
    keys: [
      { pubkey: CLI, isSigner: true, isWritable: false },
      { pubkey: MINT, isSigner: false, isWritable: false },
      { pubkey: from, isSigner: false, isWritable: true },
      { pubkey: to, isSigner: false, isWritable: true },
      {
        pubkey: TOKEN_2022_PROGRAM_ID,
        isSigner: false,
        isWritable: false
      }
    ],
    data
  });

  const { blockhash } =
    await connection.getLatestBlockhash();

  const message = new TransactionMessage({
    payerKey: CLI,
    recentBlockhash: blockhash,
    instructions: [instruction]
  }).compileToV0Message();

  const tx = new VersionedTransaction(message);

  const result = await connection.simulateTransaction(
    tx,
    {
      sigVerify: false,
      replaceRecentBlockhash: true
    }
  );

  const logs = (result.value.logs || []).join('\n');

  if (expectedError) {
    assert.ok(result.value.err, 'Expected rejection');
    assert.ok(
      logs.includes(expectedError),
      'Unexpected error:\n' + logs
    );
  } else {
    assert.equal(result.value.err, null, logs);
    assert.ok(
      logs.includes('NurayPay CPI payment successful')
    );
  }

  passed++;

  console.log('[PASS] ' + name);
  console.log('Result: ' + (
    expectedError || 'Successful CPI simulation'
  ));
  console.log(
    'Compute units: ' + result.value.unitsConsumed
  );
  console.log('----------------------------------------');
}

async function main() {
  console.log('=== W12 | SECURITY & EXPLOIT LAB ===');
  console.log('Student: Koshan Nuray');
  console.log('Network: Solana Devnet');
  console.log('Mode: Simulation only');
  console.log('No real token transfers');
  console.log('----------------------------------------');

  const balance =
    await connection.getTokenAccountBalance(source);

  const units = BigInt(balance.value.amount);

  await test(
    '01 - Valid payment',
    1n, source, destination, null
  );

  await test(
    '02 - Zero amount attack',
    0n, source, destination, 'InvalidAmount'
  );

  await test(
    '03 - Same account attack',
    1n, source, source, 'SameAccount'
  );

  await test(
    '04 - Insufficient balance attack',
    units + 1n, source, destination,
    'InsufficientBalance'
  );

  await test(
    '05 - Unauthorized token account',
    1n, destination, source,
    'ConstraintTokenOwner'
  );

  console.log('SECURITY TEST RESULTS: ' + passed + '/5');
  console.log('ALL SECURITY TESTS PASSED');
}

main().catch(error => {
  console.error('TEST FAILED:', error.message);
  process.exitCode = 1;
});
