# Project

A comprehensive Solana token project with advanced features including tokenomics and vesting.

## Project Structure

```
Project/
├── token/              # Solana token contract (Anchor program)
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

## Token Features

✅ **Token Vesting**
- Logarithmic unlock schedules for gradual token release
- Configurable allocation percentages for each wallet type
- Lock percentages applied to each wallet's allocation
- Supports vesting for: Marketing, Development, and Airdrops wallets
- Public wallet receives full allocation immediately (no vesting/locking)

✅ **Token Allocation**
- Configurable allocation percentages for each wallet type
- Two-step process: Calculate allocation, then lock a percentage
- All allocations and locks configurable via environment variables

✅ **Burn Functionality**
- Anyone can burn tokens from their wallet
- Permanently reduces supply

✅ **Security**
- Cannot mint additional tokens after creation
- Ownership can be renounced
- All configurations set before launch

## Documentation

- **Token Contract**: `token/README.md`
- **Deployment Guide**: `token/DEPLOYMENT_GUIDE.md`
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
- **Wallet**: Solana Web3.js

## License

MIT

## Support

For deployment issues, refer to:
- Solana Documentation: https://docs.solana.com/
- Anchor Documentation: https://www.anchor-lang.com/
- Solana Cookbook: https://solanacookbook.com/

