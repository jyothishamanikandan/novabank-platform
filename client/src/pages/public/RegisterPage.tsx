import { useMemo, useState, type FormEvent } from 'react';
import {
  FiArrowLeft,
  FiCheck,
  FiLock,
  FiMail,
  FiPhone,
  FiShield,
  FiUser,
} from 'react-icons/fi';
import { Link, useNavigate } from 'react-router-dom';
import { extractApiErrorMessage, extractFieldErrors } from '../../api/client';
import { AlertBanner, Button, FormInput, StatusBadge } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { notify } = useToast();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const passwordChecks = useMemo(
    () => [
      { label: 'At least 8 characters', met: password.length >= 8 },
      { label: 'Uppercase & lowercase letters', met: /[A-Z]/.test(password) && /[a-z]/.test(password) },
      { label: 'At least one number', met: /[0-9]/.test(password) },
      { label: 'At least one special character', met: /[^A-Za-z0-9]/.test(password) },
    ],
    [password]
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (firstName.trim().length < 2) nextErrors.firstName = 'First name must be at least 2 characters.';
    if (lastName.trim().length < 2) nextErrors.lastName = 'Last name must be at least 2 characters.';
    if (!email.trim()) nextErrors.email = 'Valid email address is required.';
    if (!passwordChecks.every((check) => check.met)) {
      nextErrors.password = 'Please meet all password strength requirements.';
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });

      notify({
        tone: 'success',
        title: 'Account created',
        message: `Welcome to NovaBank, ${user.profile?.firstName ?? ''}! A starter checking account is ready.`,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFieldErrors(extractFieldErrors(err));
      setErrorMessage(extractApiErrorMessage(err, 'Unable to create account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column flex-lg-row bg-white">
      {/* Brand Panel */}
      <div className="nb-hero-panel d-none d-lg-flex flex-column justify-content-between p-5" style={{ width: '40%' }}>
        <Link to="/" className="d-inline-flex align-items-center gap-2 text-decoration-none text-white">
          <span className="nb-brand-mark">N</span>
          <span className="fs-4 fw-bold">NovaBank</span>
        </Link>

        <div className="my-auto py-5">
          <div className="nb-gold-accent-bar mb-3" />
          <h1 className="h2 fw-bold mb-3">Open a simulated NovaBank account in seconds.</h1>
          <p className="text-white-50 mb-4">
            New customer registrations automatically receive a fictional Checking account with a simulated $1,000.00
            starter balance to explore transfers, cards, and statements.
          </p>
          <div
            className="rounded-3 p-3 small"
            style={{ backgroundColor: 'rgba(255,255,255,0.07)', border: '1px solid rgba(201,162,75,0.32)' }}
          >
            <div className="d-flex align-items-center gap-2 fw-semibold mb-1 text-white">
              <FiShield size={16} style={{ color: 'var(--nb-gold)' }} />
              <span>Privacy &amp; Safety</span>
            </div>
            <p className="mb-0 text-white-50">
              Please use fictional information only. Passwords are always salted and hashed with bcrypt before storage.
            </p>
          </div>
        </div>

        <div className="small text-white-50">Portfolio demonstration · No real financial data</div>
      </div>

      {/* Form Panel */}
      <div className="flex-grow-1 d-flex flex-column justify-content-center align-items-center p-4 p-md-5" style={{ backgroundColor: 'var(--nb-bg)' }}>
        <div className="w-100" style={{ maxWidth: 520 }}>
          <div className="d-flex align-items-center justify-content-between mb-4">
            <Link to="/" className="small text-decoration-none d-inline-flex align-items-center gap-1 fw-medium" style={{ color: 'var(--nb-navy)' }}>
              <FiArrowLeft size={15} /> Back to Home
            </Link>
            <StatusBadge label="Demo Registration" tone="gold" dot />
          </div>

          <div className="nb-card p-4 p-md-5">
            <h2 className="h4 fw-bold mb-1" style={{ color: 'var(--nb-navy)' }}>
              Create your customer account
            </h2>
            <p className="small text-muted mb-4">Use fictional test details to register with the NovaBank API.</p>

            {errorMessage && <AlertBanner tone="danger" message={errorMessage} className="mb-3" />}

            <form onSubmit={handleSubmit} noValidate className="row g-3">
              <div className="col-sm-6">
                <FormInput
                  name="firstName"
                  label="First Name"
                  placeholder="Alex"
                  leftIcon={<FiUser size={15} />}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  error={fieldErrors.firstName}
                  autoComplete="given-name"
                  requiredMark
                />
              </div>
              <div className="col-sm-6">
                <FormInput
                  name="lastName"
                  label="Last Name"
                  placeholder="Morgan"
                  leftIcon={<FiUser size={15} />}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  error={fieldErrors.lastName}
                  autoComplete="family-name"
                  requiredMark
                />
              </div>

              <div className="col-12">
                <FormInput
                  name="email"
                  type="email"
                  label="Email Address"
                  placeholder="alex.morgan@novabank.demo"
                  leftIcon={<FiMail size={15} />}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={fieldErrors.email}
                  autoComplete="email"
                  requiredMark
                />
              </div>

              <div className="col-12">
                <FormInput
                  name="phone"
                  type="tel"
                  label="Phone Number"
                  placeholder="+1-555-0199"
                  helperText="Optional fictional contact number"
                  leftIcon={<FiPhone size={15} />}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  error={fieldErrors.phone}
                  autoComplete="tel"
                />
              </div>

              <div className="col-sm-6">
                <FormInput
                  name="password"
                  type="password"
                  label="Password"
                  placeholder="Create strong password"
                  leftIcon={<FiLock size={15} />}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={fieldErrors.password}
                  autoComplete="new-password"
                  requiredMark
                />
              </div>
              <div className="col-sm-6">
                <FormInput
                  name="confirmPassword"
                  type="password"
                  label="Confirm Password"
                  placeholder="Repeat password"
                  leftIcon={<FiLock size={15} />}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  error={fieldErrors.confirmPassword}
                  autoComplete="new-password"
                  requiredMark
                />
              </div>

              <div className="col-12">
                <div className="rounded-3 p-3 small" style={{ backgroundColor: 'var(--nb-bg)' }}>
                  <div className="fw-semibold mb-2" style={{ color: 'var(--nb-navy)' }}>
                    Password requirements
                  </div>
                  <div className="row g-1">
                    {passwordChecks.map((check) => (
                      <div key={check.label} className="col-sm-6 d-flex align-items-center gap-2">
                        <FiCheck
                          size={14}
                          style={{ color: check.met ? 'var(--nb-success)' : 'var(--nb-border-strong)' }}
                        />
                        <span className={check.met ? 'text-success fw-medium' : 'text-muted'}>
                          {check.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="col-12 mt-3">
                <Button type="submit" variant="gold" size="lg" fullWidth loading={submitting}>
                  Create Account
                </Button>
              </div>
            </form>

            <div className="text-center small text-muted mt-4 pt-3 border-top">
              Already have an account?{' '}
              <Link to="/login" className="fw-semibold text-decoration-none" style={{ color: 'var(--nb-navy)' }}>
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
