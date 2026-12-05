-- Phase 1 of bank-SMS import. The Android app parses bank SMS on the phone and uploads only the
-- extracted fields; raw message text is never sent or stored.

ALTER TABLE transactions
    ADD COLUMN source         VARCHAR(10) NOT NULL DEFAULT 'MANUAL',
    -- Client-computed SHA-256 (hex) of the message identity; makes every upload idempotent.
    ADD COLUMN external_ref   VARCHAR(64),
    ADD COLUMN review_status  VARCHAR(20) NOT NULL DEFAULT 'OK',
    ADD COLUMN bank           VARCHAR(30),
    ADD COLUMN account_last4  VARCHAR(4),
    -- Normalised merchant from the SMS; drives learned category rules even if the title is edited.
    ADD COLUMN merchant_key   VARCHAR(60),
    ADD COLUMN duplicate_of_id UUID REFERENCES transactions (id) ON DELETE SET NULL,
    ADD CONSTRAINT ck_transactions_source CHECK (source IN ('MANUAL', 'SMS')),
    ADD CONSTRAINT ck_transactions_review_status CHECK (review_status IN ('OK', 'NEEDS_REVIEW', 'POSSIBLE_DUPLICATE')),
    ADD CONSTRAINT ck_transactions_account_last4 CHECK (account_last4 ~ '^[0-9]{4}$'),
    ADD CONSTRAINT ck_transactions_sms_has_ref CHECK (source <> 'SMS' OR external_ref IS NOT NULL);

CREATE UNIQUE INDEX uk_transactions_user_external_ref ON transactions (user_id, external_ref) WHERE external_ref IS NOT NULL;
CREATE INDEX idx_transactions_user_review ON transactions (user_id, review_status) WHERE review_status <> 'OK';

ALTER TABLE users
    ADD COLUMN sms_import_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN sms_import_from     DATE,
    ADD COLUMN sms_last_synced_at  TIMESTAMPTZ;

-- Per-user "this merchant is that category", learned when the user re-categorises an imported transaction.
CREATE TABLE merchant_category_rules (
    id            UUID        PRIMARY KEY,
    user_id       UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    merchant_key  VARCHAR(60) NOT NULL,
    category      VARCHAR(20) NOT NULL,
    updated_at    TIMESTAMPTZ NOT NULL,
    CONSTRAINT uk_merchant_category_rules UNIQUE (user_id, merchant_key)
);
