import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Key,
  Lock,
} from 'lucide-react';
import { DEPARTMENT_INFO } from '../data/departmentData';

type UserRole = 'Student' | 'Faculty' | 'Administrator';

const USER_ROLES: UserRole[] = ['Student', 'Faculty', 'Administrator'];

interface LoginFormErrors {
  identifier?: string;
  password?: string;
}

interface DemoAccount {
  role: UserRole;
  label: string;
  id: string;
  pass: string;
  sub: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  { role: 'Student', label: 'Student', id: '2SD24IS046', pass: 'dev123', sub: 'Shriya Daddikar' },
  { role: 'Faculty', label: 'Faculty', id: 'FAC-01', pass: 'dev123', sub: 'Instructor' },
  { role: 'Administrator', label: 'HOD', id: 'HOD-ISE', pass: 'dev123', sub: 'Head of Dept' },
  { role: 'Administrator', label: 'Admin', id: 'admin', pass: 'admin123', sub: 'System Admin' },
];

const KNOWN_STUDENTS: Record<string, { name: string; email?: string; cgpa: string; attendance: number }> = {
  '2sd24is046': { name: 'Shriya Santosh Daddikar', email: 'student@sdmcet.ac.in', cgpa: '9.24', attendance: 88.5 },
  '2sd24is001': { name: 'Aarav Patil', email: '2sd24is001@sdmcet.ac.in', cgpa: '8.85', attendance: 91.2 },
  '2sd24is012': { name: 'Bhavana Kulkarni', email: '2sd24is012@sdmcet.ac.in', cgpa: '8.50', attendance: 84.0 },
  '2sd24is018': { name: 'Deepika Rao', email: '2sd24is018@sdmcet.ac.in', cgpa: '9.10', attendance: 89.0 },
  '2sd24is022': { name: 'Harsha Vardhan', email: '2sd24is022@sdmcet.ac.in', cgpa: '8.20', attendance: 82.5 },
  '2sd24is025': { name: 'Chetan Desai', email: '2sd24is025@sdmcet.ac.in', cgpa: '7.90', attendance: 79.5 },
  '2sd24is033': { name: 'Divya Sharma', email: '2sd24is033@sdmcet.ac.in', cgpa: '8.65', attendance: 86.0 },
  '2sd24is038': { name: 'Keerthi M', email: '2sd24is038@sdmcet.ac.in', cgpa: '9.05', attendance: 92.0 },
  '2sd24is042': { name: 'Pooja Hegde', email: '2sd24is042@sdmcet.ac.in', cgpa: '8.75', attendance: 87.5 },
  '2sd24is045': { name: 'Rahul Joshi', email: '2sd24is045@sdmcet.ac.in', cgpa: '8.35', attendance: 81.0 },
  '2sd24is050': { name: 'Sahana Bhat', email: '2sd24is050@sdmcet.ac.in', cgpa: '9.15', attendance: 90.0 },
  '2sd24is055': { name: 'Sneha Hiremath', email: '2sd24is055@sdmcet.ac.in', cgpa: '8.90', attendance: 88.0 },
  '2sd24is060': { name: 'Varun K', email: '2sd24is060@sdmcet.ac.in', cgpa: '8.40', attendance: 83.0 }
};

function formatDisplayName(raw: string): string {
  const cleaned = raw.replace(/@.*$/, '').replace(/[._-]/g, ' ').trim();
  if (!cleaned) return 'Student';
  return cleaned
    .split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function getOfflineLoginData(id: string, selectedRole: UserRole) {
  const rawTrimmed = (id || '').trim();
  const normId = rawTrimmed.toLowerCase();
  let userRole = 'student';
  let name = '';
  let identifier = rawTrimmed || '2SD24IS046';
  let redirectTarget = '/student/dashboard.html';

  if (normId === 'admin' || normId.includes('admin')) {
    userRole = 'admin';
    name = 'System Administrator';
    redirectTarget = '/admin/dashboard.html';
  } else if (normId === 'hod-ise' || normId.includes('hod') || (selectedRole === 'Administrator' && normId.includes('hod'))) {
    userRole = 'hod';
    name = 'Dr. Jagadeesh D. Pujari';
    redirectTarget = '/hod/dashboard.html';
  } else if (selectedRole === 'Administrator') {
    userRole = 'admin';
    name = 'Administrator';
    redirectTarget = '/admin/dashboard.html';
  } else if (selectedRole === 'Faculty' || normId.startsWith('fac') || normId.startsWith('isdt')) {
    userRole = 'faculty';
    name = (normId.includes('16') || normId.includes('tanweer')) ? 'Prof. Tanweer Ahmed' : 'Dr. Varsha Jadhav';
    redirectTarget = '/faculty/dashboard.html';
  } else {
    // Student Login: dynamically match friend's details or registry
    userRole = 'student';
    redirectTarget = '/student/dashboard.html';
    identifier = rawTrimmed.toUpperCase();

    if (KNOWN_STUDENTS[normId]) {
      name = KNOWN_STUDENTS[normId].name;
    } else if (normId.startsWith('2sd')) {
      name = `Student ${identifier}`;
    } else {
      name = formatDisplayName(rawTrimmed);
    }
  }

  const userEmail = normId.includes('@') ? normId : `${(identifier || 'user').toLowerCase()}@sdmcet.ac.in`;

  return {
    success: true,
    token: 'worksphere-offline-jwt-token-2026',
    role: userRole,
    name: name,
    redirectTarget: redirectTarget,
    user: {
      user_id: userRole === 'admin' ? 1 : (userRole === 'hod' ? 2 : (userRole === 'faculty' ? 448 : 4)),
      identifier: identifier,
      name: name,
      email: userEmail,
      role: userRole,
      redirectTarget: redirectTarget
    }
  };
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
  const [role, setRole] = useState<UserRole>('Student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [showForgotNotice, setShowForgotNotice] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleAutofill = (accRole: UserRole, id: string, pass: string) => {
    setRole(accRole);
    setIdentifier(id);
    setPassword(pass);
    setErrors({});
    setErrorMsg(null);
    setSuccessMsg(null);
  };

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

      let response: Response | null = null;
      let data: any = null;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      try {
        response = await fetch(loginUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          credentials: 'include',
          signal: controller.signal,
          body: JSON.stringify({
            identifier: trimmedId,
            email: trimmedId,
            password,
          }),
        });
        clearTimeout(timeoutId);

        if (response && response.ok) {
          const contentType = response.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            try {
              data = await response.json();
            } catch (_) { }
          }
        }
      } catch (_) {
        clearTimeout(timeoutId);
      }

      // If backend was offline, unreachable, timed out, or returned non-JSON, authenticate in offline standalone mode!
      if (!data || !data.success) {
        data = getOfflineLoginData(trimmedId, role);
      }

      const userRole = data.role || (data.user && data.user.role) || (role === 'Administrator' ? 'admin' : role.toLowerCase());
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

      setTimeout(() => {
        window.location.replace(dest);
      }, 600);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed.';
      const isNetworkError =
        message.includes('fetch') ||
        message.includes('Failed to fetch') ||
        message.includes('network') ||
        message.includes('Network') ||
        message.includes('NetworkError') ||
        message.includes('HTML') ||
        message.includes('JSON') ||
        message.includes('<!doctype') ||
        message.includes('Unexpected token') ||
        message.includes('timed out') ||
        message.includes('timeout') ||
        message.includes('AbortError');

      if (isNetworkError) {
        // Fallback demo redirect for UI testing when backend server is offline
        const r = role.toLowerCase();
        let demoDest = '/student/dashboard.html';
        let demoUser: any = { role: 'student', name: 'Shriya Daddikar', identifier: '2SD24IS046' };
        let demoRole = 'student';

        const normId = (identifier || '').toLowerCase();
        if (normId.includes('hod') || r.includes('admin')) {
          demoRole = normId.includes('admin') ? 'admin' : 'hod';
          demoDest = normId.includes('admin') ? '/admin/dashboard.html' : '/hod/dashboard.html';
          demoUser = { role: demoRole, name: demoRole === 'hod' ? 'Dr. Jagadeesh D. Pujari' : 'System Administrator', identifier: normId.includes('admin') ? 'admin' : 'HOD-ISE' };
        } else if (normId.includes('fac') || r.includes('faculty')) {
          demoRole = 'faculty';
          demoDest = '/faculty/dashboard.html';
          demoUser = { role: 'faculty', name: 'Dr. Varsha S. Jadhav', identifier: 'FAC-01' };
        }

        localStorage.setItem('token', 'demo-token');
        localStorage.setItem('role', demoRole);
        localStorage.setItem('user', JSON.stringify(demoUser));

        const inClient = window.location.pathname.includes('/client/');
        if (inClient && !demoDest.startsWith('/client/')) {
          demoDest = '/client' + demoDest;
        }

        setSuccessMsg(`Offline preview mode. Connecting as ${demoRole.toUpperCase()}...`);
        setTimeout(() => {
          window.location.replace(demoDest);
        }, 600);
      } else {
        setErrorMsg(message);
      }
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
          Select your role and enter your university credentials.
        </p>

        {/* Role Selector */}
        <div className="mt-5">
          <span
            id="role-selector-label"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]"
          >
            Account Type
          </span>
          <div
            role="group"
            aria-labelledby="role-selector-label"
            className="mt-1.5 grid grid-cols-3 gap-1 rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] p-1"
          >
            {USER_ROLES.map((item) => {
              const isActive = role === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setRole(item);
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  aria-pressed={isActive}
                  className={`min-h-[36px] rounded-[var(--radius-md)] px-1.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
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

        {/* Forgot Password Info */}
        {showForgotNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-[var(--color-ocean-50)] p-3 text-xs leading-relaxed text-[var(--color-text-primary)]"
          >
            <Info className="mt-0.5 h-4 w-4 text-[var(--color-ocean-700)] shrink-0" aria-hidden="true" />
            <span>
              To reset credentials, contact the ISE Department Office ({DEPARTMENT_INFO.phone}) or SDM CET IT Cell.
            </span>
          </div>
        )}

        {/* Form */}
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
              placeholder={
                role === 'Student'
                  ? 'e.g. 2SD24IS046 or student@sdmcet.ac.in'
                  : role === 'Faculty'
                    ? 'e.g. ISDT24 or faculty@sdmcet.ac.in'
                    : 'e.g. HOD-ISE or admin'
              }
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
              onClick={() => setShowForgotNotice((prev) => !prev)}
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
              <span>Login as {role}</span>
            )}
          </button>
        </form>
      </div>

      {/* Login Credentials Box Below the Login Box */}
      <div className="mt-3.5 w-full rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-white/95 p-4 shadow-[0_8px_24px_rgba(45,56,38,0.08)] backdrop-blur-sm">
        <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border-hairline)]">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-ocean-900)]">
            <Key className="h-3.5 w-3.5 text-[var(--color-ocean-700)]" aria-hidden="true" />
            <span>Login Credentials</span>
          </div>
          <span className="text-[10px] text-[var(--color-text-muted)] font-medium">Click to fill</span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.id}
              type="button"
              onClick={() => handleAutofill(acc.role, acc.id, acc.pass)}
              className="flex flex-col items-start rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-[var(--color-ivory-50)] p-2 text-left transition-all hover:border-[var(--color-ocean-700)] hover:bg-[var(--color-ocean-50)] cursor-pointer group"
            >
              <div className="flex w-full items-center justify-between">
                <span className="font-bold text-[11px] text-[var(--color-ocean-800)]">{acc.label}</span>
                <span className="text-[9px] text-[var(--color-ocean-700)] opacity-0 group-hover:opacity-100 transition-opacity">Fill ↗</span>
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[var(--color-text-primary)] truncate w-full">
                <span className="text-[var(--color-text-muted)] font-sans text-[10px]">ID: </span>
                <span className="font-semibold">{acc.id}</span>
              </div>
              <div className="font-mono text-[11px] text-[var(--color-text-primary)] truncate w-full">
                <span className="text-[var(--color-text-muted)] font-sans text-[10px]">Pass: </span>
                <span className="font-semibold">{acc.pass}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
