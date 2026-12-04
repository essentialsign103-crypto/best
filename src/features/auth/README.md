# Authentication boundary

Owns the future single-owner Supabase Auth account lifecycle, email verification, and session-facing application use cases. Account credentials and session tokens are distinct from the vault master password and vault encryption key. Do not implement mock login or treat Supabase authentication as vault encryption. No auth behavior exists yet.
