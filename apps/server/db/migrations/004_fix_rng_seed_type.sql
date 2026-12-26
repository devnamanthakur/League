-- 004_fix_rng_seed_type.sql
-- 001_init.sql was edited to change save.rngSeed from bigint to text after it
-- had already been applied on existing databases. The migration ledger only
-- tracks filenames, so those databases still have bigint while the server
-- sends a hex string seed. Align them here (no-op on fresh databases).

ALTER TABLE save
    ALTER COLUMN rngSeed TYPE text USING rngSeed::text;
