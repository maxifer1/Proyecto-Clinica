ALTER TABLE public.consultas ADD COLUMN clave_hash text;

CREATE TABLE public.rate_limit_intentos (
  id bigserial PRIMARY KEY,
  clave text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.rate_limit_intentos TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.rate_limit_intentos_id_seq TO service_role;
ALTER TABLE public.rate_limit_intentos ENABLE ROW LEVEL SECURITY;
CREATE INDEX rate_limit_intentos_clave_created_idx ON public.rate_limit_intentos (clave, created_at DESC);

CREATE OR REPLACE FUNCTION public.rate_limit_hit(_clave text, _max integer, _ventana_segundos integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE n integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(_clave, 0));
  DELETE FROM public.rate_limit_intentos
   WHERE clave = _clave AND created_at < now() - make_interval(secs => _ventana_segundos);
  SELECT count(*) INTO n FROM public.rate_limit_intentos
   WHERE clave = _clave AND created_at >= now() - make_interval(secs => _ventana_segundos);
  IF n >= _max THEN
    RETURN false;
  END IF;
  INSERT INTO public.rate_limit_intentos (clave) VALUES (_clave);
  RETURN true;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.rate_limit_hit(text, integer, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rate_limit_hit(text, integer, integer) TO service_role;