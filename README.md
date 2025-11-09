# Hype Project

A comprehensive Solana token project with advanced features including tokenomics, governance, and staking.

## Project Structure

```
HypeProject-1/
├── token/              # Solana token contract (Anchor program)
├── web_app/            # Web application (Frontend + Backend)
└── test_wallet/        # Wallet generation utilities
```

## Quick Start

### 1. Generate Wallet

```bash
cd test_wallet
npm install
npm run create-wallet
```

This creates a Solana wallet for deploying the token contract.

### 2. Deploy Token

```bash
cd token
npm install
cp env.example .env
# Edit .env with your configuration
anchor build
npm run deploy:devnet
npm run initialize
```

See `token/README.md` and `token/DEPLOYMENT_GUIDE.md` for detailed instructions.

### 3. Build Web App

The web app will be developed after token deployment. See `web_app/README.md` and `web_app/FEATURES.md` for planned features.

## Token Features

✅ **Configurable Tokenomics**
- Buy fees: 4% (1% marketing, 1% team, 2% staking)
- Sell fees: 8% (4% staking, 1% marketing, 2% airdrop, 1% team)
- All fees configurable via environment variables

✅ **Lock Supply Mechanism**
- Configurable lock periods for different allocations
- Supports: Marketing, Development, Staking, Airdrops, Public

✅ **Burn Functionality**
- Anyone can burn tokens from their wallet
- Permanently reduces supply

✅ **Governance System**
- Token holders can vote on proposals
- Minimum token threshold for voting
- Only dev wallet can create proposals

✅ **Staking**
- Stake tokens from staking pool
- Admin can update APR (cannot withdraw)
- Anyone can add tokens to pool
- No fees on stake/unstake

✅ **Security**
- Cannot mint additional tokens after creation
- Ownership can be renounced
- All configurations set before launch

## Documentation

- **Token Contract**: `token/README.md`
- **Deployment Guide**: `token/DEPLOYMENT_GUIDE.md`
- **Web App Features**: `web_app/FEATURES.md`
- **Wallet Generator**: `test_wallet/README.md`

## Security Notes

⚠️ **IMPORTANT**:
- Never commit `.env` files or wallet credentials
- Test thoroughly on devnet before mainnet deployment
- Keep all private keys secure
- Verify all configurations before deployment

## Technology Stack

- **Blockchain**: Solana
- **Smart Contracts**: Anchor Framework (Rust)
- **Web App**: Node.js + JavaScript (to be implemented)
- **Wallet**: Solana Web3.js

## License

MIT

## Support

For deployment issues, refer to:
- Solana Documentation: https://docs.solana.com/
- Anchor Documentation: https://www.anchor-lang.com/
- Solana Cookbook: https://solanacookbook.com/

