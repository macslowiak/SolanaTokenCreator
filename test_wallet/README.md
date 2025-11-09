# Test Wallet Generator

This folder contains a script to generate a Solana wallet for deploying the token contract.

## Important: Network Information

**Solana wallets work on ALL networks** (devnet, testnet, mainnet). The same wallet can be used on any Solana network. The network is specified when you **use** the wallet (in deployment scripts, transaction signing, etc.), not during wallet creation.

**How it works**: A Solana wallet is just a cryptographic keypair (public + private key). The **same keypair** works on **all networks** because they all use the same cryptographic standards. However, each network maintains **separate state** - so your wallet address will have different balances on devnet, testnet, and mainnet.

📖 **For a detailed explanation, see [NETWORK_EXPLANATION.md](./NETWORK_EXPLANATION.md)**

- **Devnet**: For testing and development (free SOL available via airdrop)
  - Endpoint: `https://api.devnet.solana.com`
- **Testnet**: For testing (free SOL available via airdrop)
  - Endpoint: `https://api.testnet.solana.com`
  - Note: May have intermittent interruptions
- **Mainnet**: Production network (requires real SOL)
  - Endpoint: `https://api.mainnet-beta.solana.com`

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment (optional):
```bash
cp env.example .env
```

Edit `.env` to set your preferred network and endpoints. The default network is `devnet`.

**Important**: The wallet itself is network-agnostic (works on all networks). The `NETWORK` setting in `.env` is only used for:
- Determining which network to request airdrop from (if airdrop is enabled)
- The script will show which network it's configured to use when you create the wallet

## Usage

Run the script to create a new wallet:
```bash
npm run create-wallet
```

This will:
- Generate a new Solana keypair (works on all networks - network-agnostic)
- Save the credentials to `wallet_credentials.json`
- Display the public key
- Show which network is configured (from `.env` or default: `devnet`)
- **Optionally request SOL airdrop** from the configured network (devnet/testnet only, if enabled in `.env`)

**How network selection works:**
- The wallet creation itself doesn't require a network (just generates keys)
- The `NETWORK` value in `.env` determines which network to use for airdrop requests
- If no `.env` file exists or `NETWORK` is not set, it defaults to `devnet`
- The script will display which network it's using when you run it

## Security Warning

⚠️ **IMPORTANT**: The `wallet_credentials.json` file contains sensitive private key information. 
- Never commit this file to version control
- Keep this file secure and private
- Use this wallet only for testing or with funds you're willing to lose

## File Structure

- `create_wallet.js` - Main script to generate wallet
- `env.example` - Example environment configuration file
- `.env` - Your environment configuration (create from env.example, not in git)
- `wallet_credentials.json` - Generated wallet credentials (created after running script)
- `package.json` - Dependencies and scripts

## Using the Wallet

After generating the wallet, you can use the credentials in the token deployment scripts. The public key and secret key will be stored in JSON format that can be easily imported into your deployment configuration.

### Network Selection

When deploying or using the wallet, specify the network in your deployment scripts:
- **Devnet**: `npm run deploy:devnet` or set `NETWORK=devnet` in `.env`
- **Testnet**: Set `NETWORK=testnet` in `.env`
- **Mainnet**: `npm run deploy:mainnet` or set `NETWORK=mainnet-beta` in `.env`

The same wallet credentials work for all networks, but balances and transactions are separate on each network.

### Network Endpoints

The `.env` file contains all Solana network endpoints:

- **Mainnet**: `https://api.mainnet-beta.solana.com` - Production environment (requires SOL for transactions)
- **Devnet**: `https://api.devnet.solana.com` - Public testing and development (free SOL airdrop available)
- **Testnet**: `https://api.testnet.solana.com` - Validation and load testing (may have intermittent interruptions)

These endpoints are configured in the `.env` file and can be used by scripts that need to connect to the Solana network.

### Automatic Airdrop

The wallet creation script can automatically request SOL airdrop from devnet or testnet after creating the wallet. This is useful for testing purposes.

To enable automatic airdrop:

1. Set `REQUEST_AIRDROP=true` in your `.env` file
2. Set `AIRDROP_AMOUNT=2` (or your desired amount in SOL)
3. Set `NETWORK=devnet` or `NETWORK=testnet` (airdrop only works on test networks)

**Note**: 
- Airdrop is only available on devnet and testnet (not mainnet)
- The default airdrop amount is 2 SOL
- If airdrop fails, you'll see instructions for manual airdrop
- Airdrop requests may take a few seconds to confirm

Example `.env` configuration for devnet:
```env
NETWORK=devnet
REQUEST_AIRDROP=true
AIRDROP_AMOUNT=2
```

Example `.env` configuration for testnet:
```env
NETWORK=testnet
REQUEST_AIRDROP=true
AIRDROP_AMOUNT=2
```

If you prefer to request airdrop manually later:
```bash
# For devnet
solana airdrop 2 <YOUR_WALLET_PUBKEY> --url devnet

# For testnet
solana airdrop 2 <YOUR_WALLET_PUBKEY> --url testnet
```

