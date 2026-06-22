import db from './db.js';
import dayjs from 'dayjs';

db.run('PRAGMA foreign_keys = ON;');

const WAITING_TIME = 40;

const nowIso = () => dayjs().toISOString();
const waitingThresholdIso = () => dayjs().subtract(WAITING_TIME, 'second').toISOString();

const seatIdsParam = (seatIds) => JSON.stringify(seatIds);

// Remember release
const saveReleasedSeat = (userId, seatId, releasedAt) => {
  return new Promise((resolve, reject) => {
    const sqlReleased = 
    `UPDATE released_seats SET releasedAt = ?
      WHERE userId = ? AND seatId = ?`;

    db.run(sqlReleased, [releasedAt, userId, seatId], function (err) {
      if (err) {
        reject(err);
      } else if (this.changes === 0) {
        const sqlInsertReleased = 'INSERT INTO released_seats(userId, seatId, releasedAt) VALUES(?, ?, ?)';
        db.run(sqlInsertReleased, [userId, seatId, releasedAt], (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      } else {
        resolve();
      }
    });
  });
};

// Map seat row
const convertSeatFromDbRecord = (dbRecord) => {
  const seat = {};
  seat.id = dbRecord.id;
  seat.row = dbRecord.row;
  seat.number = dbRecord.number;
  seat.category = dbRecord.category;
  seat.reservationId = dbRecord.reservationId;
  seat.userId = dbRecord.userId;
  seat.booked = dbRecord.reservationId !== null;
  return seat;
};

// List seats
const listSeats = () => {
  return new Promise((resolve, reject) => {
    const sql = 
    ` SELECT s.id, s.row, s.number, s.category, r.id AS reservationId, r.userId
      FROM seats s
      LEFT JOIN booking r ON r.id = s.reservationId
      ORDER BY s.row, s.number`;

    db.all(sql, [], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        const seats = rows.map(convertSeatFromDbRecord);
        resolve(seats);
      }
    });
  });
};

// List bookings
const listReservations = (userId) => {
  return new Promise((resolve, reject) => {
    const sql = 
    `SELECT r.id, r.userId, u.name AS userName,
             s.id AS seatId, s.row, s.number, s.category
      FROM booking r
      JOIN users u ON u.id = r.userId
      LEFT JOIN seats s ON s.reservationId = r.id
      WHERE (? IS NULL OR r.userId = ?)
      ORDER BY r.id DESC, s.row, s.number`;

    const filterUserId = userId === undefined ? null : userId;

    db.all(sql, [filterUserId, filterUserId], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        // Convert JOIN rows into reservations with nested seats
        const reservations = [];

        rows.map((e) => {
          let reservation = reservations.filter((r) => r.id === e.id)[0];

          if (!reservation) {
            reservation = {
              id: e.id,
              userId: e.userId,
              userName: e.userName,
              seats: []
            };
            reservations.push(reservation);
          }

          if (e.seatId !== null) {
            reservation.seats.push({
              id: e.seatId,
              row: e.row,
              number: e.number,
              category: e.category
            });
          }
        });

        resolve(reservations);
      }
    });
  });
};

// Get booking
const getReservation = (reservationId) => {
  return new Promise((resolve, reject) => {
    const sql = 
    `SELECT r.id, r.userId, u.name AS userName,
             s.id AS seatId, s.row, s.number, s.category
      FROM booking r
      JOIN users u ON u.id = r.userId
      LEFT JOIN seats s ON s.reservationId = r.id
      WHERE r.id = ?
      ORDER BY s.row, s.number`;

    db.all(sql, [reservationId], (err, rows) => {
      if (err) {
        reject(err);
      } else if (rows.length === 0) {
        resolve({ error: 'Reservation not found.' });
      } else {
        const reservation = {
          id: rows[0].id,
          userId: rows[0].userId,
          userName: rows[0].userName,
          seats: rows
            .filter((e) => e.seatId !== null)
            .map((e) => ({
              id: e.seatId,
              row: e.row,
              number: e.number,
              category: e.category
            }))
        };

        resolve(reservation);
      }
    });
  });
};

// Check seats
const checkSeatsAvailability = (userId, seatIds, reservationId) => {
  return new Promise((resolve, reject) => {
    if (seatIds.length === 0) {
      resolve({ error: 'At least one seat must be selected.' });
      return;
    }

    const uniqueSeatIds = seatIds.filter((seatId, index, ids) => ids.indexOf(seatId) === index);

    if (uniqueSeatIds.length !== seatIds.length) {
      resolve({ error: 'The same seat cannot be selected more than once.' });
      return;
    }

// While editing, seats already in THIS reservation are allowed.
    const reservationIdFilter = reservationId ?? null;
    const sqlReservedSeats = 
    ` SELECT s.id, s.row, s.number, s.reservationId
      FROM seats s
      WHERE s.id IN (SELECT value FROM json_each(?))
        AND s.reservationId IS NOT NULL
        AND (? IS NULL OR s.reservationId <> ?)`;

    db.all(sqlReservedSeats, [seatIdsParam(seatIds), reservationIdFilter, reservationIdFilter], (err, rows) => {
      if (err) {
        reject(err);
      } else if (rows.length > 0) {
        resolve({ error: 'Some selected seats are already reserved.', seats: rows });
      } else {
        const sqlExistingSeats = 
        ` SELECT id
          FROM seats
          WHERE id IN (SELECT value FROM json_each(?))`;

        db.all(sqlExistingSeats, [seatIdsParam(seatIds)], (err, rows) => {
          if (err) {
            reject(err);
          } else if (rows.length !== seatIds.length) {
            resolve({ error: 'Some selected seats do not exist.' });
          } else {
            // Enforce the waiting time after a user releases seats.
            const sqlReleased = 
            ` SELECT s.id, s.row, s.number
              FROM released_seats rs
              JOIN seats s ON s.id = rs.seatId
              WHERE rs.userId = ?
                AND rs.seatId IN (SELECT value FROM json_each(?))
                AND rs.releasedAt > ?`;

            db.all(sqlReleased, [userId, seatIdsParam(seatIds), waitingThresholdIso()], (err, rows) => {
              if (err) {
                reject(err);
              } else if (rows.length > 0) {
                resolve({ error: 'Too early to re-reserve some released seats.', seats: rows });
              } else {
                resolve(true);
              }
            });
          }
        });
      }
    });
  });
};

// Manual booking
const addReservation = (userId, seatIds) => {
  return new Promise((resolve, reject) => {
    checkSeatsAvailability(userId, seatIds).then((available) => {
      if (available !== true) {
        resolve(available);
      } else {
        const sql = 'INSERT INTO booking(userId) VALUES(?)';

        db.run(sql, [userId], function (err) {
          if (err) {
            reject(err);
          } else {
            const reservationId = this.lastID;
            const sqlSeat = 
            ` UPDATE seats
              SET reservationId = ?
              WHERE id IN (SELECT value FROM json_each(?))`;

            db.run(sqlSeat, [reservationId, seatIdsParam(seatIds)], function (err) {
              if (err) {
                reject(err);
              } else {
                resolve(reservationId);
              }
            });
          }
        });
      }
    }).catch((err) => reject(err));
  });
};

// Free seats
const listAvailableSeatsByCategory = (userId, category) => {
  return new Promise((resolve, reject) => {
    const sql = 
    ` SELECT s.id, s.row, s.number, s.category
      FROM seats s
      LEFT JOIN released_seats rel
        ON rel.seatId = s.id
       AND rel.userId = ?
       AND rel.releasedAt > ?
      WHERE s.category = ?
        AND s.reservationId IS NULL
        AND rel.seatId IS NULL
      ORDER BY s.row, s.number`;

    db.all(sql, [userId, waitingThresholdIso(), category], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Auto booking
const addReservationByCategory = (userId, category, numberOfSeats) => {
  return new Promise((resolve, reject) => {
    listAvailableSeatsByCategory(userId, category).then((seats) => {
      if (seats.length < numberOfSeats) {
        resolve({ error: `Not enough ${category} seats available.` });
      } else {
        // Prefer same-row seats when automatic assignment can do it
        const rowWithEnoughSeats = seats
          .map((s) => s.row)
          .filter((row, index, rows) => rows.indexOf(row) === index)
          .map((row) => seats.filter((s) => s.row === row))
          .filter((seatsInRow) => seatsInRow.length >= numberOfSeats)[0];

        const selectedSeats = (rowWithEnoughSeats || seats).slice(0, numberOfSeats);

        addReservation(userId, selectedSeats.map((s) => s.id))
          .then((reservationId) => resolve(reservationId))
          .catch((err) => reject(err));
      }
    }).catch((err) => reject(err));
  });
};

// Update booking
const updateReservation = (reservationId, userId, isAdmin, seatIds) => {
  return new Promise((resolve, reject) => {
    const sqlReservation = 'SELECT * FROM booking WHERE id = ?';

    db.get(sqlReservation, [reservationId], (err, reservation) => {
      if (err) {
        reject(err);
      } else if (reservation === undefined) {
        resolve({ error: 'Reservation not found.' });
      } else if (!isAdmin && reservation.userId !== userId) {
        resolve({ error: 'Not authorized to update this reservation.' });
      } else {
// Waiting-time checks belong to the reservation owner    
 checkSeatsAvailability(reservation.userId, seatIds, reservationId).then((available) => {
          if (available !== true) {
            resolve(available);
          } else {
            const sqlCurrentSeats = 'SELECT id AS seatId FROM seats WHERE reservationId = ?';

            db.all(sqlCurrentSeats, [reservationId], (err, rows) => {
              if (err) {
                reject(err);
              } else {
                const oldSeatIds = rows.map((e) => e.seatId);
                const releasedSeatIds = oldSeatIds.filter((seatId) => !seatIds.includes(seatId));
                const releasedAt = nowIso();

                Promise.all(releasedSeatIds.map((seatId) => saveReleasedSeat(reservation.userId, seatId, releasedAt)))
                  .then(() => {
                    db.run('UPDATE seats SET reservationId = NULL WHERE reservationId = ?', [reservationId], function (err) {
                      if (err) {
                        reject(err);
                      } else {
                        const sqlSeat = `
                          UPDATE seats
                          SET reservationId = ?
                          WHERE id IN (SELECT value FROM json_each(?))
                        `;

                        db.run(sqlSeat, [reservationId, seatIdsParam(seatIds)], function (err) {
                          if (err) {
                            reject(err);
                          } else {
                            resolve(this.changes);
                          }
                        });
                      }
                    });
                  })
                  .catch((err) => reject(err));
              }
            });
          }
        }).catch((err) => reject(err));
      }
    });
  });
};

// Delete booking
const deleteReservation = (reservationId, userId, isAdmin) => {
  return new Promise((resolve, reject) => {
    const sqlReservation = 'SELECT * FROM booking WHERE id = ?';

    db.get(sqlReservation, [reservationId], (err, reservation) => {
      if (err) {
        reject(err);
      } else if (reservation === undefined) {
        resolve({ error: 'Reservation not found.' });
      } else if (!isAdmin && reservation.userId !== userId) {
        resolve({ error: 'Not authorized to delete this reservation.' });
      } else {
        const sqlSeats = 'SELECT id AS seatId FROM seats WHERE reservationId = ?';

        db.all(sqlSeats, [reservationId], (err, rows) => {
          if (err) {
            reject(err);
          } else {
            const releasedAt = nowIso();

            Promise.all(rows.map((e) => saveReleasedSeat(reservation.userId, e.seatId, releasedAt)))
              .then(() => {
                db.run('UPDATE seats SET reservationId = NULL WHERE reservationId = ?', [reservationId], function (err) {
                  if (err) {
                    reject(err);
                  } else {
                    db.run('DELETE FROM booking WHERE id = ?', [reservationId], function (err) {
                      if (err) {
                        reject(err);
                      } else {
                        resolve(this.changes);
                      }
                    });
                  }
                });
              })
              .catch((err) => reject(err));
          }
        });
      }
    });
  });
};

export default {
  listSeats,
  listReservations,
  getReservation,
  checkSeatsAvailability,
  addReservation,
  listAvailableSeatsByCategory,
  addReservationByCategory,
  updateReservation,
  deleteReservation
};
