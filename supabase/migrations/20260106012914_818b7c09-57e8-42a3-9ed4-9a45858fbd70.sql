-- Add paid_amount column to budget_obligations table
ALTER TABLE public.budget_obligations 
ADD COLUMN paid_amount numeric NOT NULL DEFAULT 0;
