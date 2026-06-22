import db from './db.js';
import crypto from 'crypto';

db.run('PRAGMA foreign_keys = ON;');

// Find user by id
const getUserById = (id) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM users WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        reject(err);
      } else if (row === undefined) {
        resolve({ error: 'User not found' });
      } else {
        const user = {
          id: row.id,
          username: row.email,
          name: row.name,
          isAdmin: row.isAdmin,
          secret: row.secret,
          lastTotpStep: row.lastTotp
        };
        resolve(user);
      }
    });
  });
};

// Check login credentials
const getUser = (email, password) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM users WHERE email = ?';
    db.get(sql, [email], (err, row) => {
      if (err) {
        reject(err);
      } else if (row === undefined) {
        resolve(false);
      } else {
        const user = {
          id: row.id,
          username: row.email,
          name: row.name,
          isAdmin: row.isAdmin,
          secret: row.secret,
          lastTotpStep: row.lastTotp
        };

        const salt = row.salt;

        crypto.scrypt(password, salt, 32, (err, hashedPassword) => {
          if (err) {
            reject(err);
          }

          const passwordHex = Buffer.from(row.hash, 'hex');

          if (!crypto.timingSafeEqual(passwordHex, hashedPassword))
            resolve(false);
          else
            resolve(user);
        });
      }
    });
  });
};

// Save the last accepted TOTP time-step 
const updateLastTotpStep = (userId, lastTotpStep) => {
  return new Promise((resolve, reject) => {
    const sql = 'UPDATE users SET lastTotp = ? WHERE id = ?';
    db.run(sql, [lastTotpStep, userId], function (err) {
      if (err) {
        reject(err);
      }
      if (this.changes !== 1) {
        resolve({ error: 'User not found' });
      } else {
        resolve(this.changes);
      }
    });
  });
};

export default { getUserById, getUser, updateLastTotpStep };
