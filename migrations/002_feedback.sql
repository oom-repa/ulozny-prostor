-- Zpětná vazba z appky a poptávky z hledání bez výsledku.
-- Nikdy sem neukládat obsah, který uživatel vložil do appky (inzeráty, žádosti) – jen to, co sám napsal do zpětné vazby.

CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('bug', 'idea', 'impression', 'question')),
  message text NOT NULL DEFAULT '',
  -- Odpověď na otázku ve správnou chvíli: klíč otázky a palec.
  question text,
  thumbs_up boolean,
  author text NOT NULL DEFAULT '',  -- „Kdo jste“ (demo účet je sdílený)
  ref text NOT NULL DEFAULT '',     -- ?od=jmeno z odkazu (cookie)
  page_url text NOT NULL DEFAULT '',
  app_version text NOT NULL DEFAULT '',
  user_id text,
  user_email text NOT NULL DEFAULT '',
  user_role text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  viewport text NOT NULL DEFAULT '',
  console_error text NOT NULL DEFAULT '',
  github_issue_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX feedback_created ON feedback (created_at DESC);

-- Poptávka: co a kde chce někdo uskladnit, když hledání nic nenašlo (ukazuje, kde chybí nabídka).
CREATE TABLE demands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  what_text text NOT NULL,
  city text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  type text,
  area_min numeric(7, 1),
  area_max numeric(7, 1),
  price_max integer,
  user_id text,
  ref text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX demands_city ON demands (city, created_at DESC);
