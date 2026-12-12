(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const TOKEN_KEY = 'nourish-token';
  const THEME_KEY = 'nourish-theme';
  const state = {
    token: localStorage.getItem(TOKEN_KEY),
    user: null,
    foods: [],
    entries: [],
    page: 'overview',
    category: 'All foods',
    selectedFood: null,
    toastTimer: null
  };
  const nutrientFields = [
    'servingSize', 'calories', 'protein', 'carbs', 'fats', 'fiber', 'sugar',
    'saturatedFat', 'cholesterol', 'sodium', 'potassium', 'vitaminC',
    'calcium', 'iron'
  ];

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function localIsoDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function toTrackDate(isoDate) {
    const [year, month, day] = isoDate.split('-').map(Number);
    return `${day}/${month}/${year}`;
  }

  function prettyDate(isoDate, options = { weekday: 'long', month: 'long', day: 'numeric' }) {
    if (!isoDate) return '';
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Date(year, month - 1, day, 12).toLocaleDateString(undefined, options);
  }

  function decodeToken(token) {
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')));
    } catch {
      return null;
    }
  }

  async function request(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
    if (options.body) headers['Content-Type'] = 'application/json';
    const response = await fetch(url, { ...options, headers });
    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    if (!response.ok) {
      if (response.status === 401 && state.token) {
        clearSession();
        showAuth('Your session has ended. Please sign in again.');
      }
      const message = typeof data === 'string' ? data : data?.message || data?.error;
      throw new Error(message || `Request failed (${response.status}). Please try again.`);
    }
    return data;
  }

  function setFeedback(element, message, success = false) {
    element.textContent = message;
    element.classList.toggle('success', success);
  }

  function setBusy(button, busy, label) {
    if (busy) {
      button.dataset.originalLabel = button.innerHTML;
      button.disabled = true;
      button.textContent = label;
    } else {
      button.disabled = false;
      button.innerHTML = button.dataset.originalLabel || button.innerHTML;
      delete button.dataset.originalLabel;
    }
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    state.token = null;
    state.user = null;
    state.foods = [];
    state.entries = [];
  }

  function showAuth(message = '') {
    $('#auth-screen').hidden = false;
    $('#app-shell').hidden = true;
    if (message) setFeedback($('#auth-feedback'), message);
  }

  function showApp() {
    $('#auth-screen').hidden = true;
    $('#app-shell').hidden = false;
    const name = state.user?.name || state.user?.email?.split('@')[0] || 'Nutrify member';
    const initial = name.trim().charAt(0).toUpperCase() || 'N';
    $('#profile-name').textContent = name;
    $('#topbar-avatar').textContent = initial;
    $('#profile-role').textContent = state.user?.role === 'admin' ? 'ADMIN' : 'MEMBER';
    $$('.admin-link').forEach(link => { link.hidden = state.user?.role !== 'admin'; });
    $('#topbar-date').textContent = prettyDate(localIsoDate(), { month: 'short', day: 'numeric', year: 'numeric' });
    $('#heading-date').textContent = prettyDate(localIsoDate(), { weekday: 'short', month: 'short', day: 'numeric' });
    $('#diary-date').value = localIsoDate();
    applyTheme(localStorage.getItem(THEME_KEY) || 'light');
    navigate('overview');
    refreshDashboard();
  }

  function applyTheme(theme) {
    const dark = theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('#theme-toggle').setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
    $('.theme-icon').textContent = dark ? '☼' : '☾';
    $('.theme-label').textContent = `${dark ? 'Light' : 'Dark'} appearance`;
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  }

  function navigate(page) {
    if (page === 'admin' && state.user?.role !== 'admin') page = 'overview';
    state.page = page;
    $$('.page-view').forEach(view => { view.hidden = view.id !== `${page}-page`; });
    $$('.nav-link').forEach(link => link.classList.toggle('active', link.dataset.page === page));
    const headings = {
      overview: ['YOUR DAILY RHYTHM', 'A fresh start, <em>every day.</em>', "A little awareness goes a long way. Here's your day so far."],
      foods: ['A LIBRARY OF GOOD THINGS', 'Find your next <em>favorite.</em>', 'Everyday ingredients and nourishing bites, all in one place.'],
      diary: ['YOUR FOOD STORY', 'A day worth <em>noticing.</em>', 'A gentle look at the things that nourished you.'],
      admin: ['CURATE THE LIBRARY', 'Make space for <em>good food.</em>', 'Add thoughtful food options for the Nutrify community.']
    };
    const heading = headings[page] || headings.overview;
    $('#page-eyebrow').textContent = heading[0];
    $('#page-title').innerHTML = heading[1];
    $('#page-subtitle').textContent = heading[2];
    if (page === 'foods') renderFoods();
    if (page === 'diary') refreshEntries($('#diary-date').value || localIsoDate());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function refreshDashboard() {
    try {
      const foods = await request('/api/foods/foods');
      state.foods = Array.isArray(foods) ? foods : [];
      renderFoodShowcase();
      renderFoods();
      await refreshEntries(localIsoDate());
    } catch (error) {
      showToast(error.message);
      if (state.token) $('#today-list').innerHTML = `<div class="empty-note"><span>!</span><p>${escapeHtml(error.message)}</p></div>`;
    }
  }

  async function refreshEntries(isoDate) {
    const dateInput = $('#diary-date');
    if (dateInput && !dateInput.value) dateInput.value = localIsoDate();
    if (!state.user?.id || !isoDate) return;
    try {
      const result = await request(`/api/tracks/myTrack/${encodeURIComponent(state.user.id)}/${encodeURIComponent(isoDate)}`);
      state.entries = Array.isArray(result) ? result : result ? [result] : [];
      updateSummary();
      renderToday();
      renderDiary();
    } catch (error) {
      showToast(error.message);
      state.entries = [];
      updateSummary();
      renderToday();
      renderDiary(error.message);
    }
  }

  function entryFood(entry) {
    if (entry?.foodId && typeof entry.foodId === 'object') return entry.foodId;
    const id = typeof entry?.foodId === 'string' ? entry.foodId : entry?.foodId?._id;
    return state.foods.find(food => food._id === id) || null;
  }

  function entryCalories(entry) {
    const food = entryFood(entry);
    return (Number(food?.calories) || 0) * (Number(entry?.quantity) || 0);
  }

  function calculateTotals() {
    return state.entries.reduce((totals, entry) => {
      const food = entryFood(entry);
      const multiplier = Number(entry?.quantity) || 0;
      totals.calories += (Number(food?.calories) || 0) * multiplier;
      totals.protein += (Number(food?.protein) || 0) * multiplier;
      totals.carbs += (Number(food?.carbs) || 0) * multiplier;
      totals.fats += (Number(food?.fats) || 0) * multiplier;
      return totals;
    }, { calories: 0, protein: 0, carbs: 0, fats: 0 });
  }

  function displayNumber(value) {
    return Math.round(Number(value) || 0).toLocaleString();
  }

  function updateSummary() {
    const totals = calculateTotals();
    $('#calorie-total').textContent = displayNumber(totals.calories);
    $('#calorie-consumed').textContent = `${displayNumber(totals.calories)} kcal`;
    $('#calorie-ring').style.background = `conic-gradient(#4b805b ${Math.min(360, totals.calories / 2000 * 360)}deg, var(--line) 0deg)`;
    [['protein', 120], ['carbs', 250], ['fats', 70]].forEach(([name, goal]) => {
      $(`#${name}-total`).textContent = `${displayNumber(totals[name])}g`;
      $(`#${name}-meter`).style.width = `${Math.min(100, totals[name] / goal * 100)}%`;
      $(`#diary-${name}`).textContent = displayNumber(totals[name]);
    });
    $('#diary-calories').textContent = displayNumber(totals.calories);
    $('#today-count').textContent = `${state.entries.length} ${state.entries.length === 1 ? 'item' : 'items'}`;
  }

  function renderToday() {
    const list = $('#today-list');
    const entries = state.entries.slice(-3).reverse();
    if (!entries.length) {
      list.innerHTML = '<div class="empty-note"><span>✳</span><p>Your first bite of the day<br>is waiting to be logged.</p></div>';
      return;
    }
    list.innerHTML = entries.map(entry => {
      const food = entryFood(entry);
      const name = food?.name || 'Food entry';
      return `<div class="today-entry"><img class="food-image" src="${escapeHtml(food?.image || '')}" alt="" loading="lazy"><span><strong>${escapeHtml(name)}</strong><small>${escapeHtml(entry.quantity)} serving${Number(entry.quantity) === 1 ? '' : 's'}</small></span><b>${displayNumber(entryCalories(entry))} kcal</b></div>`;
    }).join('');
  }

  function renderDiary(errorMessage = '') {
    const isoDate = $('#diary-date').value || localIsoDate();
    $('#diary-list-title').textContent = isoDate === localIsoDate() ? "Today's food" : prettyDate(isoDate, { month: 'long', day: 'numeric' });
    const container = $('#diary-list');
    if (!state.entries.length) {
      const message = errorMessage || 'No food logged for this day yet. Add something when you’re ready.';
      container.innerHTML = `<div class="diary-empty"><span>✳</span><p>${escapeHtml(message)}</p></div>`;
      return;
    }
    container.innerHTML = state.entries.map(entry => {
      const food = entryFood(entry);
      const name = food?.name || 'Food entry';
      const protein = (Number(food?.protein) || 0) * (Number(entry.quantity) || 0);
      return `<article class="diary-entry"><img class="food-image" src="${escapeHtml(food?.image || '')}" alt="" loading="lazy"><div class="diary-entry-copy"><strong>${escapeHtml(name)}</strong><span>${escapeHtml(food?.category || 'Food')} · ${escapeHtml(entry.quantity)} serving${Number(entry.quantity) === 1 ? '' : 's'}${food?.servingSize ? ` · ${escapeHtml(food.servingSize)} ${escapeHtml(food.servingUnit || 'g')} each` : ''}</span></div><div class="diary-entry-nutrition"><strong>${displayNumber(entryCalories(entry))} kcal</strong><span>${displayNumber(protein)}g protein</span></div></article>`;
    }).join('');
  }

  function renderFilters() {
    const categories = ['All foods', ...new Set(state.foods.map(food => food.category).filter(Boolean))];
    $('#category-filters').innerHTML = categories.map(category => `<button type="button" class="filter-chip${category === state.category ? ' active' : ''}" data-category="${escapeHtml(category)}">${escapeHtml(category)}</button>`).join('');
  }

  function renderFoodShowcase() {
    const showcase = $('#food-showcase');
    const featuredFood = state.foods.find(food => food.image) || state.foods[0];
    if (!featuredFood) {
      showcase.innerHTML = '<div class="showcase-empty"><span>✳</span><p>Your food gallery will appear here.</p></div>';
      $('#showcase-name').textContent = 'Fresh from the library';
      $('#showcase-category').textContent = 'Add a food to get started';
      $('#showcase-calories').textContent = '—';
      $('#showcase-protein').textContent = '—';
      $('#showcase-carbs').textContent = '—';
      return;
    }

    const foods = state.foods.filter(food => food.image).slice(0, 5);
    const step = Math.min(58, Math.max(32, showcase.clientWidth * 0.15));
    const offsets = [-2 * step, -step, 0, step, 2 * step];
    const rotations = [-10, 8, -3, 7, -9];
    showcase.innerHTML = foods.map((food, index) => `
      <div class="showcase-card" style="--card-x:${offsets[index]}px;--card-hover-x:${offsets[index] * 1.35}px;--card-rotation:${rotations[index]}deg;--card-delay:${index * 70}ms;--card-layer:${index + 1}">
        <img src="${escapeHtml(food.image)}" alt="${escapeHtml(food.name)}" loading="lazy">
        <span>${escapeHtml(food.name)}</span>
      </div>
    `).join('');
    $('#showcase-name').textContent = featuredFood.name || 'Fresh pick';
    $('#showcase-category').textContent = featuredFood.category || 'From the food library';
    $('#showcase-calories').textContent = `${displayNumber(featuredFood.calories)} kcal`;
    $('#showcase-protein').textContent = `${displayNumber(featuredFood.protein)}g`;
    $('#showcase-carbs').textContent = `${displayNumber(featuredFood.carbs)}g`;
  }

  function renderFoods() {
    if (!$('#food-grid')) return;
    renderFilters();
    const search = $('#food-search').value.trim().toLowerCase();
    const foods = state.foods.filter(food => {
      const matchesCategory = state.category === 'All foods' || food.category === state.category;
      const matchesSearch = !search || `${food.name || ''} ${food.category || ''} ${food.foodType || ''}`.toLowerCase().includes(search);
      return matchesCategory && matchesSearch;
    });
    $('#food-count').textContent = foods.length;
    if (!foods.length) {
      const message = state.foods.length ? 'Try another search or category.' : 'The food library is ready for its first delicious addition.';
      const title = state.foods.length ? 'No matches just yet' : 'Nothing on the menu yet';
      $('#food-grid').innerHTML = `<div class="empty-state"><span>✳</span><h3>${title}</h3><p>${message}</p></div>`;
      return;
    }
    $('#food-grid').innerHTML = foods.map(food => {
      const id = escapeHtml(food._id);
      return `<article class="food-card">
        <div class="food-image-wrap"><img class="food-image" src="${escapeHtml(food.image || '')}" alt="${escapeHtml(food.name)}" loading="lazy"><span class="food-category">${escapeHtml(food.category || 'Food')}</span></div>
        <div class="food-card-body">
          <div class="food-card-title"><h3 title="${escapeHtml(food.name)}">${escapeHtml(food.name)}</h3><span class="food-type">${food.foodType === 'Vegetarian' ? '●' : '◉'} ${escapeHtml(food.foodType || '')}</span></div>
          <p class="food-serving">Per ${escapeHtml(food.servingSize || 100)} ${escapeHtml(food.servingUnit || 'g')} serving</p>
          <div class="food-details">
            <div><strong>${displayNumber(food.calories)}</strong><span>Calories</span></div>
            <div><strong>${displayNumber(food.protein)}g</strong><span>Protein</span></div>
            <div><strong>${displayNumber(food.carbs)}g</strong><span>Carbs</span></div>
          </div>
          <button class="food-card-action" type="button" data-food-id="${id}"><span>Add to today's diary</span><span>＋</span></button>
        </div>
      </article>`;
    }).join('');
  }

  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200);
  }

  function openTrackModal(food) {
    state.selectedFood = food;
    $('#modal-food-name').textContent = food.name;
    $('#modal-food-serving').textContent = `One serving · ${food.servingSize || 100} ${food.servingUnit || 'g'}`;
    $('#track-form').elements.date.value = $('#diary-date').value || localIsoDate();
    setFeedback($('#track-feedback'), '');
    $('#track-modal').hidden = false;
    $('#track-form').elements.quantity.focus();
  }

  function closeTrackModal() {
    $('#track-modal').hidden = true;
    state.selectedFood = null;
  }

  function showAuthMode(register) {
    $('#login-form').hidden = register;
    $('#register-form').hidden = !register;
    $('#auth-title').textContent = register ? 'Let’s get to know you.' : 'Good to see you.';
    $('#auth-eyebrow').textContent = register ? 'YOUR JOURNEY STARTS HERE' : 'WELCOME BACK';
    $('#auth-description').textContent = register ? 'Create your account and make this space yours.' : 'Sign in to pick up where you left off.';
    $('#auth-switch-prompt').textContent = register ? 'Already a member?' : 'New around here?';
    $('#auth-switch').innerHTML = register ? 'Sign in instead <span>↗</span>' : 'Create an account <span>↗</span>';
    setFeedback($('#auth-feedback'), '');
  }

  $('#copyright-year').textContent = new Date().getFullYear();
  $('#auth-switch').addEventListener('click', () => showAuthMode($('#register-form').hidden));
  $('#login-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = $('button[type="submit"]', form);
    setFeedback($('#auth-feedback'), '');
    setBusy(button, true, 'Signing in…');
    try {
      const result = await request('/api/users/login', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      if (!result?.token) {
        const message = typeof result === 'string' ? result : result?.message;
        throw new Error(message || 'The server did not return a sign-in session. Check the server logs and authentication configuration.');
      }
      state.token = result.token;
      state.user = decodeToken(result.token);
      if (!state.user?.id || !state.user?.role) throw new Error('The sign-in response was not a valid session.');
      localStorage.setItem(TOKEN_KEY, state.token);
      form.reset();
      showApp();
    } catch (error) {
      setFeedback($('#auth-feedback'), error.message);
    } finally {
      setBusy(button, false);
    }
  });

  $('#register-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = $('button[type="submit"]', form);
    const values = Object.fromEntries(new FormData(form));
    ['age', 'height', 'weight'].forEach(key => { values[key] = Number(values[key]); });
    values.role = 'user';
    setFeedback($('#auth-feedback'), '');
    setBusy(button, true, 'Creating account…');
    try {
      const result = await request('/api/users/register', { method: 'POST', body: JSON.stringify(values) });
      setFeedback($('#auth-feedback'), result?.message || 'Account created. Sign in to get started.', true);
      form.reset();
      showAuthMode(false);
      setFeedback($('#auth-feedback'), result?.message || 'Account created. Sign in to get started.', true);
      $('#login-form [name="email"]').value = values.email;
      $('#login-form [name="password"]').focus();
    } catch (error) {
      setFeedback($('#auth-feedback'), error.message);
    } finally {
      setBusy(button, false);
    }
  });

  $('#logout-button').addEventListener('click', () => {
    clearSession();
    showAuth();
    showAuthMode(false);
  });
  $('#theme-toggle').addEventListener('click', () => {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });
  $('#main-nav').addEventListener('click', event => {
    const button = event.target.closest('[data-page]');
    if (button) navigate(button.dataset.page);
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-page]');
    if (button && !button.closest('#main-nav')) navigate(button.dataset.page);
  });
  $('#food-search').addEventListener('input', renderFoods);
  $('#category-filters').addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    state.category = button.dataset.category;
    renderFoods();
  });
  $('#food-grid').addEventListener('click', event => {
    const button = event.target.closest('[data-food-id]');
    if (!button) return;
    const food = state.foods.find(item => item._id === button.dataset.foodId);
    if (food) openTrackModal(food);
  });
  $('#diary-date').addEventListener('change', event => refreshEntries(event.target.value || localIsoDate()));
  $('#close-modal').addEventListener('click', closeTrackModal);
  $('#track-modal').addEventListener('click', event => {
    if (event.target === $('#track-modal')) closeTrackModal();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeTrackModal();
    }
  });
  document.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement && event.target.classList.contains('food-image')) {
      event.target.classList.add('image-failed');
    }
  }, true);

  $('#track-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = $('button[type="submit"]', form);
    const values = new FormData(form);
    const isoDate = String(values.get('date'));
    const quantity = Number(values.get('quantity'));
    if (!state.selectedFood || !Number.isFinite(quantity) || quantity <= 0) {
      setFeedback($('#track-feedback'), 'Enter a quantity greater than zero.');
      return;
    }
    setFeedback($('#track-feedback'), '');
    setBusy(button, true, 'Saving your entry…');
    const foodName = state.selectedFood.name;
    try {
      await request('/api/tracks/addFoodTrack', {
        method: 'POST',
        body: JSON.stringify({
          userId: state.user.id,
          foodId: state.selectedFood._id,
          date: toTrackDate(isoDate),
          quantity
        })
      });
      closeTrackModal();
      showToast(`${foodName} added to your diary.`);
      await refreshEntries(isoDate);
      if (state.page === 'overview' && isoDate !== localIsoDate()) await refreshEntries(localIsoDate());
    } catch (error) {
      setFeedback($('#track-feedback'), error.message);
    } finally {
      setBusy(button, false);
    }
  });

  $('#add-food-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = $('button[type="submit"]', form);
    const values = Object.fromEntries(new FormData(form));
    nutrientFields.forEach(key => { values[key] = Number(values[key]); });
    setFeedback($('#admin-feedback'), '');
    setBusy(button, true, 'Adding food…');
    try {
      const result = await request('/api/foods/addNewDish', { method: 'POST', body: JSON.stringify(values) });
      form.reset();
      form.elements.servingSize.value = 100;
      form.elements.servingUnit.value = 'g';
      setFeedback($('#admin-feedback'), result?.message || result?.messgae || 'Food added to the library.', true);
      await refreshDashboard();
      showToast('Your new food is in the library.');
    } catch (error) {
      setFeedback($('#admin-feedback'), error.message);
    } finally {
      setBusy(button, false);
    }
  });

  const initialTheme = localStorage.getItem(THEME_KEY);
  if (initialTheme) applyTheme(initialTheme);
  if (state.token) {
    state.user = decodeToken(state.token);
    if (state.user?.id && state.user?.role) showApp();
    else {
      clearSession();
      showAuth();
    }
  } else {
    showAuth();
  }
})();
