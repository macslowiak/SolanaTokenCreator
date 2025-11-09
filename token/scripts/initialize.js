const anchor = require('@coral-xyz/anchor');
const { Connection, Keypair, PublicKey, SystemProgram } = require('@solana/web3.js');
const { 
  TOKEN_PROGRAM_ID, 
  MINT_SIZE, 
  createInitializeMintInstruction, 
  getMinimumBalanceForRentExemptMint,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
  getAccount
} = require('@solana/spl-token');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const NETWORK = process.env.NETWORK || 'devnet';

async function initialize() {
  try {
    console.log(`🔧 Initializing token on ${NETWORK}...`);
    
    // Validate environment variables
    const requiredEnvVars = [
      'TOKEN_NAME',
      'TOKEN_SYMBOL',
      'MARKETING_WALLET',
      'TEAM_WALLET',
      'STAKING_WALLET',
      'AIRDROP_WALLET',
      'PUBLIC_WALLET',
    ];
    
    const missing = requiredEnvVars.filter(v => !process.env[v]);
    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
    
    // Get total supply (required for initialization)
    const totalSupply = parseInt(process.env.TOTAL_SUPPLY || '1000000000'); // Default 1B tokens
    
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
    const programId = new PublicKey(process.env.PROGRAM_ID || 'Token1111111111111111111111111111111111111111');
    const idl = JSON.parse(fs.readFileSync(path.join(__dirname, '../target/idl/token.json'), 'utf8'));
    const program = new anchor.Program(idl, programId, provider);
    
    // Create mint
    console.log('📝 Creating token mint...');
    const mintKeypair = Keypair.generate();
    const mintRent = await getMinimumBalanceForRentExemptMint(connection);
    
    const mintTx = new anchor.web3.Transaction().add(
      SystemProgram.createAccount({
        fromPubkey: wallet.publicKey,
        newAccountPubkey: mintKeypair.publicKey,
        space: MINT_SIZE,
        lamports: mintRent,
        programId: TOKEN_PROGRAM_ID,
      }),
      createInitializeMintInstruction(
        mintKeypair.publicKey,
        parseInt(process.env.TOKEN_DECIMALS || '9'),
        wallet.publicKey,
        null // Set to null to make it non-mintable after initial supply
      )
    );
    
    await anchor.web3.sendAndConfirmTransaction(connection, mintTx, [wallet, mintKeypair]);
    console.log(`✅ Mint created: ${mintKeypair.publicKey.toString()}`);
    
    const decimals = parseInt(process.env.TOKEN_DECIMALS || '9');
    const totalSupplyWithDecimals = totalSupply * Math.pow(10, decimals);
    
    // Create source token account (authority's token account to hold initial supply)
    console.log('📝 Creating source token account...');
    const sourceTokenAccount = await getAssociatedTokenAddress(
      mintKeypair.publicKey,
      wallet.publicKey
    );
    
    // Check if source token account exists, create if not
    try {
      await getAccount(connection, sourceTokenAccount);
      console.log('✅ Source token account already exists');
    } catch (e) {
      const createSourceTx = new anchor.web3.Transaction().add(
        createAssociatedTokenAccountInstruction(
          wallet.publicKey,
          sourceTokenAccount,
          wallet.publicKey,
          mintKeypair.publicKey
        )
      );
      await anchor.web3.sendAndConfirmTransaction(connection, createSourceTx, [wallet]);
      console.log('✅ Source token account created');
    }
    
    // Mint initial supply to source account
    console.log(`📝 Minting ${totalSupply} tokens (${totalSupplyWithDecimals} with decimals)...`);
    const mintToTx = new anchor.web3.Transaction().add(
      createMintToInstruction(
        mintKeypair.publicKey,
        sourceTokenAccount,
        wallet.publicKey,
        totalSupplyWithDecimals
      )
    );
    await anchor.web3.sendAndConfirmTransaction(connection, mintToTx, [wallet]);
    console.log('✅ Initial supply minted to source account');
    
    // Get or create token accounts for all wallets
    console.log('📝 Setting up wallet token accounts...');
    const marketingWalletPubkey = new PublicKey(process.env.MARKETING_WALLET);
    const teamWalletPubkey = new PublicKey(process.env.TEAM_WALLET);
    const stakingWalletPubkey = new PublicKey(process.env.STAKING_WALLET);
    const airdropWalletPubkey = new PublicKey(process.env.AIRDROP_WALLET);
    const publicWalletPubkey = new PublicKey(process.env.PUBLIC_WALLET);
    
    // Get associated token accounts
    const marketingTokenAccount = await getAssociatedTokenAddress(
      mintKeypair.publicKey,
      marketingWalletPubkey
    );
    const teamTokenAccount = await getAssociatedTokenAddress(
      mintKeypair.publicKey,
      teamWalletPubkey
    );
    const stakingTokenAccount = await getAssociatedTokenAddress(
      mintKeypair.publicKey,
      stakingWalletPubkey
    );
    const airdropTokenAccount = await getAssociatedTokenAddress(
      mintKeypair.publicKey,
      airdropWalletPubkey
    );
    const publicTokenAccount = await getAssociatedTokenAddress(
      mintKeypair.publicKey,
      publicWalletPubkey
    );
    
    // Create token accounts if they don't exist
    const tokenAccounts = [
      { pubkey: marketingWalletPubkey, ata: marketingTokenAccount, name: 'Marketing' },
      { pubkey: teamWalletPubkey, ata: teamTokenAccount, name: 'Team' },
      { pubkey: stakingWalletPubkey, ata: stakingTokenAccount, name: 'Staking' },
      { pubkey: airdropWalletPubkey, ata: airdropTokenAccount, name: 'Airdrop' },
      { pubkey: publicWalletPubkey, ata: publicTokenAccount, name: 'Public' },
    ];
    
    const createAccountIxs = [];
    for (const { pubkey, ata, name } of tokenAccounts) {
      try {
        await getAccount(connection, ata);
        console.log(`✅ ${name} token account already exists`);
      } catch (e) {
        createAccountIxs.push(
          createAssociatedTokenAccountInstruction(
            wallet.publicKey,
            ata,
            pubkey,
            mintKeypair.publicKey
          )
        );
      }
    }
    
    if (createAccountIxs.length > 0) {
      const createAccountsTx = new anchor.web3.Transaction().add(...createAccountIxs);
      await anchor.web3.sendAndConfirmTransaction(connection, createAccountsTx, [wallet]);
      console.log(`✅ Created ${createAccountIxs.length} token account(s)`);
    }
    
    // Calculate public wallet allocation as remainder
    const allocationPercentageMarketing = parseInt(process.env.ALLOCATION_PERCENTAGE_MARKETING || '20');
    const allocationPercentageDevelopment = parseInt(process.env.ALLOCATION_PERCENTAGE_DEVELOPMENT || '15');
    const allocationPercentageStaking = parseInt(process.env.ALLOCATION_PERCENTAGE_STAKING || '25');
    const allocationPercentageAirdrops = parseInt(process.env.ALLOCATION_PERCENTAGE_AIRDROPS || '10');
    
    const totalAllocation = allocationPercentageMarketing + allocationPercentageDevelopment + 
                           allocationPercentageStaking + allocationPercentageAirdrops;
    
    if (totalAllocation > 100) {
      throw new Error(`Total allocation percentage (${totalAllocation}%) exceeds 100%. Public wallet allocation is calculated as remainder.`);
    }
    
    const allocationPercentagePublic = 100 - totalAllocation;
    
    console.log(`📊 Allocation breakdown:`);
    console.log(`   Marketing: ${allocationPercentageMarketing}%`);
    console.log(`   Development: ${allocationPercentageDevelopment}%`);
    console.log(`   Staking: ${allocationPercentageStaking}%`);
    console.log(`   Airdrops: ${allocationPercentageAirdrops}%`);
    console.log(`   Public: ${allocationPercentagePublic}% (calculated as remainder)`);
    
    // Prepare token config
    const tokenConfig = {
      allocationPercentageMarketing,
      allocationPercentageDevelopment,
      allocationPercentageStaking,
      allocationPercentageAirdrops,
      // Note: allocationPercentagePublic is not in config, calculated in program as remainder
      lockPercentageMarketing: parseInt(process.env.LOCK_PERCENTAGE_MARKETING || '50'),
      lockPercentageDevelopment: parseInt(process.env.LOCK_PERCENTAGE_DEVELOPMENT || '60'),
      lockPercentageStaking: parseInt(process.env.LOCK_PERCENTAGE_STAKING || '0'),
      lockPercentageAirdrops: parseInt(process.env.LOCK_PERCENTAGE_AIRDROPS || '40'),
      // Note: Public wallet has no locking - always receives full allocation immediately
      vestingDuration: new anchor.BN(parseInt(process.env.VESTING_DURATION || '365')),
      logarithmicCoefficient: new anchor.BN(parseInt(process.env.LOGARITHMIC_COEFFICIENT || '15')),
    };
    
    // Create state PDA
    const [statePda] = await PublicKey.findProgramAddress(
      [Buffer.from('token_state')],
      program.programId
    );
    
    console.log('📝 Initializing token state...');
    
    // Initialize program
    const tx = await program.methods
      .initialize(tokenConfig, new anchor.BN(totalSupply))
      .accounts({
        state: statePda,
        authority: wallet.publicKey,
        mint: mintKeypair.publicKey,
        stakingWallet: stakingWalletPubkey,
        marketingWallet: marketingTokenAccount,
        teamWallet: teamTokenAccount,
        airdropWallet: airdropTokenAccount,
        publicWallet: publicTokenAccount,
        sourceWallet: sourceTokenAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
        clock: anchor.web3.SYSVAR_CLOCK_PUBKEY,
      })
      .rpc();
    
    console.log(`✅ Token initialized!`);
    console.log(`📋 Transaction: ${tx}`);
    console.log(`🔑 Mint: ${mintKeypair.publicKey.toString()}`);
    console.log(`📊 State PDA: ${statePda.toString()}`);
    console.log(`\n📦 Token Accounts:`);
    console.log(`   Marketing: ${marketingTokenAccount.toString()}`);
    console.log(`   Team: ${teamTokenAccount.toString()}`);
    console.log(`   Staking: ${stakingTokenAccount.toString()}`);
    console.log(`   Airdrop: ${airdropTokenAccount.toString()}`);
    console.log(`   Public: ${publicTokenAccount.toString()}`);
    console.log(`   Source: ${sourceTokenAccount.toString()}`);
    
    // Save mint keypair for future use
    const mintData = {
      publicKey: mintKeypair.publicKey.toString(),
      secretKey: Array.from(mintKeypair.secretKey),
    };
    fs.writeFileSync(
      path.join(__dirname, '../mint_keypair.json'),
      JSON.stringify(mintData, null, 2)
    );
    console.log('\n💾 Mint keypair saved to mint_keypair.json');
    
    console.log('\n✨ Initialization complete!');
    console.log('📝 Summary:');
    console.log(`   - Total supply: ${totalSupply} tokens`);
    console.log(`   - Allocations calculated and locked tokens set up`);
    console.log(`   - Unlocked tokens distributed to wallets`);
    console.log('⚠️  Remember to:');
    console.log('   1. Verify token distribution on Solana Explorer');
    console.log('   2. Test vesting claim functionality');
    console.log('   3. Renounce ownership after verification');
    console.log('   4. Keep mint_keypair.json secure');
    
  } catch (error) {
    console.error('❌ Initialization failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

initialize();

