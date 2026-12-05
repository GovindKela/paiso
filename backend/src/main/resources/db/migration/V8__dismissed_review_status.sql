-- "Not a transaction" / "Same as my entry" now keep the SMS row as DISMISSED instead of deleting it,
-- so its external_ref still blocks the phone from importing the same message again.
ALTER TABLE transactions DROP CONSTRAINT ck_transactions_review_status;
ALTER TABLE transactions
    ADD CONSTRAINT ck_transactions_review_status CHECK (review_status IN ('OK', 'NEEDS_REVIEW', 'POSSIBLE_DUPLICATE', 'DISMISSED'));
