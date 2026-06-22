'use strict';

const sqlite = require('sqlite3');
const path = require('path');

const db = new sqlite.Database(path.join(__dirname, 'theater.db'), (err) => {
  if (err) throw err;
});

module.exports = db;
