import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';

export function ErrorPanel({ message }: { message: string }) {
  return <section>
    <h2>Something happened...</h2>
    <p>{message}</p>
    <Link to="/">Back to Home</Link>
  </section>;
}

function CrashPage() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    fetch('/api/oups').then(response => response.json())
      .then(error => setMessage(error.message))
      .catch(error => setMessage(error.message));
  }, []);
  return message && <ErrorPanel message={message} />;
}

function WelcomePage() {
  return <section className="welcome">
    <img src="/images/pets.png" alt="Pets at the clinic" />
    <a href="https://unifiedprocess.ai" target="_blank" rel="noopener">https://unifiedprocess.ai</a>
  </section>;
}

export function App() {
  const [open, setOpen] = useState(true);
  const location = useLocation();
  return <>
    <header className="header">
      <button className="toggle" aria-label="Toggle menu" onClick={() => setOpen(!open)}>☰</button>
      <img src="/images/petclinic-logo.svg" alt="PetClinic logo" height="40" />
      <h1 className="title">PetClinic</h1>
    </header>
    <div className="body">
      {open && <nav className="drawer" aria-label="Main menu">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/owners/find">Find Owners</NavLink>
        <NavLink to="/vets">Veterinarians</NavLink>
        <NavLink to="/oups">Error</NavLink>
      </nav>}
      <main className="page">
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/oups" element={<CrashPage />} />
          <Route path="*" element={<ErrorPanel message={'Could not find a page at ' + location.pathname} />} />
        </Routes>
      </main>
    </div>
  </>;
}
