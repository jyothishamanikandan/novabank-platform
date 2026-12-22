import { useState, type FormEvent } from 'react';
import { FiArrowLeft, FiEye, FiEyeOff, FiLock, FiMail, FiShield } from 'react-icons/fi';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { extractApiErrorMessage, extractFieldErrors } from '../../api/client';
import { AlertBanner, Button, FormInput, StatusBadge } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface LocationState {
  from?: { pathname?: string };
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { notify } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const redirectTo = (location.state as LocationState | null)?.from?.pathname ?? '/dashboard';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (!email.trim()) nextErrors.email = 'Email address is required.';
    if (!password) nextErrors.password = 'Password is required.';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      notify({
        tone: 'success',
        title: `Welcome back, ${user.profile?.firstName ?? 'Customer'}`,
        message: 'You are signed in securely.',
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setFieldErrors(extractFieldErrors(err));
      setErrorMessage(extractApiErrorMessage(err, 'Unable to sign in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column flex-lg-row bg-white">
      {/* Brand Panel */}
      <div className="nb-hero-panel d-none d-lg-flex flex-column justify-content-between p-5" style={{ width: '44%' }}>
        <div>
          <Link to="/" className="d-inline-flex align-items-center gap-2 text-decoration-none text-white">
            <span className="nb-brand-mark">N</span>
            <span className="fs-4 fw-bold">NovaBank</span>
          </Link>
        </div>

        <div className="my-auto py-5">
          <div className="nb-gold-accent-bar mb-3" />
          <h1 className="h2 fw-bold mb-3">Institutional-grade digital banking, simulated safely.</h1>
          <p className="text-white-50 mb-4">
            Sign in with your NovaBank account to manage accounts, beneficiaries, cards, statements, and simulated
            atomic transfers.
          </p>
          <div
            className="rounded-3 p-3 small"
            style={{ backgroundColor: 'rgba(255,255,255,0.07)', border: '1px solid rgba(201,162,75,0.32)' }}
          >
            <div className="d-flex align-items-center gap-2 fw-semibold mb-1 text-white">
              <FiShield size={16} style={{ color: 'var(--nb-gold)' }} />
              <span>Security Architecture</span>
            </div>
            <p className="mb-0 text-white-50">
              Bcrypt-hashed passwords, short-lived JWT access tokens held in memory, and revocable httpOnly refresh
              cookies.
            </p>
          </div>
        </div>

        <div className="small text-white-50">Portfolio demonstration · Fictional customer data only</div>
      </div>

      {/* Form Panel */}
      <div className="flex-grow-1 d-flex flex-column justify-content-center align-items-center p-4 p-md-5" style={{ backgroundColor: 'var(--nb-bg)' }}>
        <div className="w-100" style={{ maxWidth: 440 }}>
          <div className="d-flex align-items-center justify-content-between mb-4">
            <Link to="/" className="small text-decoration-none d-inline-flex align-items-center gap-1 fw-medium" style={{ color: 'var(--nb-navy)' }}>
              <FiArrowLeft size={15} /> Back to Home
            </Link>
            <StatusBadge label="Simulated Auth" tone="gold" dot />
          </div>

          <div className="nb-card p-4 p-md-5">
            <h2 className="h4 fw-bold mb-1" style={{ color: 'var(--nb-navy)' }}>
              Sign in to NovaBank
            </h2>
            <p className="small text-muted mb-4">Enter your credentials to access your dashboard.</p>

            {errorMessage && (
              <AlertBanner tone="danger" message={errorMessage} className="mb-3" />
            )}

            <form onSubmit={handleSubmit} noValidate className="d-flex flex-column gap-3">
              <FormInput
                name="email"
                type="email"
                label="Email Address"
                placeholder="claire.bennett@novabank.demo"
                leftIcon={<FiMail size={16} />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                autoComplete="email"
                requiredMark
              />

              <div>
                <div className="position-relative">
                  <FormInput
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    label="Password"
                    placeholder="Enter your password"
                    leftIcon={<FiLock size={16} />}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={fieldErrors.password}
                    autoComplete="current-password"
                    requiredMark
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-nb-ghost position-absolute end-0"
                    style={{ top: 29, right: 4 }}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                  </button>
                </div>
              </div>

              <Button type="submit" variant="navy" size="lg" fullWidth loading={submitting} className="mt-2">
                Sign In
              </Button>
            </form>

            <div className="text-center small text-muted mt-4 pt-3 border-top">
              New to NovaBank?{' '}
              <Link to="/register" className="fw-semibold text-decoration-none" style={{ color: 'var(--nb-navy)' }}>
                Create an account
              </Link>
            </div>
          </div>

          <p className="small text-muted text-center mt-3 mb-0">
            Seeded demo email: <code>claire.bennett@novabank.demo</code> (requires PostgreSQL &amp; seed).
          </p>
        </div>
      </div>
    </div>
  );
}
