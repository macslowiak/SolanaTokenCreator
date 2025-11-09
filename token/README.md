# Token - Solana Token with Advanced Features

A comprehensive Solana token implementation with advanced features including:
- Token vesting with logarithmic unlock schedules
- Configurable token allocation and locking
- Burn capabilities
- Automatic ownership renunciation
- Compatible with Solana LP providers and DEXs

## Features

### 🔒 Token Vesting
- Logarithmic unlock schedules for gradual token release
- Configurable allocation percentages for each wallet type
- Lock percentages applied to each wallet's allocation
- Supports vesting for: Marketing, Development, Staking, and Airdrops wallets
- Public wallet receives full allocation immediately (no vesting/locking)
- Automatic distribution of unlocked tokens during initialization
- Configurable vesting duration and logarithmic coefficient

### 💰 Token Allocation
- Configurable allocation percentages for each wallet type
- Two-step process:
  1. Calculate wallet allocation from total supply
  2. Lock a percentage of that allocation, distribute the rest immediately
- All allocations and locks configurable via environment variables

### 🔥 Burn Functionality
- Anyone can burn tokens from their wallet
- Reduces total supply permanently

### 📈 Vesting Claims
- Beneficiaries can claim vested tokens based on elapsed time
- Logarithmic calculation ensures gradual unlock
- Prevents double-claiming with tracked release amounts

### 🔐 Security
- Token cannot be minted after creation
- Ownership can be renounced after deployment
- All configurations set before launch via environment variables

## Prerequisites

- Node.js (v16 or higher)
- Rust (latest stable)
- Solana CLI (v1.18 or higher)
- Anchor Framework (v0.29.0)

## Installation

1. Install Solana CLI:
```bash
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
```

2. Install Anchor:
```bash
cargo install --git https://github.com/coral-xyz/anchor avm --locked --force
avm install latest
avm use latest
```

3. Install dependencies:
```bash
npm install
```

4. Generate program ID (creates keypair and updates config files):
```bash
npm run generate-program-id
```

This will:
- Generate a program keypair at `target/deploy/token-keypair.json`
- Extract the program ID (public key)
- Update `Anchor.toml` with the program ID
- Update `programs/token/src/lib.rs` with the program ID in `declare_id!()`

5. Build the program:
```bash
anchor build
```

## Configuration

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Update `.env` with your configuration:
   - Network (devnet/mainnet-beta)
   - Wallet path
   - Token details (name, symbol, decimals)
   - Allocation percentages for Marketing, Development, Staking, Airdrops (Public is calculated as remainder)
   - Lock percentages for each wallet
   - Vesting duration and logarithmic coefficient
   - Wallet addresses (marketing, team, staking, airdrop, public)

### Required Wallet Addresses

You need to provide token account addresses for:
- `MARKETING_WALLET` - Receives marketing allocation (with vesting if locked)
- `TEAM_WALLET` - Receives development/team allocation (with vesting if locked)
- `STAKING_WALLET` - Receives staking allocation (with vesting if locked)
- `AIRDROP_WALLET` - Receives airdrop allocation (with vesting if locked)
- `PUBLIC_WALLET` - Receives public allocation immediately (no vesting/locking, optional, can be set to 0%)

Note: These should be associated token accounts (ATAs) for the token mint. The public wallet always receives its full allocation immediately without any vesting or locking mechanism.

## Deployment

### Step 1: Create Deployment Wallet

Use the wallet generator in `../test_wallet`:
```bash
cd ../test_wallet
npm install
npm run create-wallet
```

Copy the generated `wallet_credentials.json` to the token folder or update `WALLET_PATH` in `.env`.

### Step 2: Fund Your Wallet

For devnet:
```bash
solana airdrop 2 <YOUR_WALLET_PUBKEY> --url devnet
```

For mainnet, transfer SOL to your wallet.

### Step 3: Generate Program ID

Before building, you need to generate a program keypair:

```bash
npm run generate-program-id
```

This creates the program keypair and automatically updates:
- `Anchor.toml` with the program ID for all networks
- `programs/token/src/lib.rs` with the program ID in `declare_id!()`

### Step 4: Build the Program

```bash
anchor build
```

This will generate the program binary and IDL.

### Step 5: Deploy to Testnet (Devnet)

```bash
npm run deploy:devnet
```

Or manually:
```bash
anchor deploy --provider.cluster devnet
```

### Step 6: Deploy to Mainnet

⚠️ **WARNING**: Only deploy to mainnet after thorough testing!

```bash
npm run deploy:mainnet
```

Or manually:
```bash
anchor deploy --provider.cluster mainnet-beta
```

### Step 7: Initialize the Token

After deployment, initialize the token with your configuration:

```bash
npm run initialize
```

This will:
- Create the token mint
- Initialize the token state with your configuration
- Calculate allocations for each wallet
- Lock specified percentages and distribute unlocked tokens
- Set up vesting schedules for locked tokens

### Step 7: Renounce Ownership

After initialization and verification, renounce ownership to make the token fully decentralized:

```bash
node scripts/renounce_ownership.js
```

## Usage

### Claim Vested Tokens

Beneficiaries can claim their vested tokens as they unlock:

```javascript
await program.methods
  .claim()
  .accounts({
    vesting: vestingPda,
    sender: beneficiary.publicKey,
    escrowWallet: escrowTokenAccount,
    beneficiaryAta: beneficiaryTokenAccount,
    tokenProgram: TOKEN_PROGRAM_ID,
    clock: SYSVAR_CLOCK_PUBKEY,
  })
  .rpc();
```

### Burn Tokens

Anyone can burn tokens:
```javascript
await program.methods
  .burnTokens(new BN(amount))
  .accounts({
    mint: mintPubkey,
    from: userTokenAccount,
    authority: userWallet.publicKey,
  })
  .rpc();
```


## Testing

Run tests:
```bash
anchor test
```

Or with custom test:
```bash
npm test
```

## Project Structure

```
token/
├── programs/
│   └── token/
│       └── src/
│           └── lib.rs          # Main program logic
├── scripts/
│   ├── deploy.js               # Deployment script
│   └── initialize.js           # Token initialization
├── tests/                      # Test files
├── Anchor.toml                 # Anchor configuration
├── Cargo.toml                  # Rust dependencies
├── package.json                # Node.js dependencies
└── README.md                   # This file
```

## Important Notes

1. **Environment Variables**: All tokenomics must be configured in `.env` before deployment. Changes after deployment require program upgrade.

2. **Ownership Renunciation**: After deployment and verification, renounce ownership to make the token fully decentralized and immutable.

3. **Vesting**: Vesting uses logarithmic unlock schedules. Tokens gradually unlock over the vesting duration based on elapsed time. **Note**: The public wallet is exempt from vesting and always receives its full allocation immediately.

4. **Token Allocation**: 
   - Allocation percentages determine how much of total supply goes to Marketing, Development, Staking, and Airdrops wallets
   - Public wallet allocation is automatically calculated as remainder (100% - sum of other allocations)
   - Lock percentages determine how much of each wallet's allocation is locked (Marketing, Development, Staking, Airdrops only)
   - Public wallet has no locking mechanism - it always receives 100% of its allocation immediately
   - Remaining tokens (after lock percentage) are distributed immediately to wallets during initialization

5. **LP Compatibility**: This token uses standard SPL token transfers and is compatible with Solana DEXs and LP providers.

6. **Security**: 
   - Never commit `.env` or `wallet_credentials.json` to version control
   - Keep private keys secure
   - Test thoroughly on devnet before mainnet deployment

## Troubleshooting

### Build Errors
- Ensure Rust and Anchor are properly installed
- Run `anchor clean` and rebuild

### Deployment Errors
- Check wallet has sufficient SOL
- Verify network connection
- Ensure program ID matches in all config files

### Initialization Errors
- Verify all environment variables are set
- Check wallet addresses are valid Solana public keys
- Ensure wallet has sufficient SOL for transaction fees

## Support

For issues or questions, please check:
- Solana Documentation: https://docs.solana.com/
- Anchor Documentation: https://www.anchor-lang.com/
- Solana Cookbook: https://solanacookbook.com/

## License

MIT

