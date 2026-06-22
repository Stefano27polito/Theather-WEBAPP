import { Button, Card, ListGroup } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

function ReservationList(props) {
  const navigate = useNavigate();

  const handleEdit = (reservation) => {
    props.startEditReservation(reservation);
    navigate('/reservations');
  };

  const handleView = (reservation) => {
    props.viewReservation(reservation);
    navigate('/reservations');
  };

  return (
    <Card className="mt-3">
      <Card.Header>
        {props.user && props.user.isAdmin && props.loggedInTotp ? 'All reservations' : 'My reservations'}
      </Card.Header>
      <ListGroup variant="flush">
        {props.reservations.length === 0 ?
          <ListGroup.Item>No reservations</ListGroup.Item> :
          props.reservations.map((reservation) => (
            <ListGroup.Item key={reservation.id}>
              <div className="d-flex justify-content-between">
                <div>
                  <strong>{reservation.userName}</strong>
                </div>
                <div>
                  <Button size="sm" variant="secondary" className="me-2" disabled={props.waiting} onClick={() => handleView(reservation)}>
                    View on map
                  </Button>
                  <Button size="sm" className="me-2" disabled={props.waiting} onClick={() => handleEdit(reservation)}>
                    Edit on map
                  </Button>
                  <Button size="sm" variant="danger" disabled={props.waiting} onClick={() => props.deleteReservation(reservation.id)}>
                    Delete
                  </Button>
                </div>
              </div>
              <div className="mt-2">
                {reservation.seats.map((seat) => (
                  <span className="badge text-bg-light me-1" key={seat.id}>{seat.row}{seat.number}</span>
                ))}
              </div>
            </ListGroup.Item>
          ))}
      </ListGroup>
    </Card>
  );
}

export { ReservationList };
