/**
 * University Academic Automation System - Client API & Auth Helper
 * Automatically handles JWT token attachment, local storage persistence,
 * API requests, and role-based redirect/guard helpers.
 */

const RENDER_PROD_API_URL = 'https://worksphere-wy8n.onrender.com/api';

const API_BASE_URL = window.API_BASE_URL || (function () {
  const isCapacitorNative = (typeof window !== 'undefined') && (
    (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
    (window.location && (window.location.protocol === 'capacitor:' || window.location.protocol === 'file:' || (window.location.hostname === 'localhost' && !window.location.port)))
  );

  // 1. Allow explicit override via localStorage, but clear stale private LAN IPs from older APK installs
  if (typeof window !== 'undefined' && window.localStorage) {
    const customUrl = localStorage.getItem('worksphere_api_url') || localStorage.getItem('API_BASE_URL');
    if (customUrl) {
      const isStaleLan = /^https?:\/\/(172\.23\.159\.25|10\.238\.47\.25)(:\d+)?/i.test(customUrl.trim());
      if (isCapacitorNative && isStaleLan) {
        localStorage.removeItem('worksphere_api_url');
        localStorage.removeItem('API_BASE_URL');
      } else {
        return customUrl.replace(/\/+$/, '');
      }
    }
  }

  if (typeof window !== 'undefined' && window.location) {
    const hostname = window.location.hostname || '';
    const port = window.location.port || '';
    const protocol = window.location.protocol || 'http:';

    if (isCapacitorNative) {
      return RENDER_PROD_API_URL;
    }

    // In desktop browser or web environment
    const isLocalSeparateDevServer = (hostname === 'localhost' || hostname === '127.0.0.1') && port && port !== '5000';
    if (isLocalSeparateDevServer) {
      const customCloudUrl = localStorage.getItem('worksphere_api_url');
      if (customCloudUrl) return customCloudUrl.replace(/\/+$/, '');
      return `${protocol}//${hostname}:5000/api`;
    }
    return '/api';
  }
  return 'http://localhost:5000/api';
})();

// Rewrite relative /api/... paths to the configured absolute backend URL (for Capacitor or custom API base)
if (typeof window !== 'undefined' && window.fetch) {
  const _origFetch = window.fetch;
  window.fetch = async function (resource, options = {}) {
    if (typeof resource === 'string' && resource.startsWith('/api') && /^https?:\/\//i.test(API_BASE_URL)) {
      const targetResource = API_BASE_URL.replace(/\/+$/, '') + resource.slice(4);
      return _origFetch.call(this, targetResource, options);
    }
    return _origFetch.apply(this, arguments);
  };
}
if (typeof window !== 'undefined') {
  window.getApiBaseUrl = function () {
    return localStorage.getItem('worksphere_api_url') || API_BASE_URL;
  };
  window.setApiBaseUrl = function (newUrl) {
    if (newUrl) {
      localStorage.setItem('worksphere_api_url', newUrl.replace(/\/+$/, ''));
    } else {
      localStorage.removeItem('worksphere_api_url');
    }
    window.location.reload();
  };
}

// Primary LocalStorage keys
const TOKEN_KEY = 'token';
const ROLE_KEY = 'role';
const USER_KEY = 'user';
const LEGACY_TOKEN_KEY = 'uaas_auth_token';
const LEGACY_USER_KEY = 'uaas_user_data';

// ==============================================================================
// Authentication & LocalStorage Session Management
// ==============================================================================

/**
 * Retrieve JWT token from localStorage
 * @returns {string|null}
 */
function getToken() {
  const tok = localStorage.getItem(TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY);
  if (tok === 'demo-token' || tok === 'worksphere-offline-jwt-token-2026') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    return null;
  }
  return tok;
}

/**
 * Retrieve user role from localStorage
 * @returns {string|null}
 */
function getRole() {
  const role = localStorage.getItem(ROLE_KEY);
  if (role) return role;
  const user = getUser();
  return user ? user.role : null;
}

/**
 * Retrieve user profile object from localStorage
 * @returns {object|null}
 */
function getUser() {
  try {
    const raw = localStorage.getItem(USER_KEY) || localStorage.getItem(LEGACY_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

/**
 * Store authenticated session details
 * @param {string} token
 * @param {string} role
 * @param {object} user
 */
function setSession(token, role, user = null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(LEGACY_TOKEN_KEY, token);
  }
  if (role) {
    localStorage.setItem(ROLE_KEY, role);
  }
  if (user) {
    const userObj = typeof user === 'object' ? user : { role };
    localStorage.setItem(USER_KEY, JSON.stringify(userObj));
    localStorage.setItem(LEGACY_USER_KEY, JSON.stringify(userObj));
  } else if (role) {
    localStorage.setItem(USER_KEY, JSON.stringify({ role }));
  }
}

/**
 * Clear authentication session and logout
 * @param {string} redirectUrl
 */
function logout(redirectUrl = null) {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(LEGACY_USER_KEY);
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  localStorage.removeItem('user');
  localStorage.removeItem('auth_user');
  sessionStorage.clear();

  document.cookie = 'token=; Max-Age=0; path=/;';

  const inClientPath = window.location.pathname.includes('/client/');
  const defaultLanding = inClientPath ? '/client/index.html' : '/index.html';
  const target = redirectUrl || defaultLanding;

  document.documentElement.style.display = 'none';
  window.location.replace(target);
}

/**
 * Determine dashboard redirect URL based on user role
 * @param {string} role
 * @returns {string}
 */
function getRoleDashboardUrl(role) {
  const normalized = (role || '').trim().toLowerCase();
  
  // Detect if app is hosted under /client/ or root
  const inClientPath = window.location.pathname.includes('/client/');
  const basePath = inClientPath ? '/client' : '';

  switch (normalized) {
    case 'admin':
    case 'hod':
      return `${basePath}/admin/dashboard.html`;
    case 'faculty':
      return `${basePath}/faculty/dashboard.html`;
    case 'student':
      return `${basePath}/student/dashboard.html`;
    default:
      return `${basePath}/login.html`;
  }
}

// ==============================================================================
// Auto-attaching Fetch Helper
// ==============================================================================

/**
 * Fetch helper that automatically attaches the JWT from localStorage.
 * Supports both signatures:
 *   apiFetch(endpoint, optionsObject)
 *   apiFetch(endpoint, methodString, bodyData, extraOptions)
 *
 * @param {string} endpoint - API path (e.g. '/auth/login' or 'http://...')
 * @param {object|string} options - Fetch options object OR HTTP method string
 * @param {any} [maybeBody] - Request payload if 2nd param is a method string
 * @param {object} [maybeExtra] - Extra fetch options
 * @returns {Promise<any>}
 */
async function apiFetch(endpoint, options = {}, maybeBody = null, maybeExtra = {}) {
  let method = 'GET';
  let body = null;
  let headers = {};
  let isFormData = false;
  let customOptions = {};

  if (typeof options === 'string') {
    // Called as: apiFetch(endpoint, 'POST', body, extraOptions)
    method = options.toUpperCase();
    body = maybeBody;
    customOptions = maybeExtra || {};
    headers = customOptions.headers || {};
    isFormData = !!customOptions.isFormData;
  } else if (options && typeof options === 'object') {
    // Called as: apiFetch(endpoint, { method: 'POST', body: {...}, ... })
    method = (options.method || 'GET').toUpperCase();
    body = options.body !== undefined ? options.body : (maybeBody !== null ? maybeBody : null);
    headers = options.headers || {};
    isFormData = !!options.isFormData;
    const { method: _m, body: _b, headers: _h, isFormData: _f, ...rest } = options;
    customOptions = rest;
  }

  // Resolve full URL safely (handling both '/subjects' and '/api/subjects')
  let resolvedUrl;
  if (endpoint.startsWith('http')) {
    resolvedUrl = endpoint;
  } else {
    const currentBase = (typeof window !== 'undefined' && window.getApiBaseUrl) ? window.getApiBaseUrl() : API_BASE_URL;
    const cleanBase = currentBase.replace(/\/+$/, '');
    let cleanPath = endpoint;
    if (cleanBase.endsWith('/api') && cleanPath.startsWith('/api/')) {
      cleanPath = cleanPath.substring(4);
    }
    resolvedUrl = `${cleanBase}${cleanPath.startsWith('/') ? cleanPath : '/' + cleanPath}`;
  }
  const url = resolvedUrl;

  // Build headers with auto-attached JWT
  const requestHeaders = { ...headers };
  const token = getToken();

  if (token && !requestHeaders['Authorization']) {
    requestHeaders['Authorization'] = `Bearer ${token}`;
  }

  if (!isFormData && body && !(body instanceof FormData)) {
    if (!requestHeaders['Content-Type']) {
      if (typeof body === 'object' || (typeof body === 'string' && (body.trim().startsWith('{') || body.trim().startsWith('[')))) {
        requestHeaders['Content-Type'] = 'application/json';
      }
    }
  }

  const config = {
    method,
    headers: requestHeaders,
    credentials: 'include',
    ...customOptions
  };

  if (body) {
    config.body = (isFormData || typeof body === 'string') ? body : JSON.stringify(body);
  }

  // Resilient offline-first execution with 2500ms timeout
  const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  let timeoutId = null;
  if (controller && !config.signal) {
    config.signal = controller.signal;
    timeoutId = setTimeout(() => controller.abort(), 60000);
  }

  try {
    const response = await fetch(url, config);
    if (timeoutId) clearTimeout(timeoutId);

    // Auto-logout on 401 Unauthorized (unless requesting login itself or verifying session)
    if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/me')) {
      console.warn('Authentication token expired or unauthorized. Logging out...');
      logout();
      return;
    }

    let responseData = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      const text = await response.text().catch(() => '');
      throw new Error(text || `Unexpected server response (${response.status}) for ${endpoint}`);
    }

    if (!response.ok) {
      throw new Error((responseData && (responseData.message || responseData.error)) || `Request failed (${response.status})`);
    }

    return responseData;
  } catch (error) {
    if (timeoutId) clearTimeout(timeoutId);
    if (error && error.name === 'AbortError') {
      throw new Error('Request timed out. The server may be waking up—please refresh.');
    }
    throw error;
  }
}

/**
 * Universal API request wrapper supporting both styles:
 *   apiRequest('/api/endpoint')
 *   apiRequest('/api/endpoint', 'POST', payload)
 *   apiRequest('/api/endpoint', { method: 'POST', body: payload })
 */
async function apiRequest(endpoint, methodOrOptions = 'GET', body = null, extraOptions = {}) {
  if (typeof methodOrOptions === 'string') {
    return await apiFetch(endpoint, methodOrOptions, body, extraOptions);
  }
  if (methodOrOptions && typeof methodOrOptions === 'object') {
    return await apiFetch(endpoint, methodOrOptions);
  }
  return await apiFetch(endpoint, { method: 'GET' });
}

// ==============================================================================
// Authentication API Calls
// ==============================================================================

/**
 * Call POST /api/auth/login
 * @param {string} email
 * @param {string} password
 * @returns {Promise<object>}
 */
async function loginUser(email, password) {
  return await apiFetch('/auth/login', {
    method: 'POST',
    body: { email, password }
  });
}

/**
 * Call POST /api/auth/register (Admin-only)
 * @param {object} userData - { name, email, password, role, roll_number, department, semester }
 * @returns {Promise<object>}
 */
async function registerUser(userData) {
  return await apiFetch('/auth/register', {
    method: 'POST',
    body: userData
  });
}

// ==============================================================================
// Student Management API Calls
// ==============================================================================

/**
 * Call POST /api/students (Admin creates a single student)
 * @param {object} studentData - { name, email, roll_number, department, semester, password, mentor_id }
 * @returns {Promise<object>}
 */
async function createStudent(studentData) {
  return await apiFetch('/students', {
    method: 'POST',
    body: studentData
  });
}

/**
 * Call POST /api/students/bulk (Admin uploads CSV or Excel)
 * @param {FormData|File} fileOrFormData
 * @returns {Promise<object>}
 */
async function bulkUploadStudents(fileOrFormData) {
  let formData;
  if (fileOrFormData instanceof FormData) {
    formData = fileOrFormData;
  } else {
    formData = new FormData();
    formData.append('file', fileOrFormData);
  }

  return await apiFetch('/students/bulk', {
    method: 'POST',
    body: formData,
    isFormData: true
  });
}

/**
 * Call GET /api/students (Admin, Faculty, HOD)
 * @param {object} filters - { department, semester, search }
 * @returns {Promise<object>}
 */
async function getStudents(filters = {}) {
  const queryParams = new URLSearchParams();
  if (filters.department) queryParams.append('department', filters.department);
  if (filters.semester) queryParams.append('semester', filters.semester);
  if (filters.search) queryParams.append('search', filters.search);

  const queryString = queryParams.toString();
  const endpoint = queryString ? `/students?${queryString}` : '/students';
  return await apiFetch(endpoint, { method: 'GET' });
}

/**
 * Call GET /api/students/:id
 * @param {string|number} id
 * @returns {Promise<object>}
 */
async function getStudentById(id) {
  return await apiFetch(`/students/${id}`, { method: 'GET' });
}

// ==============================================================================
// Faculty & Student Overview API Calls (Person 3 - Phase 2)
// ==============================================================================

/**
 * Call GET /api/faculty/me/overview
 * Returns KPIs, tasks, mentees, concessions, documents, notifications.
 * @returns {Promise<object>}
 */
async function getFacultyOverview() {
  return await apiFetch('/faculty/me/overview', { method: 'GET' });
}

/**
 * Call GET /api/student/me/overview
 * Returns own KPIs, attendance, marks, concessions, announcements.
 * SEC-05: Identity scoped to JWT on server.
 * @returns {Promise<object>}
 */
async function getStudentOverview() {
  return await apiFetch('/student/me/overview', { method: 'GET' });
}

/**
 * Call GET /api/hod/overview
 * Returns HOD KPIs, tasks by status, announcements, pending concessions.
 * @returns {Promise<object>}
 */
async function getHodOverview() {
  return await apiFetch('/hod/overview', { method: 'GET' });
}

// ==============================================================================
// Auth Guard Helper
// ==============================================================================

/**
 * Redirect to login if no valid token is present.
 * Call at the top of every protected page.
 * @param {string[]} allowedRoles - Optional array of roles allowed on this page
 */
function requireAuth(allowedRoles = []) {
  const token = getToken();
  const role = getRole();

  const isSubdir = window.location.pathname.includes('/admin/') ||
                   window.location.pathname.includes('/faculty/') ||
                   window.location.pathname.includes('/student/');
  const loginUrl = isSubdir ? '../login.html' : 'login.html';

  if (!token) {
    window.location.href = loginUrl;
    return false;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    // Wrong role — redirect to their correct dashboard
    window.location.href = getRoleDashboardUrl(role);
    return false;
  }

  return true;
}

// Expose utilities on window object for browser scripts
window.escapeHtml = function(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};
window.apiFetch = apiFetch;
window.apiRequest = apiRequest;
window.getToken = getToken;
window.getRole = getRole;
window.getUser = getUser;
window.setSession = setSession;
window.logout = logout;
window.getRoleDashboardUrl = getRoleDashboardUrl;
window.loginUser = loginUser;
window.registerUser = registerUser;
window.createStudent = createStudent;
window.bulkUploadStudents = bulkUploadStudents;
window.getStudents = getStudents;
window.getStudentById = getStudentById;
window.getFacultyOverview = getFacultyOverview;
window.getStudentOverview = getStudentOverview;
window.getHodOverview = getHodOverview;
window.requireAuth = requireAuth;
window.showToast = function(type, msg, title, duration) {
  if (window.WorkSphereShell && typeof window.WorkSphereShell.showToast === 'function') {
    return window.WorkSphereShell.showToast(type, msg, title, duration);
  }
};
window.showConfirm = function(opts) {
  if (window.WorkSphereShell && typeof window.WorkSphereShell.showConfirm === 'function') {
    return window.WorkSphereShell.showConfirm(opts);
  }
  return Promise.resolve(window.confirm(typeof opts === 'string' ? opts : (opts.message || 'Confirm?')));
};
