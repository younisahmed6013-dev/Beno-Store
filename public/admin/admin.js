(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const STORAGE_KEY = 'beno_store_admin_session_v1';
  const STATUS_LABELS = {
    new: 'جديد',
    contacted: 'تم التواصل',
    in_progress: 'قيد المتابعة',
    completed: 'مكتمل',
    cancelled: 'ملغي'
  };

  const state = {
    config: null,
    session: null,
    orders: [],
    selectedOrderId: null,
    search: '',
    status: ''
  };

  const authView = $('#authView');
  const dashboardView = $('#dashboardView');
  const loginForm = $('#loginForm');
  const emailInput = $('#emailInput');
  const passwordInput = $('#passwordInput');
  const togglePassword = $('#togglePassword');
  const loginMessage = $('#loginMessage');
  const loginButton = $('#loginButton');
  const logoutButton = $('#logoutButton');
  const refreshButton = $('#refreshButton');
  const managerLabel = $('#managerLabel');
  const totalCount = $('#totalCount');
  const newCount = $('#newCount');
  const progressCount = $('#progressCount');
  const completeCount = $('#completeCount');
  const resultCount = $('#resultCount');
  const ordersTable = $('#ordersTable');
  const emptyState = $('#emptyState');
  const searchInput = $('#searchInput');
  const statusFilter = $('#statusFilter');
  const orderDetail = $('#orderDetail');
  const detailForm = $('#detailForm');
  const detailAvatar = $('#detailAvatar');
  const detailName = $('#detailName');
  const detailDate = $('#detailDate');
  const detailPhone = $('#detailPhone');
  const detailInterest = $('#detailInterest');
  const detailLocation = $('#detailLocation');
  const detailSource = $('#detailSource');
  const detailMessage = $('#detailMessage');
  const detailStatus = $('#detailStatus');
  const detailNote = $('#detailNote');
  const saveMessage = $('#saveMessage');
  const saveButton = $('#saveButton');
  const toast = $('#toast');
  let toastTimer;
  let searchTimer;

  const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  const initials = (value) => {
    const words = String(value || '').trim().split(/\s+/).filter(Boolean);
    return (words.slice(0, 2).map((word) => word[0]).join('') || '—').toUpperCase();
  };

  const formatDate = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('ar', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(date);
  };

  const setMessage = (element, message = '', type = '') => {
    element.textContent = message;
    element.classList.toggle('success', type === 'success');
  };

  const showToast = (message, type = 'success') => {
    toast.textContent = message;
    toast.className = `admin-toast show ${type}`;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.className = 'admin-toast'; }, 4200);
  };

  const saveSession = (session) => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  };

  const loadStoredSession = () => {
    try {
      const item = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
      if (!item?.access_token || (item.expires_at && item.expires_at * 1000 <= Date.now())) {
        sessionStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return item;
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
  };

  const clearSession = () => {
    state.session = null;
    state.orders = [];
    state.selectedOrderId = null;
    sessionStorage.removeItem(STORAGE_KEY);
  };

  async function parseResponse(response) {
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) {
      const error = new Error(data.message || 'تعذر إتمام الطلب.');
      error.status = response.status;
      error.code = data.error;
      throw error;
    }
    return data;
  }

  async function getPublicConfig() {
    const response = await fetch('/api/public-config', { cache: 'no-store' });
    const data = await parseResponse(response);
    if (!data.supabaseUrl || !data.supabasePublishableKey) {
      throw new Error('إعداد Supabase غير مكتمل.');
    }
    return {
      supabaseUrl: data.supabaseUrl.replace(/\/$/, ''),
      supabasePublishableKey: data.supabasePublishableKey
    };
  }

  async function adminRequest(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.session.access_token}`,
        ...(options.headers || {})
      },
      cache: 'no-store'
    });
    return parseResponse(response);
  }

  function showAuth(message = '') {
    dashboardView.hidden = true;
    authView.hidden = false;
    setMessage(loginMessage, message);
    passwordInput.value = '';
    window.setTimeout(() => emailInput.focus(), 60);
  }

  async function showDashboard() {
    authView.hidden = true;
    dashboardView.hidden = false;
    await loadOrders();
  }

  function renderStats(summary = {}) {
    const total = Object.values(summary).reduce((sum, value) => sum + Number(value || 0), 0);
    totalCount.textContent = total.toLocaleString('ar');
    newCount.textContent = Number(summary.new || 0).toLocaleString('ar');
    progressCount.textContent = Number((summary.contacted || 0) + (summary.in_progress || 0)).toLocaleString('ar');
    completeCount.textContent = Number(summary.completed || 0).toLocaleString('ar');
  }

  function renderRows() {
    const orders = state.orders;
    ordersTable.innerHTML = '';
    emptyState.hidden = orders.length !== 0;

    if (!orders.length) return;

    ordersTable.innerHTML = orders.map((order) => `
      <tr data-order-id="${escapeHtml(order.id)}" class="${order.id === state.selectedOrderId ? 'selected' : ''}">
        <td><div class="customer-cell"><span class="row-avatar">${escapeHtml(initials(order.name))}</span><span><b>${escapeHtml(order.name)}</b><small>${escapeHtml(order.phone)}</small></span></div></td>
        <td><span class="interest-cell" title="${escapeHtml(order.interest)}">${escapeHtml(order.interest)}</span></td>
        <td><span class="status-badge status-${escapeHtml(order.status)}">${escapeHtml(STATUS_LABELS[order.status] || order.status)}</span></td>
        <td><span class="date-cell">${escapeHtml(formatDate(order.created_at))}</span></td>
        <td><i class="fa-solid fa-chevron-left row-arrow" aria-hidden="true"></i></td>
      </tr>
    `).join('');

    ordersTable.querySelectorAll('tr[data-order-id]').forEach((row) => {
      row.addEventListener('click', () => {
        state.selectedOrderId = row.dataset.orderId;
        renderRows();
        renderDetail();
      });
    });
  }

  function renderDetail() {
    const selected = state.orders.find((order) => order.id === state.selectedOrderId);
    const placeholder = $('.detail-placeholder', orderDetail);

    if (!selected) {
      placeholder.hidden = false;
      detailForm.hidden = true;
      return;
    }

    placeholder.hidden = true;
    detailForm.hidden = false;
    detailAvatar.textContent = initials(selected.name);
    detailName.textContent = selected.name || '—';
    detailDate.textContent = `وصل الطلب: ${formatDate(selected.created_at)}`;
    detailPhone.textContent = selected.phone || '—';
    detailInterest.textContent = selected.interest || '—';
    detailLocation.textContent = selected.location || 'لم يحدد الموقع';
    detailSource.textContent = selected.source || 'website';
    detailStatus.value = selected.status || 'new';
    detailNote.value = selected.internal_note || '';
    setMessage(saveMessage);

    const messageParagraph = $('p', detailMessage);
    const hasMessage = Boolean(selected.message);
    detailMessage.hidden = !hasMessage;
    if (hasMessage) messageParagraph.textContent = selected.message;
  }

  async function loadOrders({ keepSelection = true } = {}) {
    refreshButton.classList.add('loading');
    refreshButton.disabled = true;
    ordersTable.innerHTML = '<tr><td colspan="5" class="loading-cell"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> جارٍ تحميل الطلبات...</td></tr>';
    emptyState.hidden = true;

    try {
      const params = new URLSearchParams({ limit: '100' });
      if (state.status) params.set('status', state.status);
      if (state.search) params.set('q', state.search);
      const data = await adminRequest(`/api/admin/orders?${params.toString()}`);

      state.orders = data.orders || [];
      if (!keepSelection || !state.orders.some((order) => order.id === state.selectedOrderId)) {
        state.selectedOrderId = null;
      }

      managerLabel.textContent = `${data.manager?.name || data.manager?.email || 'مدير النظام'} · صلاحية ${data.manager?.role === 'staff' ? 'موظف' : 'مدير'}`;
      resultCount.textContent = `${Number(data.total || 0).toLocaleString('ar')} نتيجة`;
      renderStats(data.summary);
      renderRows();
      renderDetail();
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        clearSession();
        showAuth(error.message || 'انتهت الجلسة أو لا تملك صلاحية الإدارة.');
        return;
      }
      ordersTable.innerHTML = `<tr><td colspan="5" class="loading-cell">${escapeHtml(error.message || 'تعذر تحميل الطلبات.')}</td></tr>`;
      showToast(error.message || 'تعذر تحميل الطلبات.', 'error');
    } finally {
      refreshButton.classList.remove('loading');
      refreshButton.disabled = false;
    }
  }

  async function login(email, password) {
    const response = await fetch(`${state.config.supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': state.config.supabasePublishableKey,
        'Authorization': `Bearer ${state.config.supabasePublishableKey}`
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token) {
      throw new Error(data.error_description || 'تعذر تسجيل الدخول. تأكد من البريد وكلمة المرور.');
    }

    // Keep only the short-lived access token for this browser tab. The refresh
    // token is intentionally not persisted, so a closed tab requires re-login.
    const session = {
      access_token: data.access_token,
      expires_at: data.expires_at,
      user: data.user
    };
    state.session = session;
    saveSession(session);
  }

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email || !password) {
      setMessage(loginMessage, 'أدخل البريد الإلكتروني وكلمة المرور.');
      return;
    }

    loginButton.disabled = true;
    setMessage(loginMessage, 'جارٍ التحقق من الحساب...');
    try {
      await login(email, password);
      await showDashboard();
      showToast('تم تسجيل الدخول بنجاح.');
    } catch (error) {
      clearSession();
      setMessage(loginMessage, error.message || 'تعذر تسجيل الدخول.');
    } finally {
      loginButton.disabled = false;
    }
  });

  togglePassword.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePassword.innerHTML = `<i class="fa-regular ${isHidden ? 'fa-eye-slash' : 'fa-eye'}" aria-hidden="true"></i>`;
    togglePassword.setAttribute('aria-label', isHidden ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
  });

  logoutButton.addEventListener('click', () => {
    clearSession();
    showAuth('تم تسجيل الخروج بأمان.');
  });

  refreshButton.addEventListener('click', () => loadOrders());
  statusFilter.addEventListener('change', () => {
    state.status = statusFilter.value;
    state.selectedOrderId = null;
    loadOrders({ keepSelection: false });
  });
  searchInput.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      state.search = searchInput.value.trim();
      state.selectedOrderId = null;
      loadOrders({ keepSelection: false });
    }, 320);
  });

  detailForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const selected = state.orders.find((order) => order.id === state.selectedOrderId);
    if (!selected) return;

    saveButton.disabled = true;
    setMessage(saveMessage, 'جارٍ حفظ التحديث...');
    try {
      const data = await adminRequest('/api/admin/orders', {
        method: 'PATCH',
        body: JSON.stringify({
          id: selected.id,
          status: detailStatus.value,
          internal_note: detailNote.value
        })
      });

      const index = state.orders.findIndex((order) => order.id === data.order.id);
      if (index >= 0) state.orders[index] = data.order;
      renderRows();
      renderDetail();
      setMessage(saveMessage, 'تم حفظ التحديث.', 'success');
      showToast('تم حفظ تحديث الطلب.');
    } catch (error) {
      setMessage(saveMessage, error.message || 'تعذر حفظ التحديث.');
      showToast(error.message || 'تعذر حفظ التحديث.', 'error');
    } finally {
      saveButton.disabled = false;
    }
  });

  async function init() {
    try {
      state.config = await getPublicConfig();
      state.session = loadStoredSession();
      if (state.session) {
        await showDashboard();
      } else {
        showAuth();
      }
    } catch (error) {
      showAuth(error.message || 'إعداد لوحة الإدارة غير مكتمل.');
    }
  }

  init();
})();
