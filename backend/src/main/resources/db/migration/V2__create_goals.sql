CREATE TABLE goals (
    id             UUID          PRIMARY KEY,
    user_id        UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name           VARCHAR(60)   NOT NULL,
    type           VARCHAR(20)   NOT NULL,
    target_amount  NUMERIC(10, 2) NOT NULL,
    -- Denormalised running total of goal_contributions.amount, updated in the same transaction.
    saved_amount   NUMERIC(10, 2) NOT NULL DEFAULT 0,
    deadline       DATE          NOT NULL,
    note           VARCHAR(200),
    completed_at   TIMESTAMPTZ,
    created_at     TIMESTAMPTZ   NOT NULL,
    updated_at     TIMESTAMPTZ   NOT NULL,
    CONSTRAINT ck_goals_target_amount CHECK (target_amount BETWEEN 100 AND 10000000),
    CONSTRAINT ck_goals_saved_amount CHECK (saved_amount >= 0),
    CONSTRAINT ck_goals_type CHECK (type IN ('INVESTMENT', 'TRIP', 'EMERGENCY_FUND', 'GADGET', 'EDUCATION', 'OTHER'))
);

CREATE INDEX idx_goals_user_id ON goals (user_id);

-- Ledger of every change to a goal's saved amount. Positive = money in, negative = withdrawal.
CREATE TABLE goal_contributions (
    id          UUID           PRIMARY KEY,
    goal_id     UUID           NOT NULL REFERENCES goals (id) ON DELETE CASCADE,
    kind        VARCHAR(20)    NOT NULL,
    amount      NUMERIC(10, 2) NOT NULL,
    created_at  TIMESTAMPTZ    NOT NULL,
    CONSTRAINT ck_goal_contributions_kind CHECK (kind IN ('INITIAL', 'DEPOSIT', 'WITHDRAWAL')),
    CONSTRAINT ck_goal_contributions_amount CHECK (amount <> 0)
);

CREATE INDEX idx_goal_contributions_goal_id ON goal_contributions (goal_id);
