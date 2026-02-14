
CREATE OR REPLACE FUNCTION set_user_id()
RETURNS TRIGGER AS $$
BEGIN
 NEW.user_id = auth.uid();
 RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 2: Ensure the trigger exists and is correct
DROP TRIGGER IF EXISTS set_user_id_trigger ON bookmarks;
CREATE TRIGGER set_user_id_trigger
  BEFORE INSERT ON bookmarks
  FOR EACH ROW
  EXECUTE FUNCTION set_user_id();

-- Step 2b: Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc', NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 2c: Create trigger to update updated_at on UPDATE
DROP TRIGGER IF EXISTS update_bookmarks_updated_at ON bookmarks;
CREATE TRIGGER update_bookmarks_updated_at
  BEFORE UPDATE ON bookmarks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Step 3: Fix the INSERT RLS policy
DROP POLICY IF EXISTS "Users can insert own bookmarks" ON bookmarks;

-- The trigger ensures user_id = auth.uid(), so we verify both
CREATE POLICY "Users can insert own bookmarks"
  ON bookmarks
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- Step 4: Fix the UPDATE RLS policy (needs both USING and WITH CHECK)
DROP POLICY IF EXISTS "Users can update own bookmarks" ON bookmarks;

CREATE POLICY "Users can update own bookmarks"
  ON bookmarks
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Step 5: Ensure DELETE policy exists and is correct
DROP POLICY IF EXISTS "Users can delete own bookmarks" ON bookmarks;

CREATE POLICY "Users can delete own bookmarks"
  ON bookmarks
  FOR DELETE
  USING (auth.uid() = user_id);

ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
