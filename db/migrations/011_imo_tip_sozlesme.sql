-- Mevcut beş belgeye dokunmadan TS.01.01.00 için de paylaşım izni ver.
-- Tek atomik işlem. Kısıt zaten güncelse tablo kilidi alınmaz.
DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = to_regclass('public.belge_paylasim_links')
      AND conname = 'chk_belge_paylasim_document_id'
      AND position('yapim-isleri-santiye-sefligi-hizmet-sozlesmesi' in pg_get_constraintdef(oid)) = 0
  ) THEN
    SET LOCAL lock_timeout = '5s';
    ALTER TABLE public.belge_paylasim_links
      DROP CONSTRAINT chk_belge_paylasim_document_id,
      ADD CONSTRAINT chk_belge_paylasim_document_id CHECK (document_id IN (
        'beton-dokum-tutanagi',
        'santiye-sefi-taahhutnamesi',
        'santiye-sefi-istifa-dilekcesi',
        'insaat-ruhsati-dilekcesi',
        'santiye-sefi-sozlesmesi',
        'yapim-isleri-santiye-sefligi-hizmet-sozlesmesi'
      ));
  END IF;
END
$migration$;
