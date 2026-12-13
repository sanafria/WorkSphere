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
  const [showForgotPanel, setShowForgotPanel] = useState(false);
  const [forgotStep, setForgotStep] = useState<'request' | 'verify'>('request');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPwd, setForgotNewPwd] = useState('');
  const [forgotConfirmPwd, setForgotConfirmPwd] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotMaskedEmail, setForgotMaskedEmail] = useState('');

  const handleSendResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const idVal = (forgotIdentifier || identifier).trim();
    if (!idVal) {
      setErrorMsg('Please enter your User ID, USN, or registered Email.');
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    setForgotBusy(true);
    try {
      const apiBase = getHeroApiBase().replace(/\/+$/, '');
      const url = apiBase.endsWith('/api') ? `${apiBase}/auth/forgot-password` : `${apiBase}/api/auth/forgot-password`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ identifier: idVal }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Unable to send OTP. Please check your User ID / Email.');
      }
      setForgotIdentifier(idVal);
      setForgotMaskedEmail(data.masked_email || '');
      setForgotStep('verify');
      setSuccessMsg(data.message || 'OTP sent to your registered email.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setForgotBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(forgotOtp.trim())) {
      setErrorMsg('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    if (forgotNewPwd.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (forgotNewPwd !== forgotConfirmPwd) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    setForgotBusy(true);
    try {
      const apiBase = getHeroApiBase().replace(/\/+$/, '');
      const url = apiBase.endsWith('/api') ? `${apiBase}/auth/reset-password` : `${apiBase}/api/auth/reset-password`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          identifier: forgotIdentifier.trim(),
          otp: forgotOtp.trim(),
          new_password: forgotNewPwd,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Invalid OTP or password reset failed.');
      }
      setSuccessMsg(data.message || 'Password reset successfully! Please sign in.');
      setIdentifier(forgotIdentifier.trim());
      setPassword('');
      setShowForgotPanel(false);
      setForgotStep('request');
      setForgotOtp('');
      setForgotNewPwd('');
      setForgotConfirmPwd('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reset password.');
    } finally {
      setForgotBusy(false);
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

        {/* Inline Email OTP Forgot Password Flow */}
        {showForgotPanel ? (
          <div className="mt-4 space-y-4">
            {forgotStep === 'request' ? (
              <form onSubmit={handleSendResetOtp} className="space-y-3">
                <p className="text-xs text-[var(--color-text-muted)]">
                  Enter your User ID, USN, or registered Email. We will send a 6-digit OTP to your email address.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-primary)]">
                    User ID / USN / Email
                  </label>
                  <input
                    type="text"
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder="Enter User ID, USN, or Email"
                    className="mt-1 block w-full min-h-[40px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm text-[var(--color-text-primary)]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={forgotBusy}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-ocean-700)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-ocean-800)] disabled:opacity-70 cursor-pointer"
                >
                  {forgotBusy ? 'Sending OTP...' : 'Send OTP to Email'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-3">
                <p className="text-xs text-[var(--color-text-muted)]">
                  Enter the 6-digit OTP sent to <strong>{forgotMaskedEmail || 'your email'}</strong> and set your new password.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-primary)]">6-Digit OTP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={forgotOtp}
                    onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit OTP"
                    className="mt-1 block w-full min-h-[40px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm tracking-widest font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-primary)]">New Password</label>
                  <input
                    type="password"
                    value={forgotNewPwd}
                    onChange={(e) => setForgotNewPwd(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="mt-1 block w-full min-h-[40px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-primary)]">Confirm New Password</label>
                  <input
                    type="password"
                    value={forgotConfirmPwd}
                    onChange={(e) => setForgotConfirmPwd(e.target.value)}
                    placeholder="Re-enter new password"
                    className="mt-1 block w-full min-h-[40px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={forgotBusy}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-ocean-700)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-ocean-800)] disabled:opacity-70 cursor-pointer"
                >
                  {forgotBusy ? 'Verifying...' : 'Verify OTP & Reset Password'}
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={() => {
                setShowForgotPanel(false);
                setForgotStep('request');
                setErrorMsg(null);
              }}
              className="w-full text-center text-xs font-semibold text-[var(--color-ocean-800)] hover:underline cursor-pointer"
            >
              ← Back to Sign In
            </button>
          </div>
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
                setForgotIdentifier(identifier);
                setForgotStep('request');
                setErrorMsg(null);
                setSuccessMsg(null);
                setShowForgotPanel(true);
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
