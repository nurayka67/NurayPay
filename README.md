# NurayPay

Web3 payment platform built on Solana Devnet.

## Author
Koshan Nuray — Software Engineering
IT Startup / AlmaU

## Week 8 — Web3 MVP

Implemented features:
- Phantom wallet connection
- SOL balance monitoring
- NURAY Token-2022 balance monitoring
- NURAY token transfers
- Transaction confirmation
- Solana Explorer integration

## Technologies

React, TypeScript, Vite, Solana Web3.js,
SPL Token, Phantom Wallet.

## Installation

npm install

## Run

npm run dev

## Build

npm run build

## Network

Solana Devnet — test assets only.

## Week 9 — DeFi Integration

- Raydium CLMM integration on Solana Devnet
- NURAY / nUSD liquidity pool
- Liquidity provision
- Real-time swap quotes
- Slippage protection: 1%
- Transaction simulation before signing
- Phantom wallet swap execution
- Solana Explorer verification

Test result:
5 NURAY exchanged for 4.951564 nUSD.

nUSD is an educational token with no real monetary value.

The project includes a compatibility patch for
Raydium SDK 0.2.87-alpha.

## Week 10 — RPC, API and Blockchain Dashboard

- Solana Devnet RPC integration
- Connected wallet address detection
- SOL, NURAY and nUSD balance monitoring
- Recent transaction history
- Transaction status, fees, slots and timestamps
- Manual blockchain data refresh
- Solana Explorer links
- RPC error handling

Test results:
- SOL: 0.238991
- NURAY: 83
- nUSD: 4.951564
- 8 successful transactions displayed

## Week 11 — Cross-Program Invocation (CPI)

- Custom Solana program built with Rust and Anchor 0.31.1
- CPI integration with Token-2022 Program
- TransferChecked instruction
- Signer, mint, amount and balance validation
- PaymentCompleted event
- Phantom wallet integration
- Successful Devnet deployment
- Finalized CPI payment of 1 NURAY

Program ID:
C7RKaFNdy4uzXjiPtbz73PNzaYMpQhDU5TsG2jyWkxU

Transaction results:
- Status: Success / Finalized
- Fee: 0.00008 SOL
- Compute units: 17850
- Slot: 527485758

## Week 12 — Security Lab

Results:
- Devnet security tests: 5/5 passed.
- Localnet security tests: 3/3 passed.
- Authority validation verified.
- Protected balance preserved.
- Authorized operation successful.
- Dashboard regression check passed.

Educational Localnet environment only.
No real assets were affected.

## Week 13 — RWA & Stablecoin Payments

Product: NurayPay Cross-border Payment.

Use case:
Educational international payments using
a USD-denominated test token on Solana.

Features:
- Phantom wallet integration
- nUSD balance monitoring
- Recipient and amount validation
- Network fee estimation
- Token account creation cost estimation
- SPL Token TransferChecked
- Transaction confirmation and Explorer links

Test results:
- Payment amount: 1 nUSD
- Sender balance before: 4.951564 nUSD
- Sender balance after: 3.951564 nUSD
- Recipient balance after: 801 nUSD
- Estimated fee: 0.000005 SOL
- Actual fee: 0.00008 SOL
- Compute units: 4842
- Status: Success / Finalized

nUSD is an educational Devnet token.
It is not backed by real US dollars.

## Week 14 — Capstone Build

Project: NurayPay
Developer: Koshan Nuray
Network: Solana Devnet

NurayPay is a unified educational Web3 finance platform.

Final product modules:
- Overview and public wallet lookup
- Blockchain Dashboard
- NURAY token payments
- Raydium CLMM DeFi Swap
- Cross-border nUSD payments
- Anchor CPI payments
- Security and validation
- Product information and architecture

Technology stack:
React, TypeScript, Vite, Rust, Anchor,
Phantom, Solana RPC, SPL Token, Token-2022.

Development results:
- Successful token transfers
- Successful Raydium swap
- Successful CPI integration
- Successful nUSD payment
- Devnet security tests: 5/5
- Localnet security tests: 3/3
- Integrated navigation and responsive layout

Run locally:
npm install
npm run dev

Production build:
npm run build

Educational project. Devnet only.
Test tokens have no real monetary value.
