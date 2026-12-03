CREATE OR REPLACE FUNCTION public.replace_verified_observation(p_item jsonb) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE v_source text:=p_item->>'source_id'; v_key text:=p_item->>'key'; v_at timestamptz:=(p_item->>'retrieved_at')::timestamptz;
BEGIN
 IF v_source NOT IN ('worldbank','comtrade','gdelt','ecb') OR length(v_key)=0 OR jsonb_typeof((p_item->>'payload')::jsonb)<>'array' OR jsonb_array_length((p_item->>'payload')::jsonb)=0 THEN RAISE EXCEPTION 'Invalid verified dataset'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('observation:'||v_source||':'||v_key,0));
 IF EXISTS(SELECT 1 FROM public.observations WHERE source_id=v_source AND key=v_key AND retrieved_at>v_at) THEN RETURN false; END IF;
 DELETE FROM public.observations WHERE source_id=v_source AND key=v_key;
 INSERT INTO public.observations(source_id,key,as_of,published_at,retrieved_at,status,note,ok,payload) VALUES(v_source,v_key,p_item->>'as_of',nullif(p_item->>'published_at','')::timestamptz,v_at,'observed',p_item->>'note',true,p_item->>'payload');
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.replace_verified_observation(jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_verified_observation(jsonb) TO service_role;