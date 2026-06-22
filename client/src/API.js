'use strict';

const URL = 'http://localhost:3001/api';

// Turn non-2xx HTTP responses into rejected promises
function getJson(httpResponsePromise) {
  return new Promise((resolve, reject) => {
    httpResponsePromise.then((response) => {
        if (response.ok) {
          response.json()
            .then((json) => resolve(json))
            .catch(() => reject({ error: 'Cannot parse server response.' }));
        } else {
          response.json()
            .then((obj) => reject(obj))
            .catch(() => reject({ error: 'Cannot parse server response.' }));
        }
      })
      .catch(() => reject({ error: 'Cannot communicate with the server.' }));
  });
}

const getSeats = async () => {
  return getJson(fetch(URL + '/seats'));
};

// credentials for auth requests
const getReservations = async () => {
  return getJson(fetch(URL + '/reservations', {
    credentials: 'include'
  }));
};

// Manual reservation from seats selected on the map
const createReservation = async (seatIds) => {
  return getJson(fetch(URL + '/reservations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({ seatIds })
  }));
};

// Automatic reservation: the server chooses seats by category and amount
const createReservationByAssignment = async (category, numberOfSeats) => {
  return getJson(fetch(URL + '/reservations/assignment', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({ category, numberOfSeats })
  }));
};

// Replace all seats of an existing reservation
const updateReservation = async (reservationId, seatIds) => {
  return getJson(fetch(URL + `/reservations/${reservationId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({ seatIds })
  }));
};

// The server checks ownership or admin+TOTP authorization
const deleteReservation = async (reservationId) => {
  return getJson(fetch(URL + `/reservations/${reservationId}`, {
    method: 'DELETE',
    credentials: 'include'
  }));
};

// Creates a Passport session if credentials are valid
const logIn = async (credentials) => {
  return getJson(fetch(URL + '/sessions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify(credentials)
  }));
};

// Used to check whether the browser already has a valid session
const getUserInfo = async () => {
  return getJson(fetch(URL + '/sessions/current', {
    credentials: 'include'
  }));
};

// Destroys the Passport session on the server
const logOut = async () => {
  return new Promise((resolve, reject) => {
    fetch(URL + '/sessions/current', {
      method: 'DELETE',
      credentials: 'include'
    })
      .then((response) => {
        if (response.ok)
          resolve(null);
        else
          reject({ error: 'Logout failed.' });
      })
      .catch(() => reject({ error: 'Cannot communicate with the server.' }));
  });
};

// Marks the current session as TOTP-authenticated
const totpVerify = async (totpCode) => {
  return getJson(fetch(URL + '/login-totp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({ code: totpCode })
  }));
};

const API = {
  getSeats,
  getReservations,
  createReservation,
  createReservationByAssignment,
  updateReservation,
  deleteReservation,
  logIn,
  getUserInfo,
  logOut,
  totpVerify
};

export default API;
