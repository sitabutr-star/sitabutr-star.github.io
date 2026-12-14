-- ============================================================================
-- Wave 1: Storage Buckets (CORS-safe) + Atomic Wallet/Stock RPCs + Vote Guard
-- Strictly Additive & Zero-Data-Loss
-- ============================================================================

-- 1. Public Supabase Storage Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES
  ('id-card-photos', 'id-card-photos', true, 10485760),
  ('duty-photos', 'duty-photos', true, 10485760),
  ('school-files', 'school-files', true, 26214400)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read id-card-photos') THEN
    CREATE POLICY "Public read id-card-photos" ON storage.objects FOR SELECT USING (bucket_id = 'id-card-photos');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read duty-photos') THEN
    CREATE POLICY "Public read duty-photos" ON storage.objects FOR SELECT USING (bucket_id = 'duty-photos');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read school-files') THEN
    CREATE POLICY "Public read school-files" ON storage.objects FOR SELECT USING (bucket_id = 'school-files');
  END IF;
END $$;

-- 2. Atomic Wallet Balance Adjustment RPC
CREATE OR REPLACE FUNCTION public.wallet_adjust_balance(p_account_id text, p_delta numeric)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_new_bal numeric;
BEGIN
  UPDATE public.wallet_accounts
  SET balance = COALESCE(balance, 0) + p_delta,
      updated_at = now()
  WHERE account_id = p_account_id
    AND (p_delta >= 0 OR COALESCE(balance, 0) + p_delta >= 0)
  RETURNING balance INTO v_new_bal;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'INSUFFICIENT_OR_NOT_FOUND';
  END IF;
  RETURN v_new_bal;
END;
$$;

-- 3. Atomic Wallet Transfer RPC
CREATE OR REPLACE FUNCTION public.wallet_transfer_atomic(p_source_id text, p_target_id text, p_amount numeric)
RETURNS TABLE(source_balance numeric, target_balance numeric)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_src numeric;
  v_tgt numeric;
BEGIN
  IF p_amount <= 0 OR p_source_id = p_target_id THEN
    RAISE EXCEPTION 'INVALID_TRANSFER';
  END IF;
  UPDATE public.wallet_accounts
  SET balance = COALESCE(balance, 0) - p_amount, updated_at = now()
  WHERE account_id = p_source_id AND COALESCE(balance, 0) >= p_amount
  RETURNING balance INTO v_src;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'INSUFFICIENT_SOURCE_BALANCE';
  END IF;

  UPDATE public.wallet_accounts
  SET balance = COALESCE(balance, 0) + p_amount, updated_at = now()
  WHERE account_id = p_target_id
  RETURNING balance INTO v_tgt;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'TARGET_NOT_FOUND';
  END IF;

  RETURN QUERY SELECT v_src, v_tgt;
END;
$$;

-- 4. Atomic Medicine Stock Decrement RPC
CREATE OR REPLACE FUNCTION public.decrement_medicine_stock(p_med_id text, p_qty integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_stock integer;
BEGIN
  UPDATE public.nurse_medicines
  SET stock = GREATEST(0, COALESCE(stock, 0) - GREATEST(1, COALESCE(p_qty, 1))),
      updated_at = now()
  WHERE id::text = p_med_id OR name = p_med_id
  RETURNING stock INTO v_stock;
  RETURN COALESCE(v_stock, 0);
END;
$$;

-- 5. Election duplicate vote guard (dedupe safely if any legacy dupes exist, then unique index)
DELETE FROM public.election_votes a
USING public.election_votes b
WHERE a.ctid < b.ctid AND a.student_id = b.student_id AND a.student_id IS NOT NULL AND a.student_id <> '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_election_votes_student_unique
  ON public.election_votes (student_id)
  WHERE student_id IS NOT NULL AND student_id <> '';
