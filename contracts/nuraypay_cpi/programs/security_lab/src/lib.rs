use anchor_lang::prelude::*;

declare_id!("AnrYff3MTKWTBfcfujhVU3P2VzcxLWzFUyRfLMp51mAV");

#[program]
pub mod security_lab {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        vault.authority = ctx.accounts.owner.key();
        vault.balance = 100;
        msg!("Educational vault initialized: 100");
        Ok(())
    }

    // BEFORE: missing authority validation
    pub fn vulnerable_withdraw(
        ctx: Context<Withdraw>,
        amount: u64
    ) -> Result<()> {
        let vault = &mut ctx.accounts.vault;

        require!(
            amount > 0 && amount <= vault.balance,
            LabError::InvalidAmount
        );

        vault.balance -= amount;

        msg!("VULNERABLE: balance = {}", vault.balance);
        Ok(())
    }

    // AFTER: authority validation added
    pub fn secure_withdraw(
        ctx: Context<Withdraw>,
        amount: u64
    ) -> Result<()> {
        let vault = &mut ctx.accounts.vault;

        require_keys_eq!(
            vault.authority,
            ctx.accounts.signer.key(),
            LabError::Unauthorized
        );

        require!(
            amount > 0 && amount <= vault.balance,
            LabError::InvalidAmount
        );

        vault.balance -= amount;

        msg!("SECURE: balance = {}", vault.balance);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    #[account(
        init,
        payer = owner,
        space = 8 + 32 + 8
    )]
    pub vault: Account<'info, LabVault>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    pub signer: Signer<'info>,

    #[account(mut)]
    pub vault: Account<'info, LabVault>,
}

#[account]
pub struct LabVault {
    pub authority: Pubkey,
    pub balance: u64,
}

#[error_code]
pub enum LabError {
    #[msg("Unauthorized access")]
    Unauthorized,

    #[msg("Invalid amount")]
    InvalidAmount,
}
