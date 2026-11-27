const fs = require('fs');
const os = require('os');
const BN = require('bn.js');
const Decimal = require('decimal.js');

const {
  Connection,
  Keypair,
  PublicKey
} = require('@solana/web3.js');

const {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo
} = require('@solana/spl-token');

const {
  Raydium,
  DEVNET_PROGRAM_ID,
  DEV_API_URLS,
  TxVersion,
  TickUtil
} = require('@raydium-io/raydium-sdk-v2');

async function main() {
  const connection = new Connection(
    'https://api.devnet.solana.com',
    'confirmed'
  );

  const admin = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(fs.readFileSync(
      os.homedir() + '/.config/solana/id.json',
      'utf8'
    )))
  );

  const nuray = new PublicKey(
    'GmfZ8323KMsgsVPkLGvtsTbnqQpLpHz5ZfK6fBreVb2y'
  );

  const file = 'scripts/pool-state.json';

  const state = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, 'utf8'))
    : {};

  const save = () => fs.writeFileSync(
    file, JSON.stringify(state, null, 2)
  );

  console.log('=== W9 | NURAYPAY DEFI ===');
  console.log('Network: Devnet');
  console.log('Owner:', admin.publicKey.toBase58());

  if (!state.nusd) {
    const mint = await createMint(
      connection, admin, admin.publicKey, null, 6
    );

    state.nusd = mint.toBase58();
    save();
  }

  const nusd = new PublicKey(state.nusd);

  console.log('NURAY:', nuray.toBase58());
  console.log('nUSD:', nusd.toBase58());

  if (!state.minted) {
    const ata = await getOrCreateAssociatedTokenAccount(
      connection, admin, nusd, admin.publicKey
    );

    await mintTo(
      connection, admin, nusd,
      ata.address, admin, 1000000000
    );

    state.minted = true;
    save();
  }

  console.log('nUSD supply prepared: 1000');

  const raydium = await Raydium.load({
    owner: admin,
    connection,
    cluster: 'devnet',
    disableFeatureCheck: true,
    disableLoadToken: true,
    blockhashCommitment: 'confirmed',
    urlConfigs: DEV_API_URLS
  });

  if (!state.poolId) {
    const configs = await raydium.api.getClmmConfigs();
    const config = configs.find(c => c.tickSpacing === 60);

    if (!config) {
      throw new Error('CLMM config not found');
    }

    const created = await raydium.clmm.createPool({
      programId: DEVNET_PROGRAM_ID.CLMM_PROGRAM_ID,
      mint1: {
        address: nuray.toBase58(),
        programId: TOKEN_2022_PROGRAM_ID.toBase58(),
        decimals: 9
      },
      mint2: {
        address: nusd.toBase58(),
        programId: TOKEN_PROGRAM_ID.toBase58(),
        decimals: 6
      },
      ammConfig: {
        ...config,
        id: new PublicKey(config.id),
        fundOwner: '',
        description: ''
      },
      initialPrice: new Decimal(1),
      txVersion: TxVersion.V0
    });

    const result = await created.execute({
      sendAndConfirm: true
    });

    state.poolId = String(created.extInfo.address.id);
    state.createTx = result.txId;
    save();
  }

  console.log('Pool ID:', state.poolId);

  if (!state.liquidityTx) {
    const { poolInfo, poolKeys } =
      await raydium.clmm.getPoolInfoFromRpc(state.poolId);

    const spacing = poolInfo.config.tickSpacing;

    const tickAt = price => {
      const raw = TickUtil.priceToTick(
        new Decimal(price),
        poolInfo.mintA.decimals,
        poolInfo.mintB.decimals
      );

      return Math.floor(raw / spacing) * spacing;
    };

    const ticks = [tickAt(0.5), tickAt(2)]
      .sort((a, b) => a - b);

    const lp = await raydium.clmm.openPositionFromBase({
      poolInfo,
      poolKeys,
      tickLower: ticks[0],
      tickUpper: ticks[1],
      base: 'MintA',
      baseAmount: new BN(200).mul(
        new BN(10).pow(new BN(poolInfo.mintA.decimals))
      ),
      otherAmountMax: new BN(450).mul(
        new BN(10).pow(new BN(poolInfo.mintB.decimals))
      ),
      ownerInfo: { useSOLBalance: false },
      nft2022: true,
      txVersion: TxVersion.V0
    });

    const result = await lp.execute({
      sendAndConfirm: true
    });

    state.liquidityTx = result.txId;
    save();
  }

  console.log('=== POOL READY ===');
  console.log(JSON.stringify(state, null, 2));
  console.log(
    'Explorer: https://explorer.solana.com/address/'
    + state.poolId + '?cluster=devnet'
  );
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
