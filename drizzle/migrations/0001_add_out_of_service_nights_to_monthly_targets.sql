ALTER TABLE public.monthly_targets
  ADD COLUMN out_of_service_nights integer NOT NULL DEFAULT 0
  CONSTRAINT monthly_targets_out_of_service_nights_nonneg CHECK (out_of_service_nights >= 0);

COMMENT ON COLUMN public.monthly_targets.out_of_service_nights IS 'Room nights unavailable for sale in the month (maintenance / out of service).';

UPDATE public.monthly_targets SET out_of_service_nights = 370 WHERE year = 2026 AND month = 10;
UPDATE public.monthly_targets SET out_of_service_nights = 414 WHERE year = 2026 AND month = 11;