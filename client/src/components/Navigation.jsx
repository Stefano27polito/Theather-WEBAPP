import { Button, Navbar } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';

function Navigation(props) {
  const navigate = useNavigate();
  const name = props.user && props.user.name;

  const handleLogout = async () => {
    navigate('/', { replace: true });
    await props.logout();
  };

  return (
    <Navbar bg="primary" variant="dark" className="d-flex align-items-center flex-nowrap px-2">
      <div className="d-flex align-items-center flex-wrap">
        <Navbar.Brand>
          <i className="bi bi-ticket-perforated me-2" />
          Theater seats
        </Navbar.Brand>
        <Link to="/" className="me-2">
          <Button variant="outline-light">Theater</Button>
        </Link>
        <Link to="/reservations" className="me-2">
          <Button variant="outline-light">Reservations</Button>
        </Link>
      </div>
      {name ?
        <div className="ms-auto d-flex align-items-center flex-shrink-0">
          <Navbar.Text className="me-2">
            {`Signed in ${props.loggedInTotp ? '(2FA)' : ''} as: ${name}`}
          </Navbar.Text>
          {props.user.canDoTotp && !props.loggedInTotp ?
            <Button className="me-2" variant="warning" onClick={() => navigate('/login')}>Enable 2FA</Button> : null}
          <Button variant="danger" onClick={handleLogout}>Logout</Button>
        </div> :
        <Link to="/login" className="ms-auto flex-shrink-0">
          <Button variant="warning">Login</Button>
        </Link>}
    </Navbar>
  );
}

export { Navigation };
