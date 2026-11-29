use anchor_lang::prelude::*;
use anchor_spl::token_interface::{
    self, Mint, TokenAccount,
    TokenInterface, TransferChecked,
};

declare_id!("C7RKaFNdy4uzXjiPtbz73PNzaYMpQhDU5TsG2jyWkxU");

#[program]
pub mod nuraypay_cpi {
    use super::*;

    pub fn pay(ctx: Context<Pay>, amount: u64) -> Result<()> {
        require!(
            amount > 0,
            PaymentError::InvalidAmount
        );

        require!(
            ctx.accounts.source.key() !=
            ctx.accounts.destination.key(),
            PaymentError::SameAccount
        );

        require!(
            ctx.accounts.source.amount >= amount,
            PaymentError::InsufficientBalance
        );

        let decimals = ctx.accounts.mint.decimals;

        let cpi_accounts = TransferChecked {
            from: ctx.accounts.source.to_account_info(),
            mint: ctx.accounts.mint.to_account_info(),
            to: ctx.accounts.destination.to_account_info(),
            authority: ctx.accounts.authority.to_account_info(),
        };

        let cpi_context = CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            cpi_accounts,
        );

        token_interface::transfer_checked(
            cpi_context,
            amount,
            decimals,
        )?;

        msg!("NurayPay CPI payment successful");
        msg!("Amount: {}", amount);
        msg!("Decimals: {}", decimals);

        emit!(PaymentCompleted {
            sender: ctx.accounts.authority.key(),
            recipient: ctx.accounts.destination.owner,
            mint: ctx.accounts.mint.key(),
            amount,
        });

        Ok(())
    }
}

#[derive(Accounts)]
pub struct Pay<'info> {
    pub authority: Signer<'info>,

    #[account(
        mint::token_program = token_program
    )]
    pub mint: InterfaceAccount<'info, Mint>,

    #[account(
        mut,
        token::mint = mint,
        token::authority = authority,
        token::token_program = token_program
    )]
    pub source: InterfaceAccount<'info, TokenAccount>,

    #[account(
        mut,
        token::mint = mint,
        token::token_program = token_program
    )]
    pub destination: InterfaceAccount<'info, TokenAccount>,

    pub token_program: Interface<'info, TokenInterface>,
}

#[event]
pub struct PaymentCompleted {
    pub sender: Pubkey,
    pub recipient: Pubkey,
    pub mint: Pubkey,
    pub amount: u64,
}

#[error_code]
pub enum PaymentError {
    #[msg("Payment amount must be greater than zero")]
    InvalidAmount,

    #[msg("Source and destination must be different")]
    SameAccount,

    #[msg("Insufficient token balance")]
    InsufficientBalance,
}
