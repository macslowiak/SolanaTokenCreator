# Deployment Guide - Token

This guide walks you through deploying the Token to Solana testnet and mainnet.

## Prerequisites Checklist

- [ ] Node.js v16+ installed
- [ ] Rust installed (`rustup install stable`)
- [ ] Solana CLI installed
- [ ] Anchor Framework installed
- [ ] Wallet created (use `../test_wallet`)
- [ ] Environment variables configured

## Step-by-Step Deployment

### 1. Initial Setup

```bash
cd token
npm install
```

### 2. Configure Environment

Copy the example environment file:
```bash
cp env.example .env
```

Edit `.env` and fill in all required values:
- Network (start with `devnet` for testing)
- Wallet path (point to your `wallet_credentials.json`)
- Token details (name, symbol, decimals)
- All wallet addresses (marketing, team, staking, airdrop, public)
- Allocation percentages for Marketing, Development, Staking, Airdrops (Public is calculated as remainder)
- Lock percentages for each wallet
- Vesting duration and logarithmic coefficient

**Note**: The master wallet (from `wallet_credentials.json`) is used for deployment and initialization. All wallet addresses should be associated token accounts (ATAs) for the token mint.

### 3. Create and Fund Wallet

If you haven't created a wallet yet:
```bash
cd ../test_wallet
npm install
npm run create-wallet
```

Copy `wallet_credentials.json` to the token folder or update `WALLET_PATH` in `.env`.

Fund your wallet:
```bash
# For devnet
solana airdrop 2 <YOUR_WALLET_PUBKEY> --url devnet

# Check balance
solana balance <YOUR_WALLET_PUBKEY> --url devnet
```

### 4. Generate Program ID

Before building, generate the program keypair and update configuration files:

```bash
npm run generate-program-id
```

This will:
- Generate a program keypair at `target/deploy/token-keypair.json`
- Extract the program ID (public key)
- Automatically update `Anchor.toml` with the program ID
- Automatically update `programs/token/src/lib.rs` with the program ID

**Note**: Keep the keypair file secure! It's needed for program upgrades.

### 5. Build the Program

```bash
anchor build
```

This will:
- Compile the Rust program
- Generate the IDL (Interface Definition Language)
- Create the program binary

**Note**: The first build may take several minutes.

### 6. Deploy to Devnet (Testing)

```bash
npm run deploy:devnet
```

Or manually:
```bash
anchor deploy --provider.cluster devnet
```

**Important**: After deployment, note the Program ID. Update `PROGRAM_ID` in your `.env` file.

### 7. Initialize the Token

After successful deployment, initialize the token:

```bash
npm run initialize
```

This script will:
- Create the token mint
- Initialize the token state with your configuration
- Calculate allocations for each wallet
- Lock specified percentages and distribute unlocked tokens immediately
- Set up vesting schedules for locked tokens (Marketing, Development, Staking, Airdrops)
- Distribute full allocation to public wallet immediately (no vesting)

**Verify**:
- Check the transaction on Solana Explorer
- Verify all configurations are correct
- Test basic operations (transfer, burn)

### 7. Test on Devnet

Before mainnet deployment, thoroughly test:
- [ ] Token transfers (standard SPL token transfers)
- [ ] Burn functionality
- [ ] Token allocation and distribution
- [ ] Vesting claim functionality (for Marketing, Development, Staking, Airdrops)
- [ ] Public wallet receives full allocation immediately (no vesting)
- [ ] Lock percentages are correctly applied (except public wallet)
- [ ] Logarithmic unlock calculations
- [ ] Ownership renunciation

### 8. Deploy to Mainnet

⚠️ **CRITICAL**: Only proceed after thorough testing on devnet!

1. Update `.env`:
   ```bash
   NETWORK=mainnet-beta
   ```

2. Fund your wallet with SOL (you'll need SOL for deployment fees)

3. Deploy:
   ```bash
   npm run deploy:mainnet
   ```

4. Initialize:
   ```bash
   npm run initialize
   ```

### 9. Renounce Ownership

After deployment and verification, renounce ownership to make the token fully decentralized:

```bash
node scripts/renounce_ownership.js
```

⚠️ **WARNING**: This is IRREVERSIBLE! Make sure:
- All configurations are correct
- Token is working as expected
- You have tested all features
- You have backups of all important data

## Verification

After deployment, verify:

1. **Program Deployment**:
   - Check program on Solana Explorer
   - Verify program ID matches your `.env`

2. **Token Mint**:
   - Verify mint address
   - Check initial supply
   - Verify mint authority (should be your wallet, then null after renounce)

3. **State Initialization**:
   - Verify state PDA
   - Check all configurations match your `.env`
   - Verify wallet allocations are correct
   - Verify locked amounts match lock percentages

4. **Token Distribution**:
   - Verify unlocked tokens were distributed to wallets
   - Check locked tokens are in vesting escrow accounts (Marketing, Development, Staking, Airdrops)
   - Verify public wallet received full allocation immediately (no vesting escrow)
   - Verify vesting schedules are configured correctly for wallets with locking

## Troubleshooting

### Build Errors

```bash
# Clean and rebuild
anchor clean
anchor build
```

### Deployment Errors

- **Insufficient funds**: Ensure wallet has enough SOL (2+ SOL recommended)
- **Network issues**: Check your internet connection
- **Program ID mismatch**: Update `PROGRAM_ID` in `.env` and `Anchor.toml`

### Initialization Errors

- **Missing env vars**: Check all required variables are set
- **Invalid wallet addresses**: Ensure all wallet addresses are valid Solana token account addresses (ATAs)
- **Insufficient balance**: Ensure wallet has SOL for transaction fees

## Post-Deployment Checklist

- [ ] Program deployed successfully
- [ ] Token initialized with correct configuration
- [ ] All wallet allocations are correct
- [ ] Lock percentages applied correctly (except public wallet)
- [ ] Unlocked tokens distributed to wallets
- [ ] Public wallet received full allocation immediately
- [ ] Vesting schedules configured (Marketing, Development, Staking, Airdrops)
- [ ] Tested all major functions (burn, claim)
- [ ] Ownership renounced (if desired)
- [ ] Documentation updated with actual addresses
- [ ] Team notified of deployment

## Security Reminders

1. **Never commit**:
   - `.env` file
   - `wallet_credentials.json`
   - `mint_keypair.json`
   - Any private keys

2. **Backup**:
   - Wallet credentials
   - Mint keypair
   - Program ID
   - All wallet addresses

3. **Verify**:
   - All addresses before deployment (must be token accounts)
   - Allocation percentages for Marketing, Development, Staking, Airdrops add up to ≤ 100%
   - Public wallet allocation is automatically calculated as remainder (100% - sum of others)
   - Lock percentages are reasonable (0-100% per wallet for Marketing, Development, Staking, Airdrops only)
   - Public wallet has no locking - it always receives full allocation immediately
   - Vesting duration is appropriate
   - Logarithmic coefficient is set correctly

## Support Resources

- Solana Docs: https://docs.solana.com/
- Anchor Docs: https://www.anchor-lang.com/
- Solana Explorer: https://explorer.solana.com/
- Solana Cookbook: https://solanacookbook.com/

## Next Steps

After successful deployment:
1. Integrate with web app
2. Set up monitoring and analytics
3. Create user documentation
4. Plan token distribution
5. Set up marketing campaigns

