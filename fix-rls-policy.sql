
DROP POLICY IF EXISTS "Users can insert own bookmarks" ON bookmarks;


CREATE POLICY "Users can insert own bookmarks"
  ON bookmarks
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());
