import { useState } from 'react';
import { FiMenu, FiX } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';

export function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  return (
    <nav className="navbar navbar-expand-lg sticky-top nb-public-nav py-3">
      <div className="container">
        <Link to="/" className="navbar-brand d-flex align-items-center gap-2 text-decoration-none">
          <span className="nb-brand-mark">N</span>
          <span className="fw-bold fs-5" style={{ color: 'var(--nb-navy)' }}>
            NovaBank
          </span>
          <span className="d-none d-sm-inline-flex ms-1">
            <StatusBadge label="Demo" tone="gold" />
          </span>
        </Link>

        <button
          type="button"
          className="navbar-toggler border-0 p-2"
          aria-label="Toggle navigation menu"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ? <FiX size={22} /> : <FiMenu size={22} />}
        </button>

        <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
          <ul className="navbar-nav mx-auto gap-lg-2 my-3 my-lg-0">
            <li className="nav-item">
              <a className="nav-link fw-medium px-3" href="#features" onClick={() => setOpen(false)}>
                Platform
              </a>
            </li>
            <li className="nav-item">
              <a className="nav-link fw-medium px-3" href="#security" onClick={() => setOpen(false)}>
                Security
              </a>
            </li>
            <li className="nav-item">
              <a className="nav-link fw-medium px-3" href="#preview" onClick={() => setOpen(false)}>
                Overview
              </a>
            </li>
            <li className="nav-item">
              <Link className="nav-link fw-medium px-3" to="/dashboard" onClick={() => setOpen(false)}>
                Live Demo
              </Link>
            </li>
          </ul>
          <div className="d-flex flex-column flex-lg-row gap-2">
            {isAuthenticated ? (
              <Link to="/dashboard" className="text-decoration-none" onClick={() => setOpen(false)}>
                <Button variant="navy" fullWidth>
                  Open Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-decoration-none" onClick={() => setOpen(false)}>
                  <Button variant="outline-navy" fullWidth>
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" className="text-decoration-none" onClick={() => setOpen(false)}>
                  <Button variant="navy" fullWidth>
                    Create Account
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
