const TOKEN_KEY = 'imart_admin_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(url, { method = 'GET', body, auth = false, isFormData = false } = {}) {
  const headers = {};
  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  // Bust nginx / CDN / browser cache on GET requests so admin changes appear immediately
  let requestUrl = url;
  if (method === 'GET') {
    const sep = url.includes('?') ? '&' : '?';
    requestUrl = `${url}${sep}_t=${Date.now()}`;
  }

  const res = await fetch(requestUrl, {
    method,
    headers,
    cache: 'no-store',
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok || !data?.success) {
    const snippet = !data && text ? ` — ${text.replace(/<[^>]+>/g, ' ').trim().slice(0, 120)}` : '';
    const err = new Error(data?.message || `Request failed (${res.status})${snippet}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function qs(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const publicApi = {
  getMeta: () => request('/api/public/meta.php'),
  getFares: (params) => request(`/api/public/fares.php${qs(params)}`),
};

export const adminApi = {
  login: (email, password) =>
    request('/api/admin/login.php', { method: 'POST', body: { email, password } }),
  me: () => request('/api/admin/me.php', { auth: true }),
  getDashboard: () => request('/api/admin/dashboard.php', { auth: true }),

  // Vendors
  getVendors: (search = '') =>
    request(`/api/admin/vendors.php${qs({ search })}`, { auth: true }),
  createVendor: (formDataOrObj, isFormData = false) =>
    request('/api/admin/vendors.php', {
      method: 'POST',
      body: formDataOrObj,
      auth: true,
      isFormData,
    }),
  updateVendor: (id, formDataOrObj, isFormData = false) => {
    if (isFormData) {
      formDataOrObj.append('_method', 'PUT');
      return request(`/api/admin/vendors.php?id=${id}`, {
        method: 'POST',
        body: formDataOrObj,
        auth: true,
        isFormData: true,
      });
    }
    return request(`/api/admin/vendors.php?id=${id}`, {
      method: 'PUT',
      body: formDataOrObj,
      auth: true,
    });
  },
  deleteVendor: (id) =>
    request(`/api/admin/vendors.php?id=${id}`, { method: 'DELETE', auth: true }),

  // Airlines
  getAirlines: () => request('/api/admin/airlines.php', { auth: true }),
  createAirline: (formDataOrObj, isFormData = false) =>
    request('/api/admin/airlines.php', {
      method: 'POST',
      body: formDataOrObj,
      auth: true,
      isFormData,
    }),
  updateAirline: (id, formDataOrObj, isFormData = false) => {
    if (isFormData) {
      formDataOrObj.append('_method', 'PUT');
      return request(`/api/admin/airlines.php?id=${id}`, {
        method: 'POST',
        body: formDataOrObj,
        auth: true,
        isFormData: true,
      });
    }
    return request(`/api/admin/airlines.php?id=${id}`, {
      method: 'PUT',
      body: formDataOrObj,
      auth: true,
    });
  },
  deleteAirline: (id) =>
    request(`/api/admin/airlines.php?id=${id}`, { method: 'DELETE', auth: true }),

  // Sectors
  getSectors: () => request('/api/admin/sectors.php', { auth: true }),
  createSector: (payload) =>
    request('/api/admin/sectors.php', { method: 'POST', body: payload, auth: true }),
  updateSector: (id, payload) =>
    request(`/api/admin/sectors.php?id=${id}`, { method: 'PUT', body: payload, auth: true }),
  deleteSector: (id) =>
    request(`/api/admin/sectors.php?id=${id}`, { method: 'DELETE', auth: true }),

  // Flight Fares
  getFares: (params) =>
    request(`/api/admin/fares.php${qs(params)}`, { auth: true }),
  createFare: (payload) =>
    request('/api/admin/fares.php', { method: 'POST', body: payload, auth: true }),
  updateFare: (id, payload) =>
    request(`/api/admin/fares.php?id=${id}`, { method: 'PUT', body: payload, auth: true }),
  toggleBookingStatus: (id, markCompleted) =>
    request(`/api/admin/fares.php?id=${id}`, {
      method: 'PATCH',
      body: { action: markCompleted ? 'mark_completed' : 'mark_available' },
      auth: true,
    }),
  deleteFare: (id) =>
    request(`/api/admin/fares.php?id=${id}`, { method: 'DELETE', auth: true }),
  bulkDeleteFares: (ids) =>
    request('/api/admin/fares.php', { method: 'DELETE', body: { ids }, auth: true }),
  deleteVendorFares: (vendorId, dateOrRange = '') => {
    const params =
      typeof dateOrRange === 'object' && dateOrRange !== null
        ? { vendor_id: vendorId, date_from: dateOrRange.date_from || '', date_to: dateOrRange.date_to || '' }
        : { vendor_id: vendorId, date: dateOrRange };
    return request(`/api/admin/fares.php${qs(params)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
  clearAllFares: () =>
    request('/api/admin/fares.php?clear_all=1', { method: 'DELETE', auth: true }),
  bulkImportFares: (payload) =>
    request('/api/admin/bulk_import_fares.php', { method: 'POST', body: payload, auth: true }),
  getDuplicates: (params) =>
    request(`/api/admin/duplicates.php${qs(params)}`, { auth: true }),

  // Settings
  getSettings: () => request('/api/admin/settings.php', { auth: true }),
  updateSettings: (payload) =>
    request('/api/admin/settings.php', { method: 'PUT', body: payload, auth: true }),
};
