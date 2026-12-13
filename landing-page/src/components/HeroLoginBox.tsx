import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';

interface LoginFormErrors {
  identifier?: string;
  password?: string;
}

function getHeroApiBase(): string {
  if (typeof window !== 'undefined') {
    const custom = localStorage.getItem('worksphere_api_url');
    if (custom) return custom.replace(/\/+$/, '');
    const isNative = (window as any).Capacitor && (window as any).Capacitor.isNativePlatform && (window as any).Capacitor.isNativePlatform();
    if (isNative) {
      return 'http://10.238.47.25:5000/api';
    }
    const hostname = window.location.hostname || '';
    const port = window.location.port || '';
    const protocol = window.location.protocol || 'http:';
    if ((hostname === 'localhost' || hostname === '127.0.0.1') && port && port !== '5000') {
      return `${protocol}//${hostname}:5000/api`;
    }
  }
  return '/api';
}

export const HeroLoginBox: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [showForgotNotice, setShowForgotNotice] = useState(false);
  const [fpId, setFpId] = useState('');
  const [fpEmail, setFpEmail] = useState('');
  const [fpDob, setFpDob] = useState('');
  const [fpPwd, setFpPwd] = useState('');
  const [fpPwd2, setFpPwd2] = useState('');
  const [fpBusy, setFpBusy] = useState(false);

  const handleIdentityReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fpId.trim() || !fpEmail.trim() || !fpDob.trim()) {
      setErrorMsg('Please enter your User ID / USN, Registered Email, and Date of Birth.');
      return;
    }
    if (fpPwd.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (fpPwd !== fpPwd2) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    setFpBusy(true);
    try {
      const apiBase = getHeroApiBase().replace(/\/+$/, '');
      const url = apiBase.endsWith('/api') ? `${apiBase}/auth/reset-password-verify` : `${apiBase}/api/auth/reset-password-verify`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          identifier: fpId.trim(),
          email: fpEmail.trim(),
          dob: fpDob.trim(),
          new_password: fpPwd,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Verification failed. Please check your details.');
      }
      setSuccessMsg(data.message || 'Password updated! You can now sign in.');
      setIdentifier(fpId.trim());
      setPassword('');
      setShowForgotNotice(false);
      setFpDob('');
      setFpPwd('');
      setFpPwd2('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setFpBusy(false);
    }
  };
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const validate = (): LoginFormErrors => {
    const nextErrors: LoginFormErrors = {};
    if (!identifier.trim()) {
      nextErrors.identifier = 'Please enter your User ID or university email.';
    }
    if (!password) {
      nextErrors.password = 'Please enter your password.';
    }
    return nextErrors;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsLoading(true);

    try {
      const trimmedId = identifier.trim();
      const apiBase = getHeroApiBase().replace(/\/+$/, '');
      const loginUrl = apiBase.endsWith('/api') ? `${apiBase}/auth/login` : `${apiBase}/api/auth/login`;

      const response = await fetch(loginUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          identifier: trimmedId,
          email: trimmedId,
          password,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await response.json() : null;

      if (!response.ok || !data || !data.success) {
        throw new Error((data && data.message) || 'Invalid credentials. Please check your User ID and password.');
      }

      const userRole = data.role || (data.user && data.user.role) || 'student';
      const redirectTarget = data.redirectTarget || (data.user && data.user.redirectTarget);

      // Save tokens in localStorage
      if (data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', userRole);
        localStorage.setItem('uaas_auth_token', data.token);
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
          localStorage.setItem('uaas_user_data', JSON.stringify(data.user));
        }
      }

      setSuccessMsg(`Login successful! Redirecting as ${userRole.toUpperCase()}...`);

      let dest = redirectTarget;
      if (!dest) {
        if (userRole === 'admin') dest = '/admin/dashboard.html';
        else if (userRole === 'hod') dest = '/hod/dashboard.html';
        else if (userRole === 'faculty') dest = '/faculty/dashboard.html';
        else if (userRole === 'student') dest = '/student/dashboard.html';
        else dest = '/client/index.html';
      }

      const inClient = window.location.pathname.includes('/client/');
      if (inClient && !dest.startsWith('/client/')) {
        dest = '/client' + dest;
      }

      window.location.replace(dest);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to connect to authentication service.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[420px] flex flex-col">
      {/* Login Box */}
      <div className="w-full rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white p-6 sm:p-8 shadow-[0_16px_40px_rgba(45,56,38,0.14)]">
        {/* Header */}
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[var(--color-sage-700)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Department Portal Access</span>
        </div>

        <h2
          className="mt-2 text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Sign In
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-[var(--color-text-muted)]">
          Enter your university credentials to continue.
        </p>

        {/* Feedback Alerts */}
        {errorMsg && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-3 text-xs leading-relaxed text-[var(--color-error-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3 text-xs leading-relaxed text-[var(--color-success-text)]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Self-Service Identity-Verified Password Reset (USN/ID + Email + DOB) */}
        {showForgotNotice ? (
          <form onSubmit={handleIdentityReset} className="mt-4 space-y-3">
            <p className="text-xs text-[var(--color-text-muted)]">
              Verify your User ID / USN, registered Email, and Date of Birth to set a new password.
            </p>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-primary)]">User ID / USN</label>
              <input
                type="text"
                value={fpId}
                onChange={(e) => setFpId(e.target.value)}
                placeholder="Enter User ID or USN"
                className="mt-1 block w-full min-h-[38px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-1.5 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-primary)]">Registered Email</label>
              <input
                type="email"
                value={fpEmail}
                onChange={(e) => setFpEmail(e.target.value)}
                placeholder="Enter registered email"
                className="mt-1 block w-full min-h-[38px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-1.5 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-primary)]">Date of Birth</label>
              <input
                type="date"
                value={fpDob}
                onChange={(e) => setFpDob(e.target.value)}
                className="mt-1 block w-full min-h-[38px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-1.5 text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-primary)]">New Password</label>
                <input
                  type="password"
                  value={fpPwd}
                  onChange={(e) => setFpPwd(e.target.value)}
                  placeholder="Min 6 chars"
                  className="mt-1 block w-full min-h-[38px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-1.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-primary)]">Confirm</label>
                <input
                  type="password"
                  value={fpPwd2}
                  onChange={(e) => setFpPwd2(e.target.value)}
                  placeholder="Re-enter"
                  className="mt-1 block w-full min-h-[38px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-1.5 text-sm"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={fpBusy}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-ocean-700)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-ocean-800)] disabled:opacity-70 cursor-pointer"
            >
              {fpBusy ? 'Verifying...' : 'Verify & Reset Password'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForgotNotice(false);
                setErrorMsg(null);
              }}
              className="w-full text-center text-xs font-semibold text-[var(--color-ocean-800)] hover:underline cursor-pointer"
            >
              ← Back to Sign In
            </button>
          </form>
        ) : (
        /* Form */
        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="login-identifier"
              className="block text-xs sm:text-sm font-semibold text-[var(--color-text-primary)]"
            >
              User ID or Email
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
                if (errorMsg) setErrorMsg(null);
              }}
              aria-invalid={Boolean(errors.identifier)}
              aria-describedby={errors.identifier ? 'login-identifier-error' : undefined}
              placeholder="Enter User ID, USN, or Email"
              className="mt-1 block w-full min-h-[40px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-ocean-700)] focus:outline-none"
            />
            {errors.identifier && (
              <p
                id="login-identifier-error"
                className="mt-1 text-xs font-medium text-[var(--color-error-text)]"
              >
                {errors.identifier}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs sm:text-sm font-semibold text-[var(--color-text-primary)]"
            >
              Password
            </label>
            <div className="relative mt-1">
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
                  if (errorMsg) setErrorMsg(null);
                }}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                placeholder="Enter your password"
                className="block w-full min-h-[40px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white py-2 pl-3 pr-10 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-ocean-700)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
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
                className="mt-1 text-xs font-medium text-[var(--color-error-text)]"
              >
                {errors.password}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--color-border-strong)] text-[var(--color-ocean-700)]"
              />
              <span>Remember me</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setFpId(identifier);
                setErrorMsg(null);
                setSuccessMsg(null);
                setShowForgotNotice(true);
              }}
              className="text-xs font-semibold text-[var(--color-ocean-800)] hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-ocean-700)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-ocean-800)] disabled:opacity-70 cursor-pointer"
          >
            {isLoading ? (
              <>
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>
        )}
      </div>
    </div>
  );
};
