-- Shops the first load (017) missed because their names don't say African or
-- Caribbean, or because they weren't in the map data. Each address was
-- confirmed in a second public source on 27 December 2026.
--
-- Data only, so it can run before or after a deploy. Safe to run more than once.

INSERT INTO directory_shops
  (slug, name, street, town, city, postcode, phone, website, is_butcher, source, source_id)
VALUES
  ('cc-continental-supermarket-chapeltown-leeds', 'CC Continental Supermarket, Chapeltown', '121-129 Chapeltown Road', 'Leeds', 'Leeds', 'LS7 3DU', '0113 262 3728', 'https://cccontinental.com/', TRUE, 'overture', '33b2660e-c424-49fa-a35b-46bccfd4bf39'),
  ('cc-continental-supermarket-hyde-park-leeds', 'CC Continental Supermarket, Hyde Park', '35-45 Brudenell Grove', 'Leeds', 'Leeds', 'LS6 1HR', '0113 240 0222', 'https://cccontinental.com/', TRUE, 'overture', '4667da6c-2054-47c3-9d48-4104cc6dc99e'),
  ('cc-continental-supermarket-roundhay-road-leeds', 'CC Continental Supermarket, Roundhay Road', 'Din Buildings, Roundhay Road', 'Leeds', 'Leeds', 'LS8 3AR', NULL, 'https://cccontinental.com/', TRUE, 'overture', '0d77c3ef-d45e-471f-a79a-c639eb550e84'),
  ('medina-costcutter-leeds', 'Medina Costcutter', '199-203 Chapeltown Road', 'Leeds', 'Leeds', 'LS7 3DX', '0113 262 2917', NULL, FALSE, 'overture', '1a6c7dd2-ef2c-45da-91fe-ded7ff51e3ff'),
  ('muna-afro-caribbean-market-walsall', 'Muna Afro-Caribbean Market', '114 Lichfield Street', 'Walsall', 'Walsall', 'WS1 1SZ', NULL, NULL, FALSE, 'website', NULL),
  ('anuoluwa-afro-caribbean-foods-dover', 'Anuoluwa Afro-Caribbean Foods', 'Unit 13, Charlton Centre, High Street', 'Dover', 'Dover', 'CT16 1TT', NULL, NULL, FALSE, 'website', NULL),
  ('crayford-afro-caribbean-cash-and-carry-london', 'Crayford Afro-Caribbean Cash and Carry', '70 Crayford High Street', 'Crayford', 'London', 'DA1 4EF', NULL, NULL, FALSE, 'website', NULL),
  ('kz-african-food-and-drink-mart-london', 'KZ African Food and Drink Mart', '726 Green Lane', 'Dagenham', 'London', 'RM8 1YX', '020 8597 9597', NULL, FALSE, 'overture', '58613205-9693-42e3-8247-2c15c9ddb993')
ON CONFLICT (slug) DO NOTHING;
