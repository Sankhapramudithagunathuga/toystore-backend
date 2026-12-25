-- Safe to run on every start: it only creates what is missing.
CREATE TABLE IF NOT EXISTS products (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  category    text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents > 0),
  finish      text NOT NULL,
  blurb       text NOT NULL,
  position    integer NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id               text PRIMARY KEY,
  customer_name    text NOT NULL,
  customer_email   text NOT NULL,
  customer_address text NOT NULL,
  total_cents      integer NOT NULL CHECK (total_cents > 0),
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  order_id    text NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id  text NOT NULL REFERENCES products (id),
  finish      text NOT NULL,
  quantity    integer NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  price_cents integer NOT NULL,
  PRIMARY KEY (order_id, product_id, finish)
);

INSERT INTO products (position, id, name, category, price_cents, finish, blurb) VALUES
  (1, 'robot', 'Marching Robot', 'Wind-ups', 3400, 'cobalt', 'Walks, swings its arms and turns at the table edge.'),
  (2, 'rocket', 'Moon Rocket', 'Space', 4200, 'red', 'Stands on three fins. The nose cone twists off.'),
  (3, 'racer', 'Salt Flat Racer', 'Vehicles', 2800, 'brass', 'Free-rolling wheels and a very long bonnet.'),
  (4, 'engine', 'Little Shunter', 'Vehicles', 4600, 'emerald', 'A stout steam engine with a moving coupling rod.'),
  (5, 'top', 'Humming Top', 'Classics', 1900, 'violet', 'Pump the handle and it hums as it spins.'),
  (6, 'submarine', 'Bathtub Submarine', 'Vehicles', 3100, 'brass', 'Three portholes, one propeller, fully sealed.'),
  (7, 'duck', 'Clockwork Duck', 'Wind-ups', 2400, 'steel', 'Waddles for about a minute on a full wind.'),
  (8, 'saucer', 'Flying Saucer', 'Space', 3600, 'violet', 'Glides on hidden wheels under a clear dome.'),
  (9, 'yoyo', 'Heavy Yo-yo', 'Classics', 1600, 'red', 'Weighted rims for a long, steady sleep.')
ON CONFLICT (id) DO NOTHING;
