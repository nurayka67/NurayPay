const BN = require('bn.js');

const { Connection } = require('@solana/web3.js');

const {
  Raydium,
  DEV_API_URLS,
  PoolUtils
} = require('@raydium-io/raydium-sdk-v2');

const state = require('./pool-state.json');

async function main() {
  const connection = new Connection(
    'https://api.devnet.solana.com',
    'confirmed'
  );

  const raydium = await Raydium.load({
    connection,
    cluster: 'devnet',
    disableFeatureCheck: true,
    disableLoadToken: true,
    urlConfigs: DEV_API_URLS
  });

  const {
    poolInfo,
    computePoolInfo,
    tickData
  } = await raydium.clmm.getPoolInfoFromRpc(state.poolId);

  const output = poolInfo.mintA.address === state.nusd
    ? poolInfo.mintA
    : poolInfo.mintB;

  const quote = PoolUtils.computeAmountOutFormat({
    poolInfo: computePoolInfo,
    tickarrayBitmapExtension: computePoolInfo.exBitmapInfo,
    tickArrayCache: tickData[state.poolId],
    amountIn: new BN('5000000000'),
    tokenOut: output,
    slippage: 0.01,
    epochInfo: await raydium.fetchEpochInfo(),
    blockTimestamp: Math.floor(Date.now() / 1000)
  });

  console.log('=== W9 | RAYDIUM SWAP QUOTE ===');
  console.log('Network: Devnet');
  console.log('Pool:', state.poolId);
  console.log('Pair: NURAY / nUSD');
  console.log('Input: 5 NURAY');
  console.log('Slippage: 1%');
  console.log('Expected output:', quote.amountOut.amount.toExact(), 'nUSD');
  console.log('Minimum output:', quote.minAmountOut.amount.toExact(), 'nUSD');
  console.log('=== QUOTE SUCCESS ===');
}

main().catch(console.error);
