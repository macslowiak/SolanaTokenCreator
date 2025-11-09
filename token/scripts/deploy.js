const anchor = require('@coral-xyz/anchor');
const { Connection, Keypair, PublicKey } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const NETWORK = process.argv[2] || process.env.NETWORK || 'devnet';

async function deploy() {
  try {
    console.log(`🚀 Deploying to ${NETWORK}...`);
    
    // Load wallet
    const walletPath = process.env.WALLET_PATH || path.join(__dirname, '../wallet_credentials.json');
    if (!fs.existsSync(walletPath)) {
      throw new Error(`Wallet file not found at ${walletPath}. Please create a wallet first.`);
    }
    
    const walletData = JSON.parse(fs.readFileSync(walletPath, 'utf8'));
    // Support both new format (with master) and old format (direct secretKey)
    const secretKey = Uint8Array.from(walletData.master?.secretKey || walletData.secretKey);
    const wallet = Keypair.fromSecretKey(secretKey);
    
    console.log(`📝 Using wallet: ${wallet.publicKey.toString()}`);
    
    // Set up connection
    let connection;
    if (NETWORK === 'mainnet-beta' || NETWORK === 'mainnet') {
      connection = new Connection('https://api.mainnet-beta.solana.com', 'confirmed');
    } else if (NETWORK === 'devnet') {
      connection = new Connection('https://api.devnet.solana.com', 'confirmed');
    } else {
      connection = new Connection('http://localhost:8899', 'confirmed');
    }
    
    // Check balance
    const balance = await connection.getBalance(wallet.publicKey);
    console.log(`💰 Wallet balance: ${balance / anchor.web3.LAMPORTS_PER_SOL} SOL`);
    
    if (balance < 0.1 * anchor.web3.LAMPORTS_PER_SOL) {
      console.warn('⚠️  Warning: Low balance. You may need more SOL for deployment.');
    }
    
    // Load program
    const programId = new PublicKey(process.env.PROGRAM_ID || 'Token1111111111111111111111111111111111111111');
    const programPath = path.join(__dirname, '../target/deploy/token.so');
    
    if (!fs.existsSync(programPath)) {
      throw new Error('Program not built. Run "anchor build" first.');
    }
    
    console.log('📦 Deploying program...');
    
    // Use Solana CLI directly with keypair files
    const { execSync } = require('child_process');
    
    // Save wallet keypair for Solana CLI (payer keypair)
    const walletKeypairPath = path.join(__dirname, '../target/deploy/wallet-keypair.json');
    fs.writeFileSync(walletKeypairPath, JSON.stringify(Array.from(wallet.secretKey)));
    
    try {
      const programKeypairPath = path.join(__dirname, '../target/deploy/token-keypair.json');
      const urlFlag = NETWORK === 'mainnet-beta' || NETWORK === 'mainnet'
        ? '--url mainnet-beta'
        : NETWORK === 'devnet'
        ? '--url devnet'
        : '--url localhost';
      
      console.log('📝 Deploying using Solana CLI...');
      console.log(`   Program: ${programPath}`);
      console.log(`   Program ID: ${programKeypairPath}`);
      console.log(`   Payer: ${walletKeypairPath}`);
      
      execSync(
        `solana program deploy ${programPath} --program-id ${programKeypairPath} --keypair ${walletKeypairPath} ${urlFlag}`,
        {
          cwd: path.join(__dirname, '..'),
          stdio: 'inherit'
        }
      );
      
      console.log(`✅ Program deployed!`);
      console.log(`🔑 Program ID: ${programId.toString()}`);
    } finally {
      // Clean up wallet keypair file
      if (fs.existsSync(walletKeypairPath)) {
        fs.unlinkSync(walletKeypairPath);
      }
    }
    
    // Update .env with program ID
    const envPath = path.join(__dirname, '../.env');
    if (fs.existsSync(envPath)) {
      let envContent = fs.readFileSync(envPath, 'utf8');
      if (!envContent.includes('PROGRAM_ID=')) {
        envContent += `\nPROGRAM_ID=${programId.toString()}\n`;
      } else {
        envContent = envContent.replace(
          /PROGRAM_ID=.*/,
          `PROGRAM_ID=${programId.toString()}`
        );
      }
      fs.writeFileSync(envPath, envContent);
    }
    
    console.log('\n✨ Deployment complete!');
    console.log('📝 Next steps:');
    console.log('   1. Run "npm run initialize" to initialize the token');
    
  } catch (error) {
    console.error('❌ Deployment failed:', error.message);
    process.exit(1);
  }
}

deploy();

