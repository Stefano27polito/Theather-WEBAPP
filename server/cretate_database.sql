BEGIN TRANSACTION;

CREATE TABLE IF NOT EXISTS users (
  "id"           INTEGER PRIMARY KEY AUTOINCREMENT,
  "email"        TEXT UNIQUE NOT NULL,
  "name"         TEXT NOT NULL,
  "hash"         TEXT NOT NULL,
  "salt"         TEXT NOT NULL,
  "isAdmin"      INTEGER NOT NULL DEFAULT 0,
  "secret"       TEXT,
  "lastTotp" INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS seats (
  "id"       INTEGER PRIMARY KEY AUTOINCREMENT,
  "row"      TEXT NOT NULL,
  "number"   INTEGER NOT NULL,
  "category" TEXT NOT NULL CHECK(category IN ('normal','premium')),
  "reservationId" INTEGER REFERENCES booking(id) ON DELETE SET NULL,
  UNIQUE("row", "number")
);

CREATE TABLE IF NOT EXISTS booking (
  "id"        INTEGER PRIMARY KEY AUTOINCREMENT,
  "userId"    INTEGER NOT NULL REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS released_seats (
  "userId"     INTEGER NOT NULL REFERENCES users(id),
  "seatId"     INTEGER NOT NULL REFERENCES seats(id),
  "releasedAt" TEXT NOT NULL,
  PRIMARY KEY ("userId", "seatId")
);


--PASSWORD: pwd 

INSERT INTO users (email, name, hash, salt, isAdmin, secret, lastTotp) VALUES
  ('u1@p.it', 'User One',
   'bdfc78a4587c2b924070bc14695b00ed1c35cc91481caf8ad8830613b2abe09a',
   'd270641709234f48ee4d4b3adfcb2e4b',
   0, NULL, 0),

  ('u2@p.it', 'User Two',
   'bca04056b37a963c334e04e47e0cff411ad7154457ab91cb9e145cfc5eb76d16',
   '080862a7363ad17d1e62bc6212cff070',
   0, NULL, 0),

  ('a1@p.it', 'Admin One',
   'a632046e3bf1836c998d6fddcce0a27806d4bd5e2ca143e9775f679a5422f8bd',
   '14b83e458c21bf5c9115d48405656a2c',
   1, 'LXBSMDTMSP2I5XFXIYRGFVWSFI', 0),

  ('a2@p.it', 'Admin Two',
   'e290ad20b9dba3738e8778e0af7bc191112e7913f9434b9c6003f4e80f036d0f',
   'cfb2915f4d701fdfec099f6874f83358',
   1, 'LXBSMDTMSP2I5XFXIYRGFVWSFI', 0);


  -- Row A (premium 15 seats)
INSERT INTO seats (row, number, category) VALUES
  ('A',1,'premium'),('A',2,'premium'),('A',3,'premium'),('A',4,'premium'),
  ('A',5,'premium'),('A',6,'premium'),('A',7,'premium'),('A',8,'premium'),
  ('A',9,'premium'),('A',10,'premium'),('A',11,'premium'),('A',12,'premium'),
  ('A',13,'premium'),('A',14,'premium'),('A',15,'premium');

-- Row B (premium, 15 seats)
INSERT INTO seats (row, number, category) VALUES
  ('B',1,'premium'),('B',2,'premium'),('B',3,'premium'),('B',4,'premium'),
  ('B',5,'premium'),('B',6,'premium'),('B',7,'premium'),('B',8,'premium'),
  ('B',9,'premium'),('B',10,'premium'),('B',11,'premium'),('B',12,'premium'),
  ('B',13,'premium'),('B',14,'premium'),('B',15,'premium');

-- Row C (normal, 14 seats)
INSERT INTO seats (row, number, category) VALUES
  ('C',1,'normal'),('C',2,'normal'),('C',3,'normal'),('C',4,'normal'),
  ('C',5,'normal'),('C',6,'normal'),('C',7,'normal'),('C',8,'normal'),
  ('C',9,'normal'),('C',10,'normal'),('C',11,'normal'),('C',12,'normal'),
  ('C',13,'normal'),('C',14,'normal');

-- Row D (normal, 14 seats)
INSERT INTO seats (row, number, category) VALUES
  ('D',1,'normal'),('D',2,'normal'),('D',3,'normal'),('D',4,'normal'),
  ('D',5,'normal'),('D',6,'normal'),('D',7,'normal'),('D',8,'normal'),
  ('D',9,'normal'),('D',10,'normal'),('D',11,'normal'),('D',12,'normal'),
  ('D',13,'normal'),('D',14,'normal');

-- Row E (normal, 8 seats)
INSERT INTO seats (row, number, category) VALUES
  ('E',1,'normal'),('E',2,'normal'),('E',3,'normal'),('E',4,'normal'),
  ('E',5,'normal'),('E',6,'normal'),('E',7,'normal'),('E',8,'normal');

-- Row F (normal, 9 seats)
INSERT INTO seats (row, number, category) VALUES
  ('F',1,'normal'),('F',2,'normal'),('F',3,'normal'),('F',4,'normal'),
  ('F',5,'normal'),('F',6,'normal'),('F',7,'normal'),('F',8,'normal'),
  ('F',9,'normal');

-- Row G (normal, 9 seats)
INSERT INTO seats (row, number, category) VALUES
  ('G',1,'normal'),('G',2,'normal'),('G',3,'normal'),('G',4,'normal'),
  ('G',5,'normal'),('G',6,'normal'),('G',7,'normal'),('G',8,'normal'),
  ('G',9,'normal');

-- Row H (normal, 15 seats)
INSERT INTO seats (row, number, category) VALUES
  ('H',1,'normal'),('H',2,'normal'),('H',3,'normal'),('H',4,'normal'),
  ('H',5,'normal'),('H',6,'normal'),('H',7,'normal'),('H',8,'normal'),
  ('H',9,'normal'),('H',10,'normal'),('H',11,'normal'),('H',12,'normal'),
  ('H',13,'normal'),('H',14,'normal'),('H',15,'normal');

-- Row I (normal, 11 seats)
INSERT INTO seats (row, number, category) VALUES
  ('I',1,'normal'),('I',2,'normal'),('I',3,'normal'),('I',4,'normal'),
  ('I',5,'normal'),('I',6,'normal'),('I',7,'normal'),('I',8,'normal'),
  ('I',9,'normal'),('I',10,'normal'),('I',11,'normal');

-- Row J (normal, 15 seats)
INSERT INTO seats (row, number, category) VALUES
  ('J',1,'normal'),('J',2,'normal'),('J',3,'normal'),('J',4,'normal'),
  ('J',5,'normal'),('J',6,'normal'),('J',7,'normal'),('J',8,'normal'),
  ('J',9,'normal'),('J',10,'normal'),('J',11,'normal'),('J',12,'normal'),
  ('J',13,'normal'),('J',14,'normal'),('J',15,'normal');


-- prendo 4 prenotazioni, 2 per a1 e 2 per u1, in modo da avere sia prenotazioni di admin che di user
INSERT INTO booking (userId) VALUES
  (3),  -- id=1  a1@p.it
  (3),  -- id=2  a1@p.it
  (1),  -- id=3  u1@p.it
  (1);  -- id=4  u1@p.it

-- Reservation 1 (a1): A1, A2
UPDATE seats SET reservationId = 1 WHERE row='A' AND number IN (1,2);

-- Reservation 2 (a1): B1, B2, B3
UPDATE seats SET reservationId = 2 WHERE row='B' AND number IN (1,2,3);

-- Reservation 3 (u1): C1, C2, C3
UPDATE seats SET reservationId = 3 WHERE row='C' AND number IN (1,2,3);

-- Reservation 4 (u1): D1
UPDATE seats SET reservationId = 4 WHERE row='D' AND number=1;

COMMIT;
