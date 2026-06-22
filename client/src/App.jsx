import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import { useEffect, useState } from 'react';
import { Alert, Col, Container, Row, Spinner,Button } from 'react-bootstrap';
import { Link, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import './App.css';

import API from './API.js';
import { LoginForm, TotpForm } from './components/AuthComponents.jsx';
import { Navigation } from './components/Navigation.jsx';
import { ReservationControls } from './components/ReservationControls.jsx';
import { ReservationList } from './components/ReservationList.jsx';
import { TheaterMap } from './components/TheaterMap.jsx';

function App() {
  const [seats, setSeats] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [editingReservation, setEditingReservation] = useState(null);
  const [viewingReservation, setViewingReservation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [waiting, setWaiting] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [user, setUser] = useState(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loggedInTotp, setLoggedInTotp] = useState(false);

  // Derived state= admin+TOTP can manage reservations, but cannot create personal
  const canCreateReservations = loggedIn && !(user && user.isAdmin && loggedInTotp);

  // Convert API errors to one message shown by the global alert
  const showError = (err) => {
    let message = 'Unknown error';

    if (typeof err === 'string')
      message = err;
    else if (err && err.error)
      message = typeof err.error === 'string' ? err.error : err.error.message;
    else if (err && err.errors && err.errors[0] && err.errors[0].msg)
      message = err.errors[0].msg;

    setSuccessMsg('');
    setErrorMsg(message || 'Unknown error');
  };

  const showSuccess = (message) => {
    setErrorMsg('');
    setSuccessMsg(message);
  };

  const loadSeats = async () => {
    try {
      const seatList = await API.getSeats();
      setSeats(seatList);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const loadReservations = async () => {
    try {
      const reservationList = await API.getReservations();
      setReservations(reservationList);
    } catch (err) {
      showError(err);
    }
  };

  // Reload server state after mutations to keep seats and reservations aligned
  const refreshAll = async () => {
    await loadSeats();
    if (loggedIn)
      await loadReservations();
  };

  // Restore the login state from the session cookie after a browser refresh
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const userInfo = await API.getUserInfo();
        setUser(userInfo);
        setLoggedIn(true);
        setLoggedInTotp(userInfo.isTotp);
        const reservationList = await API.getReservations();
        setReservations(reservationList);
      } catch {
        // No active session
      }
    };
    checkAuth();
  }, []);

  // Loading seats (indipendent of login)
  useEffect(() => {
    const initialLoadSeats = async () => {
      try {
        const seatList = await API.getSeats();
        setSeats(seatList);
      } catch (err) {
        showError(err);
      } finally {
        setLoading(false);
      }
    };
    initialLoadSeats();
  }, []);

  // Reset all map modes
  const clearSelection = () => {
    setSelectedSeatIds([]);
    setEditingReservation(null);
    setViewingReservation(null);
  };

  const selectSeat = (seat) => {
    if (!canCreateReservations && !editingReservation)
      return;

    if (viewingReservation)
      setViewingReservation(null);

    // Booked seats are selectable only while editing their reservation
    if (seat.booked) {
      if (!editingReservation || !editingReservation.seats.some((s) => s.id === seat.id))
        return;
    }

    setSelectedSeatIds((oldSelected) => {
      if (oldSelected.includes(seat.id))
        return oldSelected.filter((id) => id !== seat.id);
      else
        return [...oldSelected, seat.id];
    });
  };

  const createReservation = async () => {
    if (selectedSeatIds.length === 0) {
      showError('Select at least one seat.');
      return;
    }

    setWaiting(true);
    try {
      await API.createReservation(selectedSeatIds);
      clearSelection();
      await refreshAll();
      showSuccess('Reservation created.');
    } catch (err) {
      showError(err);
      await refreshAll();
    } finally {
      setWaiting(false);
    }
  };

  const createReservationByAssignment = async (category, numberOfSeats) => {
    setWaiting(true);
    try {
      await API.createReservationByAssignment(category, numberOfSeats);
      clearSelection();
      await refreshAll();
      showSuccess('Reservation created with automatic assignment.');
    } catch (err) {
      showError(err);
      await refreshAll();
    } finally {
      setWaiting(false);
    }
  };

  const startEditReservation = (reservation) => {
    setEditingReservation(reservation);
    setViewingReservation(null);
    setSelectedSeatIds(reservation.seats.map((seat) => seat.id));
    setSuccessMsg('');
    setErrorMsg('');
  };

  const viewReservation = (reservation) => {
    setViewingReservation(reservation);
    setEditingReservation(null);
    setSelectedSeatIds([]);
    setSuccessMsg('');
    setErrorMsg('');
  };

  const saveReservation = async () => {
    if (!editingReservation)
      return;

    if (selectedSeatIds.length === 0) {
      showError('A reservation must contain at least one seat.');
      return;
    }

    setWaiting(true);
    try {
      await API.updateReservation(editingReservation.id, selectedSeatIds);
      clearSelection();
      await refreshAll();
      showSuccess('Reservation updated.');
    } catch (err) {
      showError(err);
      await refreshAll();
    } finally {
      setWaiting(false);
    }
  };

  const deleteReservation = async (reservationId) => {
    setWaiting(true);
    try {
      await API.deleteReservation(reservationId);
      clearSelection();
      await refreshAll();
      showSuccess('Reservation deleted.');
    } catch (err) {
      showError(err);
      await refreshAll();
    } finally {
      setWaiting(false);
    }
  };

  const login = async (credentials) => {
    const userInfo = await API.logIn(credentials);
    setErrorMsg('');
    setSuccessMsg('');
    setUser(userInfo);
    setLoggedIn(true);
    setLoggedInTotp(userInfo.isTotp);
    await loadReservations();
    return userInfo;
  };

  const logout = async () => {
    await API.logOut();
    setUser(null);
    setLoggedIn(false);
    setLoggedInTotp(false);
    setReservations([]);
    clearSelection();
    showError('Logged out.');
  };

  const totpSuccessful = async () => {
    setLoggedInTotp(true);
    // Clear old slectnio (No- admin)
    clearSelection();
    if (user)
      setUser(Object.assign({}, user, { isTotp: true }));
    await loadReservations();
  };

  return (
    <Routes>
      <Route path="/" element={
        <Layout
          user={user}
          loggedIn={loggedIn}
          loggedInTotp={loggedInTotp}
          logout={logout}
          errorMsg={errorMsg}
          successMsg={successMsg}
          setErrorMsg={setErrorMsg}
          setSuccessMsg={setSuccessMsg}
        />
      }>
        <Route index element={
          <TheaterRoute
            seats={seats}
            selectedSeatIds={selectedSeatIds}
            editingReservation={editingReservation}
            viewingReservation={viewingReservation}
            loading={loading}
            waiting={waiting}
            loggedIn={loggedIn}
            canCreateReservations={canCreateReservations}
            selectSeat={selectSeat}
            createReservation={createReservation}
            createReservationByAssignment={createReservationByAssignment}
            saveReservation={saveReservation}
            clearSelection={clearSelection}
          />
        } />
        <Route path="reservations" element={
          loggedIn ?
          <ReservationsRoute
            seats={seats}
            reservations={reservations}
            selectedSeatIds={selectedSeatIds}
            editingReservation={editingReservation}
            viewingReservation={viewingReservation}
            loading={loading}
            user={user}
            loggedInTotp={loggedInTotp}
            loggedIn={loggedIn}
            canCreateReservations={canCreateReservations}
            waiting={waiting}
            selectSeat={selectSeat}
            createReservation={createReservation}
            createReservationByAssignment={createReservationByAssignment}
            saveReservation={saveReservation}
            clearSelection={clearSelection}
            viewReservation={viewReservation}
            startEditReservation={startEditReservation}
            deleteReservation={deleteReservation}
          />
          : <Navigate replace to="/login" />
        } />
      </Route>
      <Route path="/login" element={
        loggedIn ?
          (loggedInTotp || !user || !user.canDoTotp ? <Navigate replace to="/reservations" /> : <TotpForm totpSuccessful={totpSuccessful} />) :
          <LoginForm login={login} />
      } />
      <Route path="*" element={<DefaultRoute />} />
    </Routes>
  );
}

function TheaterRoute(props) {
  return (
    <Row>
      <Col md={props.loggedIn ? 12 : 8}>
        <h2>Theater seats</h2>
        {props.loading ? <Spinner animation="border" /> :
          <TheaterMap
            seats={props.seats}
            loggedIn={false}
            canCreateReservations={false}
            selectedSeatIds={[]}
            editingReservation={null}
            viewingReservation={null}
            selectSeat={() => {}}
          />}
      </Col>
      {!props.loggedIn ?
        <Col md={4}>
          <Alert variant="info" className="mt-3">Login to create and manage reservations.</Alert>
        </Col> : null}
    </Row>
  );
}

function ReservationsRoute(props) {
  return (
    <Row>
      <Col lg={8}>
        <h2>Theater seats</h2>
        {props.loading ? <Spinner animation="border" /> :
          <TheaterMap
            seats={props.seats}
            loggedIn={props.loggedIn}
            canCreateReservations={props.canCreateReservations}
            selectedSeatIds={props.selectedSeatIds}
            editingReservation={props.editingReservation}
            viewingReservation={props.viewingReservation}
            selectSeat={props.selectSeat}
          />}
      </Col>
      <Col lg={4}>
        <ReservationControls
          loggedIn={props.loggedIn}
          canCreateReservations={props.canCreateReservations}
          waiting={props.waiting}
          selectedSeatIds={props.selectedSeatIds}
          editingReservation={props.editingReservation}
          createReservation={props.createReservation}
          createReservationByAssignment={props.createReservationByAssignment}
          saveReservation={props.saveReservation}
          clearSelection={props.clearSelection}
        />
        <ReservationList
          reservations={props.reservations}
          user={props.user}
          loggedInTotp={props.loggedInTotp}
          waiting={props.waiting}
          viewReservation={props.viewReservation}
          startEditReservation={props.startEditReservation}
          deleteReservation={props.deleteReservation}
        />
      </Col>
    </Row>
  );
}

function Layout(props) {
  return (
    <>
      <Navigation user={props.user} loggedIn={props.loggedIn} loggedInTotp={props.loggedInTotp} logout={props.logout} />
      <Container fluid className="py-3">
        {props.errorMsg ? <Alert variant="danger" dismissible onClose={() => props.setErrorMsg('')}>{props.errorMsg}</Alert> : null}
        {props.successMsg ? <Alert variant="success" dismissible onClose={() => props.setSuccessMsg('')}>{props.successMsg}</Alert> : null}
        <Outlet />
      </Container>
    </>
  );
}

function DefaultRoute() {
  return (
    <Container fluid>
      <p className="my-2">NOT VALID PAGE</p>
      <Link  to="/"> <Button variant="primary">
        Go back to the theater map
      </Button>
      </Link>
    </Container>
  );
}

export default App;
