-- LOREVERSE My Games -> Game Statistics persistence schema
-- Uses existing game_library table if present; otherwise creates public.user_games without duplicating tables.

DO $$
BEGIN
  IF to_regclass('public.game_library') IS NOT NULL THEN
    ALTER TABLE public.game_library
      ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
      ADD COLUMN IF NOT EXISTS game_id text,
      ADD COLUMN IF NOT EXISTS game_title text,
      ADD COLUMN IF NOT EXISTS game_image text,
      ADD COLUMN IF NOT EXISTS status text DEFAULT 'Playing',
      ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
  ELSIF to_regclass('public.user_games') IS NULL THEN
    CREATE TABLE public.user_games (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
      game_id text NOT NULL,
      game_title text NOT NULL,
      game_image text,
      visual_tone text NOT NULL DEFAULT 'crimson',
      status text NOT NULL DEFAULT 'Playing'
        CHECK (status IN ('Playing', 'Active', 'Paused', 'Completed', 'Planning', 'Dropped')),
      added_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT user_games_unique_user_game UNIQUE (user_id, game_id)
    );

    CREATE INDEX IF NOT EXISTS idx_user_games_user_id ON public.user_games (user_id);

    ALTER TABLE public.user_games ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can view own saved games" ON public.user_games;
    CREATE POLICY "Users can view own saved games"
      ON public.user_games
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can insert own saved games" ON public.user_games;
    CREATE POLICY "Users can insert own saved games"
      ON public.user_games
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can update own saved games" ON public.user_games;
    CREATE POLICY "Users can update own saved games"
      ON public.user_games
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can delete own saved games" ON public.user_games;
    CREATE POLICY "Users can delete own saved games"
      ON public.user_games
      FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END
$$;
