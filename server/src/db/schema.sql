-- Tripnexa PostgreSQL schema. Safe to run repeatedly.

CREATE TABLE IF NOT EXISTS admins (
  id               SERIAL PRIMARY KEY,
  name             TEXT NOT NULL,
  email            TEXT NOT NULL UNIQUE,
  password_hash    TEXT NOT NULL,
  reset_token_hash TEXT,
  reset_expires    TIMESTAMPTZ,
  last_login_at    TIMESTAMPTZ,
  password_changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS destinations (
  id                SERIAL PRIMARY KEY,
  slug              TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  country           TEXT NOT NULL,
  region            TEXT NOT NULL CHECK (region IN ('domestic', 'international')),
  categories        TEXT[] NOT NULL DEFAULT '{}',
  short_description TEXT NOT NULL DEFAULT '',
  overview          TEXT NOT NULL DEFAULT '',
  best_time         TEXT NOT NULL DEFAULT '',
  attractions       JSONB NOT NULL DEFAULT '[]',
  things_to_do      JSONB NOT NULL DEFAULT '[]',
  travel_info       JSONB NOT NULL DEFAULT '[]',
  image             TEXT NOT NULL DEFAULT '',
  gallery           JSONB NOT NULL DEFAULT '[]',
  starting_price    NUMERIC(12,2) NOT NULL DEFAULT 0,
  map_query         TEXT NOT NULL DEFAULT '',
  is_featured       BOOLEAN NOT NULL DEFAULT false,
  is_published      BOOLEAN NOT NULL DEFAULT true,
  sort_order        INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS packages (
  id               SERIAL PRIMARY KEY,
  slug             TEXT NOT NULL UNIQUE,
  title            TEXT NOT NULL,
  destination_id   INTEGER REFERENCES destinations(id) ON DELETE SET NULL,
  destination_name TEXT NOT NULL DEFAULT '',
  region           TEXT NOT NULL CHECK (region IN ('domestic', 'international')),
  categories       TEXT[] NOT NULL DEFAULT '{}',
  duration_days    INTEGER NOT NULL CHECK (duration_days > 0),
  duration_nights  INTEGER NOT NULL CHECK (duration_nights >= 0),
  price            NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  original_price   NUMERIC(12,2),
  image            TEXT NOT NULL DEFAULT '',
  gallery          JSONB NOT NULL DEFAULT '[]',
  overview         TEXT NOT NULL DEFAULT '',
  highlights       JSONB NOT NULL DEFAULT '[]',
  itinerary        JSONB NOT NULL DEFAULT '[]',
  hotels           JSONB NOT NULL DEFAULT '[]',
  meals            TEXT NOT NULL DEFAULT '',
  transport        TEXT NOT NULL DEFAULT '',
  activities       JSONB NOT NULL DEFAULT '[]',
  inclusions       JSONB NOT NULL DEFAULT '[]',
  exclusions       JSONB NOT NULL DEFAULT '[]',
  important_info   JSONB NOT NULL DEFAULT '[]',
  visa_info        TEXT NOT NULL DEFAULT '',
  faqs             JSONB NOT NULL DEFAULT '[]',
  is_featured      BOOLEAN NOT NULL DEFAULT false,
  is_published     BOOLEAN NOT NULL DEFAULT true,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS packages_destination_idx ON packages(destination_id);
CREATE INDEX IF NOT EXISTS packages_region_idx ON packages(region);

CREATE TABLE IF NOT EXISTS enquiries (
  id             SERIAL PRIMARY KEY,
  type           TEXT NOT NULL CHECK (type IN ('booking', 'custom', 'contact')),
  status         TEXT NOT NULL DEFAULT 'new'
                 CHECK (status IN ('new', 'contacted', 'follow_up', 'confirmed', 'cancelled')),
  full_name      TEXT NOT NULL,
  email          TEXT NOT NULL,
  phone          TEXT NOT NULL DEFAULT '',
  package_id     INTEGER REFERENCES packages(id) ON DELETE SET NULL,
  package_title  TEXT NOT NULL DEFAULT '',
  destination    TEXT NOT NULL DEFAULT '',
  departure_city TEXT NOT NULL DEFAULT '',
  travel_date    DATE,
  return_date    DATE,
  adults         INTEGER NOT NULL DEFAULT 1,
  children       INTEGER NOT NULL DEFAULT 0,
  budget         TEXT NOT NULL DEFAULT '',
  travel_type    TEXT NOT NULL DEFAULT '',
  subject        TEXT NOT NULL DEFAULT '',
  message        TEXT NOT NULL DEFAULT '',
  notes          JSONB NOT NULL DEFAULT '[]',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS enquiries_status_idx ON enquiries(status);
CREATE INDEX IF NOT EXISTS enquiries_created_idx ON enquiries(created_at DESC);

CREATE TABLE IF NOT EXISTS payments (
  id                  SERIAL PRIMARY KEY,
  enquiry_id          INTEGER REFERENCES enquiries(id) ON DELETE SET NULL,
  package_id          INTEGER REFERENCES packages(id) ON DELETE SET NULL,
  package_title       TEXT NOT NULL DEFAULT '',
  customer_name       TEXT NOT NULL,
  email               TEXT NOT NULL,
  phone               TEXT NOT NULL DEFAULT '',
  travellers          INTEGER NOT NULL DEFAULT 1,
  travel_date         DATE,
  package_total       INTEGER NOT NULL,          -- in paise
  amount              INTEGER NOT NULL,          -- charged now, in paise
  currency            TEXT NOT NULL DEFAULT 'INR',
  status              TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'failed', 'refunded')),
  razorpay_order_id   TEXT UNIQUE,
  razorpay_payment_id TEXT,
  razorpay_signature  TEXT,
  failure_reason      TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS testimonials (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  location     TEXT NOT NULL DEFAULT '',
  destination  TEXT NOT NULL DEFAULT '',
  package_id   INTEGER REFERENCES packages(id) ON DELETE SET NULL,
  rating       INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  review       TEXT NOT NULL,
  image        TEXT NOT NULL DEFAULT '',
  is_demo      BOOLEAN NOT NULL DEFAULT true,
  is_published BOOLEAN NOT NULL DEFAULT true,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS banners (
  id         SERIAL PRIMARY KEY,
  title      TEXT NOT NULL,
  subtitle   TEXT NOT NULL DEFAULT '',
  image      TEXT NOT NULL,
  cta_label  TEXT NOT NULL DEFAULT '',
  cta_link   TEXT NOT NULL DEFAULT '',
  placement  TEXT NOT NULL DEFAULT 'hero' CHECK (placement IN ('hero', 'promo')),
  is_active  BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscribers (
  id         SERIAL PRIMARY KEY,
  email      TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
