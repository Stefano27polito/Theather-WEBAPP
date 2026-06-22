import { Button } from 'react-bootstrap';

// Group the flat seat list by theater row.
function groupSeatsByRow(seats) {
  const rowLabels = seats
    .map((seat) => seat.row)
    .filter((row, index, rows) => rows.indexOf(row) === index);

  return rowLabels.map((label) => ({
    label, seats: seats.filter((seat) => seat.row === label)
  }));
}

// UI states have priority over the base seat category color.
function seatVariant(seat, selectedSeatIds, editingReservation, viewingReservation) {
  if (editingReservation) {
    const wasInReservation = editingReservation.seats.some((s) => s.id === seat.id);
    const isSelectedNow = selectedSeatIds.includes(seat.id);

    if (!wasInReservation && isSelectedNow)
      return 'warning';

    if (wasInReservation && !isSelectedNow)
      return 'danger';

    if (wasInReservation && isSelectedNow)
      return 'info';
  }

  if (selectedSeatIds.includes(seat.id))
    return 'warning';

  if (viewingReservation && viewingReservation.seats.some((s) => s.id === seat.id))
    return 'info';

  if (seat.booked)
    return 'secondary';

  if (seat.category === 'premium')
    return 'primary';

  return 'success';
}

function TheaterMap(props) {
  const rows = groupSeatsByRow(props.seats);

  const canSelectSeats = props.canCreateReservations || props.editingReservation;

  return (
    <>
      <div className="mb-2">
        <Button size="sm" variant="primary" disabled className="me-2">Premium free</Button>
        <Button size="sm" variant="success" disabled className="me-2">Normal free</Button>
        <Button size="sm" variant="secondary" disabled className="me-2">Booked</Button>
        {props.loggedIn ?
          <>
            {props.editingReservation ?
              <>
                <Button size="sm" variant="info" disabled className="me-2">Kept</Button>
                <Button size="sm" variant="warning" disabled className="me-2">To add</Button>
                <Button size="sm" variant="danger" disabled>To remove</Button>
              </> :
              <>
                <Button size="sm" variant="warning" disabled className="me-2">Selected</Button>
                <Button size="sm" variant="info" disabled>Viewing reservation</Button>
              </>}
          </> : null}
      </div>
      <div className="theater-screen mb-3">STAGE</div>
      <div className="theater-map">
        {rows.map((row) => (
          <div className="d-flex align-items-center mb-2" key={row.label}>
            <div className="row-label">{row.label}</div>
            <div className="d-flex flex-wrap gap-1">
              {row.seats.map((seat) => {
                const isSeatOfEditingReservation = props.editingReservation && props.editingReservation.seats.some((s) => s.id === seat.id);

                // In edit mode, booked seats are clickable only if they belong to that reservation.
                const disabled = !canSelectSeats || (seat.booked && !isSeatOfEditingReservation);

                return (
                  <Button
                    key={seat.id}
                    size="sm"
                    variant={seatVariant(seat, props.selectedSeatIds, props.editingReservation, props.viewingReservation)}
                    disabled={disabled}
                    className="seat-button"
                    onClick={() => props.selectSeat(seat)}
                    title={`${seat.row}${seat.number} - ${seat.category}`}
                  >
                    {seat.number}
                  </Button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export { TheaterMap };
