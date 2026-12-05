-- Transactions the user enters by hand. Shown together with the (temporary) generated sample data.
CREATE TABLE transactions (
    id              UUID           PRIMARY KEY,
    user_id         UUID           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title           VARCHAR(60)    NOT NULL,
    category        VARCHAR(20)    NOT NULL,
    payment_method  VARCHAR(20)    NOT NULL,
    direction       VARCHAR(6)     NOT NULL,
    amount          NUMERIC(10, 2) NOT NULL,
    occurred_at     TIMESTAMPTZ    NOT NULL,
    note            VARCHAR(200),
    created_at      TIMESTAMPTZ    NOT NULL,
    updated_at      TIMESTAMPTZ    NOT NULL,
    CONSTRAINT ck_transactions_amount CHECK (amount BETWEEN 1 AND 10000000),
    CONSTRAINT ck_transactions_direction CHECK (direction IN ('DEBIT', 'CREDIT')),
    CONSTRAINT ck_transactions_payment_method CHECK (payment_method IN ('UPI', 'CARD', 'CASH', 'BANK_TRANSFER')),
    CONSTRAINT ck_transactions_category CHECK (category IN (
        'FOOD', 'GROCERIES', 'TRAVEL', 'SHOPPING', 'BILLS', 'ENTERTAINMENT', 'HEALTH', 'TRANSFER', 'OTHER',
        'SALARY', 'POCKET_MONEY', 'GIFT', 'REFUND', 'INCOME'))
);

-- Every read is "this user's transactions in a time window".
CREATE INDEX idx_transactions_user_occurred ON transactions (user_id, occurred_at);
