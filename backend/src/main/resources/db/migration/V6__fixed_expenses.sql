-- Recurring monthly costs (rent, bills, EMI...) set aside before "safe to spend" is worked out.
CREATE TABLE fixed_expenses (
    id          UUID           PRIMARY KEY,
    user_id     UUID           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name        VARCHAR(60)    NOT NULL,
    category    VARCHAR(20)    NOT NULL,
    amount      NUMERIC(10, 2) NOT NULL,
    -- Day of month it's due (1-31); in shorter months it falls on the last day. NULL = no set day.
    due_day     SMALLINT,
    created_at  TIMESTAMPTZ    NOT NULL,
    updated_at  TIMESTAMPTZ    NOT NULL,
    CONSTRAINT ck_fixed_expenses_amount CHECK (amount BETWEEN 1 AND 10000000),
    CONSTRAINT ck_fixed_expenses_due_day CHECK (due_day BETWEEN 1 AND 31),
    CONSTRAINT ck_fixed_expenses_category CHECK (category IN (
        'HOUSING', 'UTILITIES', 'EMI', 'EDUCATION', 'INSURANCE', 'SUBSCRIPTIONS', 'HEALTH', 'OTHER'))
);

CREATE INDEX idx_fixed_expenses_user_id ON fixed_expenses (user_id);

-- A manual transaction can be the payment of a fixed expense, so it isn't counted twice.
-- Deleting the fixed expense keeps the transaction, just unlinked.
ALTER TABLE transactions
    ADD COLUMN fixed_expense_id UUID REFERENCES fixed_expenses (id) ON DELETE SET NULL;

CREATE INDEX idx_transactions_fixed_expense ON transactions (fixed_expense_id) WHERE fixed_expense_id IS NOT NULL;

-- Home's Safe to spend view: monthly by default.
ALTER TABLE users
    ADD COLUMN safe_to_spend_period VARCHAR(5) NOT NULL DEFAULT 'MONTH',
    ADD CONSTRAINT ck_users_safe_to_spend_period CHECK (safe_to_spend_period IN ('MONTH', 'WEEK', 'DAY'));
