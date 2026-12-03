CREATE OR REPLACE FUNCTION public.validate_business_dependency_lists() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE entries text[]; entry text; distinct_count integer;
BEGIN
 FOR entries IN SELECT v FROM (VALUES (NEW.operating_countries), (NEW.product_entries), (NEW.suppliers), (NEW.manufacturing_locations), (NEW.transport_routes)) AS lists(v) LOOP
  IF cardinality(entries)>50 THEN RAISE EXCEPTION 'Too many dependency entries'; END IF;
  FOREACH entry IN ARRAY entries LOOP
   IF entry IS NULL OR length(btrim(entry))<1 OR length(entry)>150 THEN RAISE EXCEPTION 'Invalid dependency entry'; END IF;
  END LOOP;
  SELECT count(DISTINCT lower(btrim(x))) INTO distinct_count FROM unnest(entries) x;
  IF distinct_count <> cardinality(entries) THEN RAISE EXCEPTION 'Duplicate dependency entries'; END IF;
 END LOOP;
 RETURN NEW;
END $$;