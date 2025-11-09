const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Generates a program keypair and updates Anchor.toml and lib.rs with the program ID
 */
function generateProgramId() {
  try {
    console.log('🔑 Generating program keypair...\n');
    
    // Ensure target/deploy directory exists
    const deployDir = path.join(__dirname, '../target/deploy');
    if (!fs.existsSync(deployDir)) {
      fs.mkdirSync(deployDir, { recursive: true });
    }
    
    const keypairPath = path.join(deployDir, 'token-keypair.json');
    
    // Generate keypair if it doesn't exist
    if (!fs.existsSync(keypairPath)) {
      console.log('📝 Creating new program keypair...');
      execSync(`solana-keygen new --outfile ${keypairPath} --no-bip39-passphrase --force`, {
        stdio: 'inherit',
        cwd: path.join(__dirname, '..')
      });
    } else {
      console.log('✅ Program keypair already exists');
    }
    
    // Extract public key
    console.log('\n📋 Extracting program ID...');
    const publicKey = execSync(`solana-keygen pubkey ${keypairPath}`, {
      encoding: 'utf8',
      cwd: path.join(__dirname, '..')
    }).trim();
    
    console.log(`\n✅ Program ID: ${publicKey}\n`);
    
    // Update Anchor.toml
    console.log('📝 Updating Anchor.toml...');
    const anchorTomlPath = path.join(__dirname, '../Anchor.toml');
    let anchorToml = fs.readFileSync(anchorTomlPath, 'utf8');
    
    // Replace program IDs in all network sections
    anchorToml = anchorToml.replace(
      /token = ".*"/g,
      `token = "${publicKey}"`
    );
    
    fs.writeFileSync(anchorTomlPath, anchorToml);
    console.log('✅ Anchor.toml updated');
    
    // Update lib.rs
    console.log('📝 Updating lib.rs...');
    const libRsPath = path.join(__dirname, '../programs/token/src/lib.rs');
    let libRs = fs.readFileSync(libRsPath, 'utf8');
    
    libRs = libRs.replace(
      /declare_id!\(".*"\);/,
      `declare_id!("${publicKey}");`
    );
    
    fs.writeFileSync(libRsPath, libRs);
    console.log('✅ lib.rs updated');
    
    console.log('\n✨ Program ID generation complete!');
    console.log(`\n📋 Program ID: ${publicKey}`);
    console.log('\n💡 Next steps:');
    console.log('   1. Run "anchor build" to build the program');
    console.log('   2. Update PROGRAM_ID in your .env file (optional, will be set after deployment)');
    console.log('\n⚠️  Keep the keypair file secure: target/deploy/token-keypair.json');
    
  } catch (error) {
    console.error('❌ Error generating program ID:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  generateProgramId();
}

module.exports = { generateProgramId };

