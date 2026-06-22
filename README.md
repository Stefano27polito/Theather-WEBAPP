[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/qm-fpFT_)
# Exam #1: "Theater Seats"
## Student: s346910 STERNATIVO STEFANO PIETRO

## React Client Application Routes

- Route `/`: home page with the public read-only theater seat map. Anybody can access it.
- Route `/reservations`: page for showing and managing reservations. Only authenticated users can access it. Standard users see their own reservations; admins authenticated with TOTP see all reservations.
- Route `/login`: login form. If the authenticated user can use TOTP, this route also shows the TOTP form needed to enable admin mode.
- Route `*`: page for nonexisting URLs (Not Found page).

## API Server

- POST `/api/sessions`
  - Description: authenticate the user who is trying to login.
  - Request body: credentials of the user who is trying to login.
  ```json
  { "username": "u1@p.it", "password": "pwd" }
  ```
  - Response: 200 OK (success)
  - Response body: authenticated user.
  ```json
  {
    "id": 1,
    "username": "u1@p.it",
    "name": "User One",
    "isAdmin": 0,
    "canDoTotp": false,
    "isTotp": false
  }
  ```
  - Error responses: 401 Unauthorized (login failed), 500 Internal Server Error (generic error)

- GET `/api/sessions/current`
  - Description: check if current user is logged in and get his data.
  - Request body: _None_
  - Response: 200 OK (success)
  - Response body: authenticated user.
  ```json
  {
    "id": 1,
    "username": "u1@p.it",
    "name": "User One",
    "isAdmin": 0,
    "canDoTotp": false,
    "isTotp": false
  }
  ```
  - Error responses: 401 Unauthorized (user is not logged in)

- DELETE `/api/sessions/current`
  - Description: logout current user.
  - Request body: _None_
  - Response: 200 OK (success)
  - Response body: _None_
  - Error responses: 500 Internal Server Error (generic error)

- POST `/api/login-totp`
  - Description: perform 2FA through a TOTP code. This enables admin mode for users having a TOTP secret.
  - Request body: TOTP code.
  ```json
  { "code": "123456" }
  ```
  - Response: 200 OK (success)
  - Response body: fixed JSON object in case of success.
  ```json
  { "otp": "authorized" }
  ```
  - Error responses: 400 Bad Request (user cannot authenticate with TOTP), 401 Unauthorized (wrong TOTP code or user not logged in), 503 Service Unavailable (database error)

- GET `/api/seats`
  - Description: get the full list of theater seats, including their booking status. This API is public.
  - Request body: _None_
  - Response: 200 OK (success)
  - Response body: array of objects, each describing one seat.
  ```json
  [
    {
      "id": 1,
      "row": "A",
      "number": 1,
      "category": "premium",
      "reservationId": 1,
      "userId": 3,
      "booked": true
    },
    {
      "id": 31,
      "row": "C",
      "number": 1,
      "category": "normal",
      "reservationId": 3,
      "userId": 1,
      "booked": true
    }
  ]
  ```
  - Error responses: 500 Internal Server Error (generic error)

- GET `/api/reservations`
  - Description: get reservations. Standard users get only their own reservations; admins authenticated with TOTP get all reservations.
  - Request body: _None_
  - Response: 200 OK (success)
  - Response body: array of objects, each describing one reservation.
  ```json
  [
    {
      "id": 3,
      "userId": 1,
      "userName": "User One",
      "seats": [
        { "id": 31, "row": "C", "number": 1, "category": "normal" },
        { "id": 32, "row": "C", "number": 2, "category": "normal" }
      ]
    }
  ]
  ```
  - Error responses: 401 Unauthorized (user not authenticated), 500 Internal Server Error (generic error)

- GET `/api/reservations/:id`
  - Description: get one reservation by id. Standard users can access only their own reservations; admins authenticated with TOTP can access any reservation.
  - Request parameters: reservation id.
  - Request body: _None_
  - Response: 200 OK (success)
  - Response body: reservation object.
  ```json
  {
    "id": 3,
    "userId": 1,
    "userName": "User One",
    "seats": [
      { "id": 31, "row": "C", "number": 1, "category": "normal" }
    ]
  }
  ```
  - Error responses: 401 Unauthorized (user not authenticated), 403 Forbidden (not authorized), 404 Not Found (reservation not found), 422 Unprocessable Entity (invalid id), 500 Internal Server Error (generic error)

- POST `/api/reservations`
  - Description: create a new reservation by manually selecting seats.
  - Request body: ids of the seats to reserve.
  ```json
  { "seatIds": [31, 32, 33] }
  ```
  - Response: 201 Created (success)
  - Response body: id of the created reservation.
  ```json
  { "reservationId": 5 }
  ```
  - Error responses: 401 Unauthorized (user not authenticated), 403 Forbidden (admin in TOTP mode cannot create personal reservations), 409 Conflict (selected seats are already reserved or temporarily unavailable), 422 Unprocessable Entity (invalid input data), 503 Service Unavailable (database error)

- POST `/api/reservations/assignment`
  - Description: create a new reservation by specifying seat category and number of seats. The server automatically assigns available seats, preferring seats in the same row when possible.
  - Request body: category and number of seats.
  ```json
  { "category": "normal", "numberOfSeats": 3 }
  ```
  - Response: 201 Created (success)
  - Response body: id of the created reservation.
  ```json
  { "reservationId": 5 }
  ```
  - Error responses: 401 Unauthorized (user not authenticated), 403 Forbidden (admin in TOTP mode cannot create personal reservations), 409 Conflict (not enough seats available or seats temporarily unavailable), 422 Unprocessable Entity (invalid input data), 503 Service Unavailable (database error)

- PUT `/api/reservations/:id`
  - Description: update an existing reservation by replacing its seats. Standard users can update only their own reservations; admins authenticated with TOTP can update any reservation.
  - Request parameters: reservation id.
  - Request body: updated list of seat ids.
  ```json
  { "seatIds": [34, 35] }
  ```
  - Response: 200 OK (success)
  - Response body: update result.
  ```json
  1
  ```
  - Error responses: 401 Unauthorized (user not authenticated), 403 Forbidden (not authorized), 404 Not Found (reservation not found), 409 Conflict (selected seats are already reserved or temporarily unavailable), 422 Unprocessable Entity (invalid input data), 503 Service Unavailable (database error)

- DELETE `/api/reservations/:id`
  - Description: delete an existing reservation. Standard users can delete only their own reservations; admins authenticated with TOTP can delete any reservation.
  - Request parameters: reservation id.
  - Request body: _None_
  - Response: 200 OK (success)
  - Response body: deletion result.
  ```json
  1
  ```
  - Error responses: 401 Unauthorized (user not authenticated), 403 Forbidden (not authorized), 404 Not Found (reservation not found), 422 Unprocessable Entity (invalid id), 503 Service Unavailable (database error)

## Database Tables

- Table `users` - contains _id, email, name, hash, salt, isAdmin, secret, lastTotp_
- Table `seats` - contains _id, row, number, category, reservationId_
  - _category_: seat category (`normal` or `premium`)
  - _reservationId_: reservation currently associated with the seat, or `NULL` if the seat is free.
- Table `booking` - contains _id, userId_
- Table `released_seats` - contains _userId, seatId, releasedAt_
  - This table is used to prevent a user from immediately re-reserving seats that he/she has just released.

## Main React Components

- `App` (in `App.jsx`): main application component that manages global state (authentication, seats, reservations, selected seats, reservation editing/viewing state), routing, and global messages.

- `Layout` (in `App.jsx`): layout wrapper component that renders the navigation bar, global alerts, and React Router's Outlet.

- `TheaterRoute` (in `App.jsx`): home page component that displays the public, read-only theater map.

- `ReservationsRoute` (in `App.jsx`): authenticated page that displays the theater map together with the user's reservations or, for admins authenticated with TOTP, all reservations.

- `Navigation` (in `Navigation.jsx`): top navigation bar component with links to the theater map and reservations page, user authentication status, 2FA entry point, and logout functionality.

- `TheaterMap` (in `TheaterMap.jsx`): component that displays the theater seats grouped by row. It highlights free, booked, selected, viewed, and edited seats using Bootstrap button variants.

- `ReservationControls` (in `ReservationControls.jsx`): component that allows authenticated users to create reservations manually, clear the current selection, save/cancel reservation edits, or create a reservation with automatic seat assignment.

- `ReservationList` (in `ReservationList.jsx`): component that displays reservations and provides actions to view, edit, or delete each reservation.

- `LoginForm` (in `AuthComponents.jsx`): username/password login form.

- `TotpForm` (in `AuthComponents.jsx`): two-factor authentication (TOTP) verification form used to enable admin mode.

- `DefaultRoute` (in `App.jsx`): 404 error page component for handling undefined routes.

## Screenshot

### Theater Map
![Theater map](./img/Theater_map.png)

### User Reservations
![Reservations](./img/Reservation.png)

### Login
![Login](./img/login.png)

### TOTP Verification
![TOTP verification](./img/TOTP.png)

### Admin Interface
![Admin interface](./img/Admin_interface.png)

## Users Credentials

- username: `u1@p.it`, password: `pwd`, role: standard user
- username: `u2@p.it`, password: `pwd`, role: standard user
- username: `a1@p.it`, password: `pwd`, role: admin with TOTP
- username: `a2@p.it`, password: `pwd`, role: admin with TOTP
