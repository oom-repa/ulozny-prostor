-- Úložný prostor: inzeráty, žádosti, rezervace, hodnocení.
-- Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.
-- Oprávnění („RLS“ ze zadání) hlídá server (lib/access.ts, app/actions.ts).

CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE profiles (
  user_id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE spaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL,
  type text NOT NULL CHECK (type IN ('sklep', 'garaz', 'puda', 'mistnost', 'venku')),
  area_m2 numeric(7, 1) NOT NULL CHECK (area_m2 > 0),
  city text NOT NULL,
  district text NOT NULL DEFAULT '',
  price_month integer NOT NULL CHECK (price_month >= 0),
  features jsonb NOT NULL DEFAULT '[]',
  forbidden_text text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  available_from date NOT NULL DEFAULT current_date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'occupied', 'hidden')),
  -- Přesná adresa: jen pro strany přijaté rezervace, nikdy ve veřejných dotazech.
  exact_address text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX spaces_search ON spaces (status, city);
CREATE INDEX spaces_owner ON spaces (owner_id);

CREATE TABLE space_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES spaces (id) ON DELETE CASCADE,
  storage_key text NOT NULL,
  position integer NOT NULL DEFAULT 0
);
CREATE INDEX space_photos_space ON space_photos (space_id, position);

CREATE TABLE booking_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES spaces (id) ON DELETE CASCADE,
  requester_id text NOT NULL,
  what_text text NOT NULL,
  volume_text text NOT NULL DEFAULT '',
  from_date date NOT NULL,
  duration_months integer, -- NULL = na neurčito
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX booking_requests_space ON booking_requests (space_id, status);
CREATE INDEX booking_requests_requester ON booking_requests (requester_id);

CREATE TABLE bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES spaces (id) ON DELETE CASCADE,
  request_id uuid REFERENCES booking_requests (id),
  owner_id text NOT NULL,
  renter_id text NOT NULL,
  price_month integer NOT NULL,
  status text NOT NULL DEFAULT 'agreed' CHECK (status IN ('agreed', 'stored', 'ended')),
  started_at date NOT NULL,
  ended_at date,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Prostor může mít jen jednu aktivní (neukončenou) rezervaci.
CREATE UNIQUE INDEX bookings_one_active ON bookings (space_id) WHERE status <> 'ended';
CREATE INDEX bookings_owner ON bookings (owner_id);
CREATE INDEX bookings_renter ON bookings (renter_id);

CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  author_id text NOT NULL,
  target_id text NOT NULL,
  thumbs_up boolean NOT NULL,
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (booking_id, author_id)
);
CREATE INDEX reviews_target ON reviews (target_id);
