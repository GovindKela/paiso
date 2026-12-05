-- Existing and new accounts start at 45,000, matching the dummy salary used so far.
ALTER TABLE users
    ADD COLUMN monthly_income   NUMERIC(10, 2) NOT NULL DEFAULT 45000,
    ADD COLUMN currency         VARCHAR(3)     NOT NULL DEFAULT 'INR',
    ADD COLUMN photo_updated_at TIMESTAMPTZ,
    ADD CONSTRAINT ck_users_monthly_income CHECK (monthly_income BETWEEN 0 AND 10000000),
    ADD CONSTRAINT ck_users_currency CHECK (currency IN ('INR'));

-- Why a session ended; only reuse of a ROTATED token is treated as theft. NULL (older rows) = ROTATED.
ALTER TABLE refresh_tokens
    ADD COLUMN revoked_reason VARCHAR(30),
    ADD CONSTRAINT ck_refresh_tokens_revoked_reason
        CHECK (revoked_reason IN ('ROTATED', 'LOGGED_OUT', 'SIGNED_OUT_ELSEWHERE', 'REUSE_DETECTED'));

-- Kept apart from users so photo bytes are never loaded with the account.
CREATE TABLE user_photos (
    user_id      UUID        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL,
    data         BYTEA       NOT NULL,
    updated_at   TIMESTAMPTZ NOT NULL
);
