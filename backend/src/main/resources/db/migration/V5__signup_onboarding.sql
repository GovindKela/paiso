-- Sign-up / onboarding answers. All optional at the DB level; the app requires age group before use.
ALTER TABLE users
    ADD COLUMN age_group         VARCHAR(10),
    ADD COLUMN terms_accepted_at TIMESTAMPTZ,
    -- Existing accounts keep the generated sample transactions; new accounts start empty.
    ADD COLUMN sample_data_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ADD CONSTRAINT ck_users_age_group CHECK (age_group IN ('UNDER_13', 'AGE_13_17', 'AGE_18_24', 'AGE_25_59', 'AGE_60_PLUS'));

ALTER TABLE users ALTER COLUMN sample_data_enabled SET DEFAULT FALSE;

-- Income can now be "not set yet" (skipped during sign-up). Existing values are kept.
ALTER TABLE users ALTER COLUMN monthly_income DROP NOT NULL;
ALTER TABLE users ALTER COLUMN monthly_income DROP DEFAULT;

CREATE TABLE user_purposes (
    user_id UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    purpose VARCHAR(30) NOT NULL,
    PRIMARY KEY (user_id, purpose),
    CONSTRAINT ck_user_purposes_purpose CHECK (purpose IN (
        'SAVE_FOR_SOMETHING', 'TRACK_POCKET_MONEY', 'LEARN_ABOUT_MONEY', 'TRACK_SPENDING', 'SAVE_MORE',
        'PLAN_GOALS', 'MANAGE_BILLS', 'GET_OUT_OF_DEBT', 'TRACK_PENSION', 'SAVE_FOR_FAMILY_HEALTH'))
);

CREATE TABLE user_income_sources (
    user_id UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    source  VARCHAR(20) NOT NULL,
    PRIMARY KEY (user_id, source),
    CONSTRAINT ck_user_income_sources_source CHECK (source IN (
        'POCKET_MONEY', 'GIFTS', 'PART_TIME', 'SALARY', 'BUSINESS', 'FREELANCE', 'RENTAL',
        'INVESTMENTS', 'PENSION', 'FAMILY_SUPPORT', 'OTHER', 'NONE'))
);
