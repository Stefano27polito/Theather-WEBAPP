import { useState } from 'react';
import { Button, Card, Form } from 'react-bootstrap';

function ReservationControls(props) {
  const [category, setCategory] = useState('normal');
  const [numberOfSeats, setNumberOfSeats] = useState(1);

  const handleAssignment = (event) => {
    event.preventDefault();
    props.createReservationByAssignment(category, Number(numberOfSeats));
  };

  return (
    <Card>
      <Card.Header>Reservation actions</Card.Header>
      <Card.Body>
        {props.loggedIn ?
          <>
            <p className="mb-2">
              Selected seats: <strong>{props.selectedSeatIds.length}</strong>
            </p>
            {/* Edit mode replaces creation actions. */}
            {props.editingReservation ?
              <div className="mb-3">
                <p className="mb-2">Editing reservation of {props.editingReservation.userName}</p>
                <Button className="me-2" disabled={props.waiting} onClick={props.saveReservation}>Save changes</Button>
                <Button variant="secondary" disabled={props.waiting} onClick={props.clearSelection}>Cancel</Button>
                </div> :
              props.canCreateReservations ?
                <div className="mb-3">
                  <Button className="me-2" disabled={props.waiting || props.selectedSeatIds.length === 0} onClick={props.createReservation}>
                    Reserve selected seats
                  </Button>
                  <Button variant="secondary" disabled={props.waiting || props.selectedSeatIds.length === 0} onClick={props.clearSelection}>Clear</Button>
                </div> :
                <p className="mb-0">Admins cannot create personal reservations while using 2FA.</p>}

            {props.canCreateReservations && !props.editingReservation ?
              <>
                <hr />
                <Form onSubmit={handleAssignment}>
                  <Form.Group controlId="category" className="mb-3">
                    <Form.Label>Category</Form.Label>
                    <Form.Select value={category} onChange={(ev) => setCategory(ev.target.value)} disabled={props.waiting}>
                      <option value="normal">normal</option>
                      <option value="premium">premium</option>
                    </Form.Select>
                  </Form.Group>
                  <Form.Group controlId="numberOfSeats" className="mb-3">
                    <Form.Label>Number of seats</Form.Label>
                    <Form.Control
                      type="number"
                      min={1}
                      value={numberOfSeats}
                      onChange={(ev) => setNumberOfSeats(ev.target.value)}
                      disabled={props.waiting}
                    />
                  </Form.Group>
                  <Button type="submit" disabled={props.waiting || Number(numberOfSeats) < 1}>
                    Automatic assignment
                  </Button>
                </Form>
              </> : null}
          </> :
          <p className="mb-0">The map is public. Login to select seats.</p>}
      </Card.Body>
    </Card>
  );
}

export { ReservationControls };
