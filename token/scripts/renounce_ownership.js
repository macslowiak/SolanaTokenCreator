const anchor = require('@coral-xyz/anchor');
const { Connection, Keypair, PublicKey } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const NETWORK = process.env.NETWORK || 'devnet';

async function renounceOwnership() {
  try {
    console.log(`🔐 Renouncing ownership on ${NETWORK}...`);
    console.log('⚠️  WARNING: This action is IRREVERSIBLE!');
    console.log('⚠️  Make sure you have verified everything before proceeding.\n');
    
    // Load wallet
    const walletPath = process.env.WALLET_PATH || path.join(__dirname, '../wallet_credentials.json');
    if (!fs.existsSync(walletPath)) {
      throw new Error(`Wallet file not found at ${walletPath}`);
    }
    
    const walletData = JSON.parse(fs.readFileSync(walletPath, 'utf8'));
    // Support both new format (with master) and old format (direct secretKey)
    const secretKey = Uint8Array.from(walletData.master?.secretKey || walletData.secretKey);
    const wallet = Keypair.fromSecretKey(secretKey);
    
    // Set up connection
    let connection;
    if (NETWORK === 'mainnet-beta' || NETWORK === 'mainnet') {
      connection = new Connection('https://api.mainnet-beta.solana.com', 'confirmed');
    } else if (NETWORK === 'devnet') {
      connection = new Connection('https://api.devnet.solana.com', 'confirmed');
    } else {
      connection = new Connection('http://localhost:8899', 'confirmed');
    }
    
    const provider = new anchor.AnchorProvider(
      connection,
      new anchor.Wallet(wallet),
      { commitment: 'confirmed' }
    );
    anchor.setProvider(provider);
    
    // Load program
    const programId = new PublicKey(process.env.PROGRAM_ID);
    if (!programId) {
      throw new Error('PROGRAM_ID not set in .env');
    }
    
    const idl = JSON.parse(fs.readFileSync(path.join(__dirname, '../target/idl/token.json'), 'utf8'));
    const program = new anchor.Program(idl, programId, provider);
    
    // Get state PDA
    const [statePda] = await PublicKey.findProgramAddress(
      [Buffer.from('token_state')],
      program.programId
    );
    
    console.log(`📊 State PDA: ${statePda.toString()}`);
    console.log(`🔑 Authority: ${wallet.publicKey.toString()}\n`);
    
    // Renounce ownership
    console.log('🚀 Renouncing ownership...');
    const tx = await program.methods
      .renounceOwnership()
      .accounts({
        state: statePda,
        authority: wallet.publicKey,
      })
      .rpc();
    
    console.log(`✅ Ownership renounced!`);
    console.log(`📋 Transaction: ${tx}`);
    console.log('\n✨ Token is now fully decentralized and immutable!');
    
  } catch (error) {
    console.error('❌ Failed to renounce ownership:', error.message);
    console.error(error);
    process.exit(1);
  }
}

renounceOwnership();

