-- Выполняется при каждом запуске сервера, поэтому только IF NOT EXISTS.
CREATE TABLE IF NOT EXISTS settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  shop text NOT NULL DEFAULT '',
  seq int NOT NULL DEFAULT 0            -- последний выданный номер заказ-наряда
);
INSERT INTO settings DEFAULT VALUES ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS clients (
  id text PRIMARY KEY,
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  version int NOT NULL DEFAULT 1,       -- растёт при каждой правке: защита от затирания чужих изменений
  pos bigint GENERATED ALWAYS AS IDENTITY -- порядок добавления
);
CREATE TABLE IF NOT EXISTS cars (
  client_id text NOT NULL REFERENCES clients ON DELETE CASCADE,
  id text NOT NULL,
  pos int NOT NULL,
  plate text NOT NULL DEFAULT '',
  model text NOT NULL DEFAULT '',
  vin text NOT NULL DEFAULT '',
  PRIMARY KEY (client_id, id)
);
CREATE TABLE IF NOT EXISTS masters (
  id text PRIMARY KEY,
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  percent numeric NOT NULL DEFAULT 0 CHECK (percent BETWEEN 0 AND 100),
  version int NOT NULL DEFAULT 1,
  pos bigint GENERATED ALWAYS AS IDENTITY
);
CREATE TABLE IF NOT EXISTS orders (
  id text PRIMARY KEY,
  num int NOT NULL UNIQUE,
  date date NOT NULL,
  client_id text NOT NULL REFERENCES clients,
  car_id text NOT NULL DEFAULT '',      -- без внешнего ключа: авто могли удалить из карточки клиента
  car text NOT NULL DEFAULT '',         -- авто текстом из старых копий кабинета
  master_id text REFERENCES masters,
  status text NOT NULL CHECK (status IN ('Новый', 'В работе', 'Готов', 'Выдан')),
  version int NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS orders_client ON orders (client_id);
CREATE INDEX IF NOT EXISTS orders_master ON orders (master_id);
CREATE TABLE IF NOT EXISTS order_lines (
  order_id text NOT NULL REFERENCES orders ON DELETE CASCADE,
  pos int NOT NULL,
  type text NOT NULL CHECK (type IN ('Работа', 'Запчасть')),
  name text NOT NULL,
  qty numeric NOT NULL CHECK (qty >= 0),
  price numeric NOT NULL CHECK (price >= 0),
  PRIMARY KEY (order_id, pos)
);
CREATE TABLE IF NOT EXISTS payments (
  order_id text NOT NULL REFERENCES orders ON DELETE CASCADE,
  pos int NOT NULL,
  date date NOT NULL,
  amount numeric NOT NULL CHECK (amount >= 0),
  PRIMARY KEY (order_id, pos)
);
CREATE TABLE IF NOT EXISTS expenses (
  id text PRIMARY KEY,
  date date NOT NULL,
  title text NOT NULL,
  amount numeric NOT NULL CHECK (amount >= 0),
  version int NOT NULL DEFAULT 1,
  pos bigint GENERATED ALWAYS AS IDENTITY
);

CREATE TABLE IF NOT EXISTS users (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  login text NOT NULL UNIQUE,
  pass text NOT NULL,                   -- scrypt: соль:хеш
  role text NOT NULL CHECK (role IN ('owner', 'master')),
  master_id text REFERENCES masters ON DELETE CASCADE,
  CHECK ((role = 'master') = (master_id IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,          -- сам токен только в cookie
  user_id int NOT NULL REFERENCES users ON DELETE CASCADE,
  expires timestamptz NOT NULL
);

-- Журнал: кто, когда и что изменил. Только добавление; вход мастера могут удалить, поэтому логин текстом.
CREATE TABLE IF NOT EXISTS audit (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  login text NOT NULL,
  kind text NOT NULL,
  key text NOT NULL DEFAULT '',
  before jsonb,                         -- NULL: запись создана
  after jsonb                           -- NULL: запись удалена
);
CREATE INDEX IF NOT EXISTS audit_key ON audit (kind, key);
