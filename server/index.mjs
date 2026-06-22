import express from 'express';
import morgan from 'morgan';
import { check, validationResult } from 'express-validator';
import cors from 'cors';

import passport from 'passport';
import LocalStrategy from 'passport-local';
import session from 'express-session';

import { TOTP } from 'otpauth';

import dao from './dao.mjs';
import userDao from './dao_user.mjs';

const app = express();
const port = 3001;

const corsOptions = {
  origin: 'http://localhost:5173',
  credentials: true,
};
app.use(cors(corsOptions));

app.use(morgan('dev'));
app.use(express.json());

// Passport local login strategy.
passport.use(new LocalStrategy(
  function(username, password, done) {
    userDao.getUser(username, password).then((user) => {
      if (!user)
        return done(null, false, { message: 'Incorrect username or password.' });

      return done(null, user);
    });
  }
));

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  userDao.getUserById(id)
    .then(user => {
      done(null, user);
    }).catch(err => {
      done(err, null);
    });
});


// Validate TOTP 
function verifyTotpToken(user, token) {
  const totp = new TOTP({
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: user.secret
  });

  const delta = totp.validate({ token, window: 1 });
  if (delta === null)
    return false;

  const currentCounter = totp.counter();
  const actualStep = currentCounter + delta;

  if (actualStep <= user.lastTotpStep)
    return false;

  user.lastTotpStep = actualStep;
  return true;
}

const isLoggedIn = (req, res, next) => {
  if (req.isAuthenticated())
    return next();

  return res.status(401).json({ error: 'Not authenticated' });
};

// Send only non-sensitive user fields to the client
function clientUserInfo(req) {
  const user = req.user;
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    isAdmin: user.isAdmin,
    canDoTotp: user.secret ? true : false,
    isTotp: req.session.method === 'totp'
  };
}

function canActAsAdmin(req) {
  return req.user.isAdmin && req.session.method === 'totp';
}

function cannotActAsAdmin(req, res, next) {
  if (!canActAsAdmin(req))
    return next();

  return res.status(403).json({ error: 'Admins cannot create personal reservations while using TOTP.' });
}

app.use(session({
  secret: 'wge8d239bwd93rkskb',
  resave: false,
  saveUninitialized: false
}));

app.use(passport.initialize());
app.use(passport.session());

// GET /api/seats
app.get('/api/seats', async (req, res) => {
  try {
    const seats = await dao.listSeats();
    res.json(seats);
  } catch (err) {
    console.log(err);
    res.status(500).end();
  }
});

// GET /api/reservations
app.get('/api/reservations', isLoggedIn, async (req, res) => {
  try {
    const reservations = canActAsAdmin(req) ? await dao.listReservations() : await dao.listReservations(req.user.id);

    res.json(reservations);
  } catch (err) {
    console.log(err);
    res.status(500).end();
  }
});

// GET /api/reservations/<id>
app.get('/api/reservations/:id', isLoggedIn, [check('id').isInt()], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(422).json({ errors: errors.array() });

  try {
    const reservation = await dao.getReservation(req.params.id);

    if (reservation.error)
      return res.status(404).json(reservation);

    if (!canActAsAdmin(req) && reservation.userId !== req.user.id)
      return res.status(403).json({ error: 'Not authorized' });

    res.json(reservation);
  } catch (err) {
    console.log(err);
    res.status(500).end();
  }
});

// POST /api/reservations
app.post('/api/reservations', isLoggedIn, cannotActAsAdmin, [
  check('seatIds').isArray({ min: 1 }),
  check('seatIds.*').isInt({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(422).json({ errors: errors.array() });

  try {
    const result = await dao.addReservation(req.user.id, req.body.seatIds);

    if (result.error)
      return res.status(409).json(result);

    res.status(201).json({ reservationId: result });
  } catch (err) {
    console.log(err);
    res.status(503).json({ error: 'Database error during the creation of reservation.' });
  }
});

// POST /api/reservations/assignment
app.post('/api/reservations/assignment', isLoggedIn, cannotActAsAdmin, [
  check('category').isIn(['normal', 'premium']),
  check('numberOfSeats').isInt({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(422).json({ errors: errors.array() });

  try {
    const result = await dao.addReservationByCategory(req.user.id, req.body.category, req.body.numberOfSeats);

    if (result.error)
      return res.status(409).json(result);

    res.status(201).json({ reservationId: result });
  } catch (err) {
    console.log(err);
    res.status(503).json({ error: 'Database error during the creation of reservation.' });
  }
});

// PUT /api/reservations/<id>
app.put('/api/reservations/:id', isLoggedIn, [
  check('id').isInt(),
  check('seatIds').isArray({ min: 1 }),
  check('seatIds.*').isInt({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(422).json({ errors: errors.array() });

  try {
    const result = await dao.updateReservation(req.params.id, req.user.id, canActAsAdmin(req), req.body.seatIds);

    if (result.error) {
      if (result.error === 'Reservation not found.')
        return res.status(404).json(result);
      if (result.error === 'Not authorized to update this reservation.')
        return res.status(403).json(result);
      return res.status(409).json(result);
    }

    res.json(result);
  } catch (err) {
    console.log(err);
    res.status(503).json({ error: `Database error during the update of reservation ${req.params.id}.` });
  }
});

// DELETE /api/reservations/<id>
app.delete('/api/reservations/:id', isLoggedIn, [
  check('id').isInt()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(422).json({ errors: errors.array() });

  try {
    const result = await dao.deleteReservation(req.params.id, req.user.id, canActAsAdmin(req));

    if (result.error) {
      if (result.error === 'Reservation not found.')
        return res.status(404).json(result);
      if (result.error === 'Not authorized to delete this reservation.')
        return res.status(403).json(result);
      return res.status(409).json(result);
    }

    res.json(result);
  } catch (err) {
    console.log(err);
    res.status(503).json({ error: `Database error during the deletion of reservation ${req.params.id}.` });
  }
});

// POST /api/sessions
app.post('/api/sessions', function(req, res, next) {
  passport.authenticate('local', (err, user, info) => {
    if (err)
      return next(err);
    if (!user)
      return res.status(401).json({ error: info });

    req.login(user, (err) => {
      if (err)
        return next(err);

      return res.json(clientUserInfo(req));
    });
  })(req, res, next);
});

// POST /api/login-totp
app.post('/api/login-totp', isLoggedIn, async (req, res) => {
  if (!req.user.secret)
    return res.status(400).json({ error: 'Cannot authenticate with TOTP' });

  const success = verifyTotpToken(req.user, req.body.code);
  if (success) {
    req.session.method = 'totp';

    try {
      await userDao.updateLastTotpStep(req.user.id, req.user.lastTotpStep);
    } catch (err) {
      console.log(err);
      return res.status(503).json({ error: 'Database error' });
    }

    return res.json({ otp: 'authorized' });
  } else {
    return res.status(401).json({ error: 'Cannot authenticate with TOTP' });
  }
});

// GET /api/sessions/current
app.get('/api/sessions/current', (req, res) => {
  if (req.isAuthenticated())
    res.status(200).json(clientUserInfo(req));
  else
    res.status(401).json({ error: 'Unauthenticated user!' });
});

// DELETE /api/sessions/current
app.delete('/api/sessions/current', (req, res) => {
  req.logout(() => {
    res.end();
  });
});

app.listen(port, (err) => {
  if (err)
    console.log(err);
  else
    console.log(`theater-server listening at http://localhost:${port}`);
});
