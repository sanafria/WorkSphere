import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Lock,
} from 'lucide-react';
import { DEPARTMENT_INFO } from '../data/departmentData';

type UserRole = 'Student' | 'Faculty' | 'Administrator';

const USER_ROLES: UserRole[] = ['Student', 'Faculty', 'Administrator'];

interface LoginFormErrors {
  identifier?: string;
  password?: string;
}

interface LoginPageProps {
  onBackHome: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onBackHome }) => {
  const [role, setRole] = useState<UserRole>('Student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [showForgotNotice, setShowForgotNotice] = useState(false);
  const [prototypeSubmitted, setPrototypeSubmitted] = useState(false);

  const validate = (): LoginFormErrors => {
    const nextErrors: LoginFormErrors = {};
    if (!identifier.trim() || identifier.trim().length < 3) {
      nextErrors.identifier = 'Please enter your university email or username.';
    }
    if (!password || password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    return nextErrors;
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setPrototypeSubmitted(false);
      return;
    }

    // Frontend prototype only: do NOT authenticate, store passwords, or persist credentials.
    setErrors({});
    setPrototypeSubmitted(true);
  };

  return (
    <main className="min-h-screen bg-[var(--color-sand-50)] lg:grid lg:grid-cols-12 lg:items-stretch">
      {/* Left Split Panel: Department Visual & Welcome Message */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-[var(--color-ivory-50)] px-6 py-10 text-[var(--color-text-primary)] sm:px-10 lg:col-span-6 lg:px-14 lg:py-14 border-b lg:border-b-0 lg:border-r border-[var(--color-border-hairline)]">
        <div className="absolute inset-0" aria-hidden="true">
          <img
            src={DEPARTMENT_INFO.heroImagePath}
            alt={DEPARTMENT_INFO.heroImageAlt}
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(150deg, rgba(251, 249, 245, 0.62) 0%, rgba(255, 255, 255, 0.42) 60%, rgba(251, 249, 245, 0.68) 100%)',
            }}
          />
        </div>

        <div className="relative z-10">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white/90 px-4 py-2 text-xs font-semibold text-[var(--color-text-primary)] backdrop-blur-sm transition-colors hover:bg-[var(--color-sand-100)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Department Website</span>
          </button>
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-lg bg-transparent p-4 [text-shadow:0_1px_12px_rgba(255,255,255,0.95)]">
          <img
            src={DEPARTMENT_INFO.logoPath}
            alt={DEPARTMENT_INFO.logoAlt}
            referrerPolicy="no-referrer"
            className="h-14 w-14 rounded-lg object-contain"
          />
          <p className="mt-5 text-xs font-bold uppercase tracking-widest text-[var(--color-ocean-800)]">
            {DEPARTMENT_INFO.institutionName}
          </p>
          <h1
            className="mt-2 text-3xl sm:text-4xl font-bold leading-tight text-[var(--color-text-primary)]"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            {DEPARTMENT_INFO.departmentName}
          </h1>
          <p className="mt-4 text-sm sm:text-base font-medium leading-relaxed text-[var(--color-text-primary)]">
            Welcome to the department portal interface for students, faculty members,
            and academic administrators. Sign in to access department workflows once
            institutional authentication is connected.
          </p>
        </div>

        <div className="relative z-10 inline-block self-start rounded-[var(--radius-md)] bg-white/85 px-3.5 py-2 text-xs text-[var(--color-text-secondary)] backdrop-blur-sm border border-[var(--color-border-hairline)]">
          Dharwad, Karnataka · Official Dept. Phone:{' '}
          <span className="font-mono-tabular font-semibold text-[var(--color-text-primary)]">
            {DEPARTMENT_INFO.phone}
          </span>
        </div>
      </div>

      {/* Right Split Panel: Login Form */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-10 lg:col-span-6 lg:px-16">
        <div className="mx-auto w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-7 sm:p-9 shadow-[var(--shadow-md)]">
          <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-widest text-[var(--color-sage-700)]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Department Portal Access</span>
          </div>

          <h2
            className="mt-2 text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Sign In
          </h2>
          <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
            Select your role and enter your university credentials.
          </p>

          {/* Role Selector */}
          <div className="mt-6">
            <span
              id="role-selector-label"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]"
            >
              Account Type
            </span>
            <div
              role="group"
              aria-labelledby="role-selector-label"
              className="mt-2 grid grid-cols-3 gap-1.5 rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] p-1"
            >
              {USER_ROLES.map((item) => {
                const isActive = role === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setRole(item)}
                    aria-pressed={isActive}
                    className={`min-h-[38px] rounded-[var(--radius-md)] px-2 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--color-ocean-700)] text-white shadow-[var(--shadow-sm)]'
                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prototype Submission Notice */}
          {prototypeSubmitted && (
            <div
              role="status"
              aria-live="polite"
              className="mt-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3.5 text-xs leading-relaxed text-[var(--color-success-text)]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Form validated for {role} login ({identifier.trim()}).
                </p>
                <p className="mt-0.5">
                  This is a frontend UI prototype. Connect your institutional SSO or
                  authentication API to activate live sessions.
                </p>
              </div>
            </div>
          )}

          {/* Forgot Password Info */}
          {showForgotNotice && (
            <div
              role="status"
              aria-live="polite"
              className="mt-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-[var(--color-ocean-50)] p-3.5 text-xs leading-relaxed text-[var(--color-text-primary)]"
            >
              <Info className="mt-0.5 h-4 w-4 text-[var(--color-ocean-700)] shrink-0" aria-hidden="true" />
              <span>
                To reset institutional credentials, contact the Department of Information
                Science &amp; Engineering office ({DEPARTMENT_INFO.phone}) or the SDM CET
                IT Cell.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-sm font-semibold text-[var(--color-text-primary)]"
              >
                University Email or Username
              </label>
              <input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (errors.identifier) {
                    setErrors((prev) => ({ ...prev, identifier: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.identifier)}
                aria-describedby={errors.identifier ? 'login-identifier-error' : undefined}
                placeholder={
                  role === 'Student'
                    ? 'usn@sdmcet.ac.in'
                    : role === 'Faculty'
                      ? 'faculty@sdmcet.ac.in'
                      : 'admin@sdmcet.ac.in'
                }
                className="mt-1.5 block w-full min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-ocean-700)] focus:outline-none"
              />
              {errors.identifier && (
                <p
                  id="login-identifier-error"
                  className="mt-1.5 text-xs font-medium text-[var(--color-error-text)]"
                >
                  {errors.identifier}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[var(--color-text-primary)]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                  placeholder="Enter your password"
                  className="block w-full min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white py-2.5 pl-3.5 pr-11 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-ocean-700)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p
                  id="login-password-error"
                  className="mt-1.5 text-xs font-medium text-[var(--color-error-text)]"
                >
                  {errors.password}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--color-text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--color-border-strong)] text-[var(--color-ocean-700)]"
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={() => setShowForgotNotice((prev) => !prev)}
                className="text-xs font-semibold text-[var(--color-ocean-800)] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="flex min-h-[46px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-ocean-700)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-ocean-800)] cursor-pointer"
            >
              Login as {role}
            </button>
          </form>

          <div className="mt-6 border-t border-[var(--color-border-hairline)] pt-5 text-center">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Department Website</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
