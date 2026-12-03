ALTER TABLE public.business_profiles
 ADD COLUMN operating_countries text[] NOT NULL DEFAULT '{}',
 ADD COLUMN product_entries text[] NOT NULL DEFAULT '{}',
 ADD COLUMN suppliers text[] NOT NULL DEFAULT '{}',
 ADD COLUMN manufacturing_locations text[] NOT NULL DEFAULT '{}',
 ADD COLUMN transport_routes text[] NOT NULL DEFAULT '{}';
CREATE OR REPLACE FUNCTION public.validate_business_dependency_lists() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE entries text[]; entry text; distinct_count integer;
BEGIN
 FOREACH entries SLICE 1 IN ARRAY ARRAY[NEW.operating_countries, NEW.product_entries, NEW.suppliers, NEW.manufacturing_locations, NEW.transport_routes] LOOP
  IF cardinality(entries)>50 THEN RAISE EXCEPTION 'Too many dependency entries'; END IF;
  FOREACH entry IN ARRAY entries LOOP
   IF entry IS NULL OR length(btrim(entry))<1 OR length(entry)>150 THEN RAISE EXCEPTION 'Invalid dependency entry'; END IF;
  END LOOP;
  SELECT count(DISTINCT lower(btrim(x))) INTO distinct_count FROM unnest(entries) x;
  IF distinct_count <> cardinality(entries) THEN RAISE EXCEPTION 'Duplicate dependency entries'; END IF;
 END LOOP;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_business_dependency_lists BEFORE INSERT OR UPDATE ON public.business_profiles FOR EACH ROW EXECUTE FUNCTION public.validate_business_dependency_lists();