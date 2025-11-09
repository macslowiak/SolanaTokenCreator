const { Keypair, Connection, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

/**
 * Creates a master Solana wallet and all required token wallets
 * 
 * Creates:
 * - Master wallet (for deployment, main operations, and governance)
 * - MARKETING_WALLET
 * - TEAM_WALLET
 * - STAKING_WALLET (also used for staking admin operations)
 * - AIRDROP_WALLET
 * - PUBLIC_WALLET
 * 
 * HOW SOLANA WALLETS WORK ACROSS NETWORKS:
 * ========================================
 * A Solana wallet is just a cryptographic keypair (public + private key).
 * The SAME keypair works on ALL Solana networks (devnet, testnet, mainnet).
 * 
 * Key points:
 * - One keypair = One wallet address on ALL networks
 * - Same address, but SEPARATE balances on each network
 * - Devnet balance ≠ Testnet balance ≠ Mainnet balance
 * - Networks are completely independent blockchains
 * 
 * The network is specified when you USE the wallet (deployment, transactions),
 * not during wallet creation. The wallet creation just generates keys.
 * 
 * Optionally requests an airdrop from devnet/testnet if enabled in .env
 */
async function createWallet() {
  try {
    console.log('🔐 Creating master wallet and all required token wallets...\n');
    
    // Generate master wallet (for deployment and main operations)
    const masterKeypair = Keypair.generate();
    const masterPublicKey = masterKeypair.publicKey.toString();
    const masterSecretKey = Array.from(masterKeypair.secretKey);
    
    // Generate all required wallets
    const marketingKeypair = Keypair.generate();
    const teamKeypair = Keypair.generate();
    const stakingKeypair = Keypair.generate();
    const airdropKeypair = Keypair.generate();
    const publicKeypair = Keypair.generate();
    
    const wallets = {
      master: {
        name: 'Master Wallet',
        description: 'Main deployment wallet for token operations and governance',
        publicKey: masterPublicKey,
        secretKey: masterSecretKey
      },
      marketing: {
        name: 'Marketing Wallet',
        description: 'Receives marketing allocation',
        publicKey: marketingKeypair.publicKey.toString(),
        secretKey: Array.from(marketingKeypair.secretKey)
      },
      team: {
        name: 'Team Wallet',
        description: 'Receives development/team allocation',
        publicKey: teamKeypair.publicKey.toString(),
        secretKey: Array.from(teamKeypair.secretKey)
      },
      staking: {
        name: 'Staking Wallet',
        description: 'Receives staking allocation',
        publicKey: stakingKeypair.publicKey.toString(),
        secretKey: Array.from(stakingKeypair.secretKey)
      },
      airdrop: {
        name: 'Airdrop Wallet',
        description: 'Receives airdrop allocation',
        publicKey: airdropKeypair.publicKey.toString(),
        secretKey: Array.from(airdropKeypair.secretKey)
      },
      public: {
        name: 'Public Wallet',
        description: 'Receives public allocation',
        publicKey: publicKeypair.publicKey.toString(),
        secretKey: Array.from(publicKeypair.secretKey)
      }
    };
    
    // Create wallet data object with all wallets
    const walletData = {
      master: {
        publicKey: wallets.master.publicKey,
        secretKey: wallets.master.secretKey,
        name: wallets.master.name,
        description: wallets.master.description
      },
      wallets: {
        MARKETING_WALLET: {
          publicKey: wallets.marketing.publicKey,
          secretKey: wallets.marketing.secretKey,
          name: wallets.marketing.name,
          description: wallets.marketing.description
        },
        TEAM_WALLET: {
          publicKey: wallets.team.publicKey,
          secretKey: wallets.team.secretKey,
          name: wallets.team.name,
          description: wallets.team.description
        },
        STAKING_WALLET: {
          publicKey: wallets.staking.publicKey,
          secretKey: wallets.staking.secretKey,
          name: wallets.staking.name,
          description: wallets.staking.description
        },
      AIRDROP_WALLET: {
        publicKey: wallets.airdrop.publicKey,
        secretKey: wallets.airdrop.secretKey,
        name: wallets.airdrop.name,
        description: wallets.airdrop.description
      },
      PUBLIC_WALLET: {
        publicKey: wallets.public.publicKey,
        secretKey: wallets.public.secretKey,
        name: wallets.public.name,
        description: wallets.public.description
      }
      },
      createdAt: new Date().toISOString(),
      note: "All wallets work on all Solana networks (devnet, testnet, mainnet). Network is specified when using the wallet."
    };
    
    // Create credentials file path
    const credentialsPath = path.join(__dirname, 'wallet_credentials.json');
    
    // Save to file (overwrite existing)
    fs.writeFileSync(
      credentialsPath,
      JSON.stringify(walletData, null, 2),
      'utf8'
    );
    
    console.log('✅ All wallets created successfully!');
    console.log(`📁 Credentials saved to: ${credentialsPath}\n`);
    
    // Display all wallet addresses
    console.log('📋 Wallet Addresses:');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`🔑 Master Wallet:        ${walletData.master.publicKey} (used for deployment)`);
    console.log(`📢 Marketing Wallet:    ${walletData.wallets.MARKETING_WALLET.publicKey}`);
    console.log(`👥 Team Wallet:          ${walletData.wallets.TEAM_WALLET.publicKey}`);
    console.log(`🏦 Staking Wallet:       ${walletData.wallets.STAKING_WALLET.publicKey}`);
    console.log(`🎁 Airdrop Wallet:       ${walletData.wallets.AIRDROP_WALLET.publicKey}`);
    console.log(`🌐 Public Wallet:         ${walletData.wallets.PUBLIC_WALLET.publicKey}`);
    console.log('═══════════════════════════════════════════════════════════\n');
    
    console.log('💡 Copy these addresses to your .env file:');
    console.log(`MARKETING_WALLET=${walletData.wallets.MARKETING_WALLET.publicKey}`);
    console.log(`TEAM_WALLET=${walletData.wallets.TEAM_WALLET.publicKey}`);
    console.log(`STAKING_WALLET=${walletData.wallets.STAKING_WALLET.publicKey}`);
    console.log(`AIRDROP_WALLET=${walletData.wallets.AIRDROP_WALLET.publicKey}`);
    console.log(`PUBLIC_WALLET=${walletData.wallets.PUBLIC_WALLET.publicKey}\n`);
    
    console.log('📝 Note: All wallets work on ALL Solana networks:');
    console.log('   - Devnet (for testing)');
    console.log('   - Testnet (for testing)');
    console.log('   - Mainnet (production)');
    console.log('   The network is specified when you use the wallet, not during creation.');
    console.log('\n⚠️  WARNING: Keep this file secure and never commit it to version control!');
    
    // Show which network will be used for airdrop (if enabled)
    const network = process.env.NETWORK || 'devnet';
    const requestAirdrop = process.env.REQUEST_AIRDROP === 'true' || process.env.REQUEST_AIRDROP === '1';
    
    if (requestAirdrop) {
      console.log(`\n💡 Network configuration: ${network} (from .env file or default)`);
      console.log(`   Airdrop will be requested for master wallet from: ${network}`);
      await requestAirdropIfAvailable(masterKeypair);
    } else {
      console.log(`\n💡 Network configuration: ${network} (from .env file or default)`);
      console.log('   Airdrop is disabled. Set REQUEST_AIRDROP=true in .env to enable.');
      console.log('   You may want to fund the master wallet and other wallets manually.');
    }
    
    return walletData;
  } catch (error) {
    console.error('❌ Error creating wallets:', error.message);
    process.exit(1);
  }
}

/**
 * Requests an airdrop from devnet or testnet if available
 * Network is determined from .env file (NETWORK variable) or defaults to 'devnet'
 */
async function requestAirdropIfAvailable(keypair) {
  try {
    // Network is read from .env file (NETWORK variable)
    // If not set, defaults to 'devnet'
    const network = process.env.NETWORK || 'devnet';
    
    // Only airdrop on devnet or testnet (not mainnet)
    if (network === 'mainnet-beta' || network === 'mainnet') {
      console.log('\n⏭️  Skipping airdrop: Mainnet does not support airdrops');
      return;
    }
    
    // Get endpoint from env or use defaults
    let endpoint;
    if (network === 'devnet') {
      endpoint = process.env.DEVNET_ENDPOINT || 'https://api.devnet.solana.com';
    } else if (network === 'testnet') {
      endpoint = process.env.TESTNET_ENDPOINT || 'https://api.testnet.solana.com';
    } else {
      console.log(`\n⏭️  Skipping airdrop: Unknown network "${network}"`);
      return;
    }
    
    const airdropAmount = parseFloat(process.env.AIRDROP_AMOUNT || '2'); // Default 2 SOL
    const airdropAmountLamports = airdropAmount * LAMPORTS_PER_SOL;
    
    console.log(`\n💰 Requesting ${airdropAmount} SOL airdrop from ${network}...`);
    console.log(`   Endpoint: ${endpoint}`);
    
    const connection = new Connection(endpoint, 'confirmed');
    
    // Request airdrop
    const signature = await connection.requestAirdrop(
      keypair.publicKey,
      airdropAmountLamports
    );
    
    console.log(`   Transaction signature: ${signature}`);
    console.log(`   Waiting for confirmation...`);
    
    // Wait for confirmation
    await connection.confirmTransaction(signature, 'confirmed');
    
    // Check balance
    const balance = await connection.getBalance(keypair.publicKey);
    const balanceSOL = balance / LAMPORTS_PER_SOL;
    
    console.log(`✅ Airdrop successful!`);
    console.log(`   Balance: ${balanceSOL} SOL`);
    
  } catch (error) {
    console.error(`\n⚠️  Airdrop failed: ${error.message}`);
    console.log('   You can manually request an airdrop later using:');
    const network = process.env.NETWORK || 'devnet';
    const amount = process.env.AIRDROP_AMOUNT || '2';
    console.log(`   solana airdrop ${amount} ${keypair.publicKey.toString()} --url ${network}`);
  }
}

// Run if called directly
if (require.main === module) {
  createWallet().catch(error => {
    console.error('❌ Error:', error.message);
    process.exit(1);
  });
}

module.exports = { createWallet };

