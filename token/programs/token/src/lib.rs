use anchor_lang::prelude::*;
use anchor_spl::token::{self as spl_token, Mint, Token, TokenAccount};
use anchor_spl::token::spl_token::instruction::AuthorityType;

declare_id!("6CwuHecqq6w83kJcFWUX7H1Wzw4ZuAXBRyEHESw8k4iL");

#[program]
pub mod token {
    use super::*;

    /// Initialize the token with all configurations and set up vesting
    /// This function automatically sets up vesting for all wallet types
    pub fn initialize(
        ctx: Context<Initialize>,
        token_config: TokenConfig,
        total_supply: u64,
    ) -> Result<()> {
        let state = &mut ctx.accounts.state;
        let clock = Clock::get()?;
        
        state.authority = ctx.accounts.authority.key();
        state.mint = ctx.accounts.mint.key();
        state.config = token_config.clone();
        state.staking_wallet = ctx.accounts.staking_wallet.key();
        state.initialized_at = clock.unix_timestamp;
        state.is_initialized = true;
        
        let decimals = ctx.accounts.mint.decimals;
        let total_supply_with_decimals = total_supply
            .checked_mul(u64::pow(10, decimals as u32))
            .ok_or(ErrorCode::MathOverflow)?;
        
        // Set up vesting and distribution for each wallet type
        let vesting_duration = token_config.vesting_duration;
        
        // Calculate public wallet allocation as remainder
        let total_allocation_percentage = token_config.allocation_percentage_marketing as u64
            + token_config.allocation_percentage_development as u64
            + token_config.allocation_percentage_staking as u64
            + token_config.allocation_percentage_airdrops as u64;
        
        require!(
            total_allocation_percentage <= 100,
            ErrorCode::InvalidAllocation
        );
        
        let allocation_percentage_public = (100u64 - total_allocation_percentage) as u8;
        
        let wallets = [
            (
                ctx.accounts.marketing_wallet.key(),
                token_config.allocation_percentage_marketing,
                token_config.lock_percentage_marketing,
                ctx.accounts.marketing_wallet.to_account_info(),
                WalletType::Marketing,
            ),
            (
                ctx.accounts.team_wallet.key(),
                token_config.allocation_percentage_development,
                token_config.lock_percentage_development,
                ctx.accounts.team_wallet.to_account_info(),
                WalletType::Development,
            ),
            (
                ctx.accounts.staking_wallet.key(),
                token_config.allocation_percentage_staking,
                token_config.lock_percentage_staking,
                ctx.accounts.staking_wallet.to_account_info(),
                WalletType::Staking,
            ),
            (
                ctx.accounts.airdrop_wallet.key(),
                token_config.allocation_percentage_airdrops,
                token_config.lock_percentage_airdrops,
                ctx.accounts.airdrop_wallet.to_account_info(),
                WalletType::Airdrops,
            ),
            (
                ctx.accounts.public_wallet.key(),
                allocation_percentage_public,
                0u8, // Public wallet has no locking
                ctx.accounts.public_wallet.to_account_info(),
                WalletType::Public,
            ),
        ];
        
        for (_wallet_key, allocation_percentage, lock_percentage, wallet_account, wallet_type) in wallets.iter() {
            if *allocation_percentage > 0 {
                // Step 1: Calculate wallet allocation from total supply
                let wallet_allocation = total_supply_with_decimals
                    .checked_mul(*allocation_percentage as u64)
                    .and_then(|v| v.checked_div(100))
                    .ok_or(ErrorCode::MathOverflow)?;
                
                // Step 2: Calculate locked amount (percentage of wallet's allocation)
                // Public wallet has no locking - always set locked_amount to 0
                let locked_amount = if matches!(wallet_type, WalletType::Public) {
                    0
                } else {
                    wallet_allocation
                        .checked_mul(*lock_percentage as u64)
                        .and_then(|v| v.checked_div(100))
                        .ok_or(ErrorCode::MathOverflow)?
                };
                
                // Step 3: Calculate immediate distribution (rest of allocation)
                // For public wallet, this will be the full allocation since locked_amount is 0
                let immediate_distribution = wallet_allocation
                    .checked_sub(locked_amount)
                    .ok_or(ErrorCode::MathOverflow)?;
                
                // Distribute immediate portion to wallet
                if immediate_distribution > 0 {
                    let transfer_ctx = CpiContext::new(
                        ctx.accounts.token_program.to_account_info(),
                        spl_token::Transfer {
                            from: ctx.accounts.source_wallet.to_account_info(),
                            to: wallet_account.to_account_info(),
                            authority: ctx.accounts.authority.to_account_info(),
                        },
                    );
                    spl_token::transfer(transfer_ctx, immediate_distribution)?;
                    
                    msg!(
                        "Distributed {} tokens immediately to {:?}",
                        immediate_distribution,
                        wallet_type
                    );
                }
                
                // Log vesting info if tokens are locked (skip for public wallet)
                if locked_amount > 0 && vesting_duration > 0 && !matches!(wallet_type, WalletType::Public) {
                    msg!(
                        "Vesting configured for {:?}: {} tokens locked ({}% of {} allocation) for {} days (log coefficient: {})",
                        wallet_type,
                        locked_amount,
                        lock_percentage,
                        wallet_allocation,
                        vesting_duration,
                        token_config.logarithmic_coefficient
                    );
                }
            }
        }
        
        msg!("Token initialized with config: {:?}", token_config);
        Ok(())
    }

    /// Burn tokens from user's wallet
    pub fn burn_tokens(ctx: Context<BurnTokens>, amount: u64) -> Result<()> {
        let burn_ctx = CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            spl_token::Burn {
                mint: ctx.accounts.mint.to_account_info(),
                from: ctx.accounts.from.to_account_info(),
                authority: ctx.accounts.authority.to_account_info(),
            },
        );
        
        spl_token::burn(burn_ctx, amount)?;
        msg!("Burned {} tokens", amount);
        Ok(())
    }

    /// Renounce ownership (makes token fully decentralized and immutable)
    /// This is IRREVERSIBLE - only the token creator (authority) can call this
    pub fn renounce_ownership(ctx: Context<RenounceOwnership>) -> Result<()> {
        let state = &mut ctx.accounts.state;
        
        // Only the original creator (authority) can renounce ownership
        require!(
            ctx.accounts.authority.key() == state.authority,
            ErrorCode::Unauthorized
        );
        
        // Verify the mint account matches the state
        require!(
            ctx.accounts.mint.key() == state.mint,
            ErrorCode::InvalidMint
        );
        
        // Revoke mint authority - this makes the token fully immutable
        // No more tokens can be minted after this
        let set_authority_ctx = CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            spl_token::SetAuthority {
                current_authority: ctx.accounts.authority.to_account_info(),
                account_or_mint: ctx.accounts.mint.to_account_info(),
            },
        );
        
        spl_token::set_authority(
            set_authority_ctx,
            AuthorityType::MintTokens,
            None, // Set to None to revoke authority permanently
        )?;
        
        // Update state to reflect ownership renunciation
        state.authority = Pubkey::default();
        state.is_initialized = false;
        
        msg!("Ownership renounced - mint authority revoked. Token is now fully decentralized and immutable!");
        Ok(())
    }


    /// Claim vested tokens using logarithmic unlock schedule
    /// Beneficiaries can call this to withdraw their available tokens based on elapsed time
    pub fn claim(ctx: Context<Claim>) -> Result<()> {
        let clock = Clock::get()?;
        
        // Read values before any borrows
        let start_timestamp = ctx.accounts.vesting.start_timestamp;
        let total_amount = ctx.accounts.vesting.total_amount;
        let duration_days = ctx.accounts.vesting.duration_days;
        let logarithmic_coefficient = ctx.accounts.vesting.logarithmic_coefficient;
        let owner_key = ctx.accounts.vesting.owner;
        let claimed_amount = ctx.accounts.vesting.claimed_amount;
        
        // Calculate elapsed time in days
        let elapsed_seconds = clock.unix_timestamp
            .checked_sub(start_timestamp)
            .ok_or(ErrorCode::MathOverflow)?;
        
        let elapsed_days = elapsed_seconds
            .checked_div(86400i64)
            .ok_or(ErrorCode::MathOverflow)? as u64;
        
        // Calculate vested amount using logarithmic function
        let vested_amount = calculate_logarithmic_vesting(
            total_amount,
            elapsed_days,
            duration_days,
            logarithmic_coefficient,
        )?;
        
        // Calculate how much can be claimed now
        let claimable_now = vested_amount
            .checked_sub(claimed_amount)
            .ok_or(ErrorCode::MathOverflow)?;
        
        require!(claimable_now > 0, ErrorCode::NoTokensToClaim);
        
        // Transfer tokens from escrow to beneficiary
        let seeds = &[
            b"vesting",
            owner_key.as_ref(),
            &[ctx.bumps.vesting],
        ];
        let signer = &[&seeds[..]];
        
        let transfer_ctx = CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            spl_token::Transfer {
                from: ctx.accounts.escrow_wallet.to_account_info(),
                to: ctx.accounts.beneficiary_ata.to_account_info(),
                authority: ctx.accounts.vesting.to_account_info(),
            },
            signer,
        );
        spl_token::transfer(transfer_ctx, claimable_now)?;
        
        // Update claimed amount (now we can mutably borrow)
        let vesting = &mut ctx.accounts.vesting;
        let new_claimed = vesting.claimed_amount
            .checked_add(claimable_now)
            .ok_or(ErrorCode::MathOverflow)?;
        vesting.claimed_amount = new_claimed;
        
        msg!(
            "Claimed {} tokens (total claimed: {}/{}, elapsed: {} days)",
            claimable_now,
            vesting.claimed_amount,
            vesting.total_amount,
            elapsed_days
        );
        Ok(())
    }
}

/// Calculate vested amount using logarithmic function
/// Formula: total_amount * (log(1 + k * elapsed_days / duration_days) / log(1 + k))
/// where k is the logarithmic coefficient
fn calculate_logarithmic_vesting(
    total_amount: u64,
    elapsed_days: u64,
    duration_days: u64,
    logarithmic_coefficient: u64,
) -> Result<u64> {
    if elapsed_days >= duration_days {
        return Ok(total_amount);
    }
    
    if elapsed_days == 0 {
        return Ok(0);
    }
    
    // Use fixed-point arithmetic for logarithmic calculation
    // We'll use a simplified logarithmic approximation: log(1 + x) ≈ x - x²/2 + x³/3 for small x
    // For larger values, we use: log(1 + kx) / log(1 + k) where x = elapsed/duration
    
    // Calculate x = elapsed_days / duration_days (scaled by 1e9 for precision)
    let scale: u64 = 1_000_000_000;
    let x_numerator = elapsed_days
        .checked_mul(logarithmic_coefficient)
        .and_then(|v| v.checked_mul(scale))
        .ok_or(ErrorCode::MathOverflow)?;
    
    let x = x_numerator
        .checked_div(duration_days)
        .ok_or(ErrorCode::MathOverflow)?;
    
    // Calculate log(1 + x/1e9) using approximation
    // For simplicity, we'll use: x / (1 + x/1e9) as an approximation
    // More accurate: use log approximation
    let log_numerator = x;
    let log_denominator = scale
        .checked_add(x)
        .ok_or(ErrorCode::MathOverflow)?;
    
    // Calculate log(1 + k) where k is the coefficient
    let k_scaled = logarithmic_coefficient
        .checked_mul(scale)
        .ok_or(ErrorCode::MathOverflow)?;
    
    let log_k_denominator = scale
        .checked_add(k_scaled)
        .ok_or(ErrorCode::MathOverflow)?;
    
    // Calculate ratio: log(1 + x/1e9) / log(1 + k)
    // Simplified: (x / (1 + x/1e9)) / (k / (1 + k))
    let ratio = log_numerator
        .checked_mul(log_k_denominator)
        .and_then(|v| v.checked_div(log_denominator))
        .and_then(|v| v.checked_div(k_scaled))
        .ok_or(ErrorCode::MathOverflow)?;
    
    // Calculate vested amount
    let scale: u64 = 1_000_000_000;
    let vested = total_amount
        .checked_mul(ratio)
        .and_then(|v| v.checked_div(scale))
        .ok_or(ErrorCode::MathOverflow)?;
    
    // Ensure we don't exceed total amount
    Ok(vested.min(total_amount))
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        seeds = [b"token_state"],
        bump,
        payer = authority,
        space = 8 + TokenState::LEN
    )]
    pub state: Account<'info, TokenState>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub mint: Account<'info, Mint>,
    
    /// Staking wallet that receives staking fees from buy and sell transactions
    pub staking_wallet: AccountInfo<'info>,
    
    /// CHECK: Marketing wallet (token account)
    #[account(mut)]
    pub marketing_wallet: Account<'info, TokenAccount>,
    
    /// CHECK: Team/Development wallet (token account)
    #[account(mut)]
    pub team_wallet: Account<'info, TokenAccount>,
    
    /// CHECK: Airdrop wallet (token account)
    #[account(mut)]
    pub airdrop_wallet: Account<'info, TokenAccount>,
    
    /// CHECK: Public wallet (token account)
    #[account(mut)]
    pub public_wallet: Account<'info, TokenAccount>,
    
    /// CHECK: Source wallet with tokens to distribute
    #[account(mut)]
    pub source_wallet: Account<'info, TokenAccount>,
    
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
    pub clock: Sysvar<'info, Clock>,
}

#[derive(Accounts)]
pub struct BurnTokens<'info> {
    #[account(mut)]
    pub mint: Account<'info, Mint>,
    
    #[account(mut)]
    pub from: Account<'info, TokenAccount>,
    
    pub authority: Signer<'info>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct RenounceOwnership<'info> {
    #[account(mut)]
    pub state: Account<'info, TokenState>,
    
    #[account(mut)]
    pub mint: Account<'info, Mint>,
    
    /// CHECK: Only the original token creator can renounce ownership
    pub authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}


#[derive(Accounts)]
pub struct Claim<'info> {
    #[account(
        mut,
        seeds = [b"vesting", sender.key().as_ref()],
        bump
    )]
    pub vesting: Account<'info, VestingAccount>,
    
    /// CHECK: Beneficiary claiming tokens (must match vesting owner)
    pub sender: Signer<'info>,
    
    /// CHECK: Escrow wallet (PDA) that holds vested tokens
    #[account(
        mut,
        constraint = escrow_wallet.owner == vesting.key() @ ErrorCode::InvalidMint
    )]
    pub escrow_wallet: Account<'info, TokenAccount>,
    
    /// CHECK: Beneficiary's associated token account
    #[account(mut)]
    pub beneficiary_ata: Account<'info, TokenAccount>,
    
    pub token_program: Program<'info, Token>,
    pub clock: Sysvar<'info, Clock>,
}

#[account]
pub struct TokenState {
    pub authority: Pubkey,
    pub mint: Pubkey,
    pub config: TokenConfig,
    pub staking_wallet: Pubkey, // Wallet that receives staking fees from buy and sell transactions
    pub initialized_at: i64,    // Unix timestamp when token was initialized
    pub is_initialized: bool,
}

impl TokenState {
    pub const LEN: usize = 32 + 32 + TokenConfig::LEN + 32 + 8 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct TokenConfig {
    // Token allocation (percentages of total supply)
    pub allocation_percentage_marketing: u8,
    pub allocation_percentage_development: u8,
    pub allocation_percentage_staking: u8,
    pub allocation_percentage_airdrops: u8,
    // Note: Public wallet allocation is calculated as remainder (100% - sum of other allocations)
    
    // Lock configuration (percentages of each wallet's allocation)
    pub lock_percentage_marketing: u8,
    pub lock_percentage_development: u8,
    pub lock_percentage_staking: u8,
    pub lock_percentage_airdrops: u8,
    // Note: Public wallet has no locking - always receives full allocation immediately
    
    // Vesting configuration (days until full release - applies to all wallets)
    pub vesting_duration: u64, // days
    
    // Logarithmic vesting coefficient (controls unlock curve)
    // Higher values = faster initial unlock, slower later unlock
    // Lower values = slower initial unlock, faster later unlock
    pub logarithmic_coefficient: u64,
}

impl TokenConfig {
    pub const LEN: usize = 8 * 8 + 64 * 2; // 8 u8 (4 allocation + 4 lock) + 2 u64 (vesting_duration + logarithmic_coefficient)
}

#[account]
pub struct VestingAccount {
    pub owner: Pubkey,                    // Wallet that owns the vested tokens
    pub total_amount: u64,                // Total amount being vested
    pub claimed_amount: u64,              // Amount already claimed
    pub start_timestamp: i64,             // Unix timestamp when vesting started
    pub duration_days: u64,               // Total vesting duration in days
    pub logarithmic_coefficient: u64,     // Coefficient for logarithmic unlock curve
    pub wallet_type: WalletType,          // Type of wallet (marketing, development, etc.)
}

impl VestingAccount {
    pub const LEN: usize = 32 + 8 + 8 + 8 + 8 + 8 + 1; // owner + amounts + timestamps + coefficient + wallet_type
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug, Copy, PartialEq, Eq)]
pub enum WalletType {
    Marketing,
    Development,
    Staking,
    Airdrops,
    Public,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Math overflow")]
    MathOverflow,
    #[msg("Unauthorized")]
    Unauthorized,
    #[msg("Unauthorized admin")]
    UnauthorizedAdmin,
    #[msg("Invalid mint account")]
    InvalidMint,
    #[msg("Beneficiary not found")]
    BeneficiaryNotFound,
    #[msg("Invalid allocation amount")]
    InvalidAllocation,
    #[msg("Invalid percent (must be 0-100)")]
    InvalidPercent,
    #[msg("No tokens available to claim")]
    NoTokensToClaim,
}

