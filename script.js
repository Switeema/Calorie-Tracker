/* ============================================
   CalorieFlow — Application Logic
   ============================================ */

(function () {
    'use strict';

    // ========== Constants ==========
    const STORAGE_KEYS = {
        ENTRIES: 'calorieflow_entries',
        SETTINGS: 'calorieflow_settings',
    };

    const DEFAULT_SETTINGS = {
        dailyGoal: 2000,
        userName: '',
    };

    const MEAL_LABELS = {
        breakfast: '🌅 Breakfast',
        lunch: '☀️ Lunch',
        dinner: '🌙 Dinner',
        snack: '🍪 Snack',
    };

    const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];

    // ========== State ==========
    let settings = { ...DEFAULT_SETTINGS };
    let allEntries = []; // All entries across all dates

    // ========== DOM Elements ==========
    const dom = {
        dateDisplay: document.getElementById('date-display'),
        caloriesConsumed: document.getElementById('calories-consumed'),
        caloriesRemaining: document.getElementById('calories-remaining'),
        caloriesGoal: document.getElementById('calories-goal'),
        progressRingFill: document.getElementById('progress-ring-fill'),
        breakfastCal: document.getElementById('breakfast-cal'),
        lunchCal: document.getElementById('lunch-cal'),
        dinnerCal: document.getElementById('dinner-cal'),
        snackCal: document.getElementById('snack-cal'),
        breakfastBar: document.getElementById('breakfast-bar'),
        lunchBar: document.getElementById('lunch-bar'),
        dinnerBar: document.getElementById('dinner-bar'),
        snackBar: document.getElementById('snack-bar'),
        foodForm: document.getElementById('food-form'),
        foodName: document.getElementById('food-name'),
        foodCalories: document.getElementById('food-calories'),
        foodMeal: document.getElementById('food-meal'),
        logEntries: document.getElementById('log-entries'),
        emptyState: document.getElementById('empty-state'),
        btnClearAll: document.getElementById('btn-clear-all'),
        btnSettings: document.getElementById('btn-settings'),
        modalOverlay: document.getElementById('modal-overlay'),
        modalClose: document.getElementById('modal-close'),
        goalInput: document.getElementById('goal-input'),
        userNameInput: document.getElementById('user-name'),
        btnSaveSettings: document.getElementById('btn-save-settings'),
        btnResetAll: document.getElementById('btn-reset-all'),
        weeklyChart: document.getElementById('weekly-chart'),
        toastContainer: document.getElementById('toast-container'),
    };

    // ========== Utility Functions ==========

    function getTodayKey() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function getDateKey(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    function formatTime(date) {
        const h = date.getHours();
        const m = String(date.getMinutes()).padStart(2, '0');
        const ampm = h >= 12 ? 'PM' : 'AM';
        const hour12 = h % 12 || 12;
        return `${hour12}:${m} ${ampm}`;
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
    }

    function animateNumber(element, target, duration = 600) {
        const start = parseInt(element.textContent) || 0;
        const diff = target - start;
        if (diff === 0) return;

        const startTime = performance.now();

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(start + diff * eased);
            element.textContent = current;

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    }

    // ========== Storage ==========

    function loadSettings() {
        try {
            const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
            if (saved) {
                settings = { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
            }
        } catch (e) {
            console.warn('Failed to load settings:', e);
        }
    }

    function saveSettings() {
        try {
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
        } catch (e) {
            console.warn('Failed to save settings:', e);
        }
    }

    function loadEntries() {
        try {
            const saved = localStorage.getItem(STORAGE_KEYS.ENTRIES);
            if (saved) {
                allEntries = JSON.parse(saved);
            }
        } catch (e) {
            console.warn('Failed to load entries:', e);
            allEntries = [];
        }
    }

    function saveEntries() {
        try {
            localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(allEntries));
        } catch (e) {
            console.warn('Failed to save entries:', e);
        }
    }

    function getTodayEntries() {
        const todayKey = getTodayKey();
        return allEntries.filter(e => e.dateKey === todayKey);
    }

    // ========== Toast Notifications ==========

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const icons = {
            success: '✓',
            error: '✗',
            info: 'ℹ',
        };

        toast.innerHTML = `<span>${icons[type] || ''}</span> ${message}`;
        dom.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('removing');
            toast.addEventListener('animationend', () => toast.remove());
        }, 2800);
    }

    // ========== UI Updates ==========

    function updateDateDisplay() {
        const now = new Date();
        const day = DAY_NAMES[now.getDay()];
        const month = MONTH_NAMES[now.getMonth()];
        const date = now.getDate();
        const suffix = getOrdinalSuffix(date);

        let greeting = '';
        if (settings.userName) {
            const hour = now.getHours();
            if (hour < 12) greeting = `Good morning, ${settings.userName}! · `;
            else if (hour < 17) greeting = `Good afternoon, ${settings.userName}! · `;
            else greeting = `Good evening, ${settings.userName}! · `;
        }

        dom.dateDisplay.textContent = `${greeting}${day}, ${month} ${date}${suffix}`;
    }

    function getOrdinalSuffix(n) {
        const s = ['th', 'st', 'nd', 'rd'];
        const v = n % 100;
        return s[(v - 20) % 10] || s[v] || s[0];
    }

    function updateProgressRing() {
        const todayEntries = getTodayEntries();
        const consumed = todayEntries.reduce((sum, e) => sum + e.calories, 0);
        const goal = settings.dailyGoal;
        const remaining = Math.max(0, goal - consumed);
        const percentage = Math.min(consumed / goal, 1);

        // Ring circumference = 2 * π * r = 2 * π * 78 ≈ 490.09
        const circumference = 2 * Math.PI * 78;
        const offset = circumference * (1 - percentage);

        dom.progressRingFill.style.strokeDasharray = circumference;
        dom.progressRingFill.style.strokeDashoffset = offset;

        animateNumber(dom.caloriesConsumed, consumed);
        animateNumber(dom.caloriesRemaining, remaining);
        dom.caloriesGoal.textContent = goal;

        // Color change when over goal
        if (consumed > goal) {
            dom.caloriesConsumed.style.background = 'linear-gradient(135deg, #ef4444, #dc2626)';
            dom.caloriesConsumed.style.webkitBackgroundClip = 'text';
            dom.caloriesConsumed.style.backgroundClip = 'text';
        } else {
            dom.caloriesConsumed.style.background = 'linear-gradient(135deg, #f97316, #ef4444, #ec4899)';
            dom.caloriesConsumed.style.webkitBackgroundClip = 'text';
            dom.caloriesConsumed.style.backgroundClip = 'text';
        }
    }

    function updateMealBreakdown() {
        const todayEntries = getTodayEntries();
        const goal = settings.dailyGoal;

        const meals = {
            breakfast: 0,
            lunch: 0,
            dinner: 0,
            snack: 0,
        };

        todayEntries.forEach(entry => {
            if (meals.hasOwnProperty(entry.mealType)) {
                meals[entry.mealType] += entry.calories;
            }
        });

        dom.breakfastCal.textContent = `${meals.breakfast} cal`;
        dom.lunchCal.textContent = `${meals.lunch} cal`;
        dom.dinnerCal.textContent = `${meals.dinner} cal`;
        dom.snackCal.textContent = `${meals.snack} cal`;

        // Update bars (percentage of goal per meal, max 100%)
        const barMax = goal * 0.5; // Each meal bar maxes at 50% of goal
        dom.breakfastBar.style.width = `${Math.min((meals.breakfast / barMax) * 100, 100)}%`;
        dom.lunchBar.style.width = `${Math.min((meals.lunch / barMax) * 100, 100)}%`;
        dom.dinnerBar.style.width = `${Math.min((meals.dinner / barMax) * 100, 100)}%`;
        dom.snackBar.style.width = `${Math.min((meals.snack / barMax) * 100, 100)}%`;
    }

    function renderLog() {
        const todayEntries = getTodayEntries();

        // Clear existing entries (except empty state)
        const existingEntries = dom.logEntries.querySelectorAll('.log-entry');
        existingEntries.forEach(el => el.remove());

        if (todayEntries.length === 0) {
            dom.emptyState.style.display = 'flex';
            dom.btnClearAll.style.display = 'none';
            return;
        }

        dom.emptyState.style.display = 'none';
        dom.btnClearAll.style.display = 'block';

        // Sort by timestamp, newest first
        const sorted = [...todayEntries].sort((a, b) => b.timestamp - a.timestamp);

        sorted.forEach((entry, index) => {
            const el = createEntryElement(entry);
            el.style.animationDelay = `${index * 0.04}s`;
            dom.logEntries.insertBefore(el, dom.emptyState);
        });
    }

    function createEntryElement(entry) {
        const div = document.createElement('div');
        div.className = 'log-entry';
        div.dataset.id = entry.id;

        const time = formatTime(new Date(entry.timestamp));

        div.innerHTML = `
            <div class="entry-color ${entry.mealType}"></div>
            <div class="entry-info">
                <div class="entry-name" title="${entry.name}">${escapeHtml(entry.name)}</div>
                <div class="entry-meta">
                    <span>${MEAL_LABELS[entry.mealType] || entry.mealType}</span>
                    <span>·</span>
                    <span>${time}</span>
                </div>
            </div>
            <div class="entry-calories">${entry.calories} cal</div>
            <button class="entry-delete" title="Delete entry" aria-label="Delete ${entry.name}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
            </button>
        `;

        // Delete handler
        div.querySelector('.entry-delete').addEventListener('click', () => {
            deleteEntry(entry.id, div);
        });

        return div;
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function deleteEntry(id, element) {
        element.classList.add('removing');

        element.addEventListener('animationend', () => {
            allEntries = allEntries.filter(e => e.id !== id);
            saveEntries();
            renderLog();
            updateProgressRing();
            updateMealBreakdown();
            updateWeeklyChart();
            showToast('Entry removed', 'info');
        });
    }

    // ========== Weekly Chart ==========

    function updateWeeklyChart() {
        dom.weeklyChart.innerHTML = '';

        const today = new Date();
        const todayDayIndex = today.getDay();

        // Get last 7 days
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            days.push(d);
        }

        // Calculate calories per day
        const dailyCalories = days.map(d => {
            const key = getDateKey(d);
            return allEntries
                .filter(e => e.dateKey === key)
                .reduce((sum, e) => sum + e.calories, 0);
        });

        const maxCal = Math.max(settings.dailyGoal, ...dailyCalories);

        days.forEach((d, index) => {
            const cal = dailyCalories[index];
            const isToday = index === 6;
            const heightPercent = maxCal > 0 ? (cal / maxCal) * 100 : 0;
            const goalHeightPercent = maxCal > 0 ? (settings.dailyGoal / maxCal) * 100 : 0;

            const dayEl = document.createElement('div');
            dayEl.className = 'chart-day';

            dayEl.innerHTML = `
                <span class="chart-value">${cal > 0 ? cal : '—'}</span>
                <div class="chart-bar-container">
                    ${index === 6 ? `<div class="chart-goal-line" style="bottom: ${goalHeightPercent}%"></div>` : ''}
                    <div class="chart-bar ${isToday ? 'today' : ''} ${cal === 0 ? 'empty' : ''}" 
                         style="height: ${Math.max(heightPercent, 2)}%;"
                         title="${cal} calories"></div>
                </div>
                <span class="chart-label ${isToday ? 'today' : ''}">${DAY_NAMES[d.getDay()]}</span>
            `;

            dom.weeklyChart.appendChild(dayEl);
        });
    }

    // ========== Event Handlers ==========

    function handleFormSubmit(e) {
        e.preventDefault();

        const name = dom.foodName.value.trim();
        const calories = parseInt(dom.foodCalories.value);
        const mealType = dom.foodMeal.value;

        if (!name || !calories || !mealType) {
            showToast('Please fill in all fields', 'error');
            return;
        }

        if (calories < 1 || calories > 10000) {
            showToast('Calories must be between 1 and 10,000', 'error');
            return;
        }

        const entry = {
            id: generateId(),
            name: name,
            calories: calories,
            mealType: mealType,
            timestamp: Date.now(),
            dateKey: getTodayKey(),
        };

        allEntries.push(entry);
        saveEntries();

        // Reset form
        dom.foodForm.reset();
        dom.foodName.focus();

        // Update UI
        renderLog();
        updateProgressRing();
        updateMealBreakdown();
        updateWeeklyChart();

        showToast(`Added ${name} (${calories} cal)`, 'success');
    }

    function handleClearAll() {
        const todayEntries = getTodayEntries();
        if (todayEntries.length === 0) return;

        if (!confirm('Clear all entries for today? This cannot be undone.')) return;

        const todayKey = getTodayKey();
        allEntries = allEntries.filter(e => e.dateKey !== todayKey);
        saveEntries();

        renderLog();
        updateProgressRing();
        updateMealBreakdown();
        updateWeeklyChart();

        showToast('All entries cleared for today', 'info');
    }

    function openSettings() {
        dom.goalInput.value = settings.dailyGoal;
        dom.userNameInput.value = settings.userName || '';
        dom.modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeSettings() {
        dom.modalOverlay.classList.remove('active');
        document.body.style.overflow = '';
    }

    function handleSaveSettings() {
        const goal = parseInt(dom.goalInput.value);
        const name = dom.userNameInput.value.trim();

        if (!goal || goal < 500 || goal > 10000) {
            showToast('Goal must be between 500 and 10,000', 'error');
            return;
        }

        settings.dailyGoal = goal;
        settings.userName = name;
        saveSettings();

        updateDateDisplay();
        updateProgressRing();
        updateMealBreakdown();
        updateWeeklyChart();

        closeSettings();
        showToast('Settings saved!', 'success');
    }

    function handleResetAll() {
        if (!confirm('This will permanently delete ALL your data. Are you sure?')) return;
        if (!confirm('This action CANNOT be undone. Proceed?')) return;

        localStorage.removeItem(STORAGE_KEYS.ENTRIES);
        localStorage.removeItem(STORAGE_KEYS.SETTINGS);

        allEntries = [];
        settings = { ...DEFAULT_SETTINGS };

        renderLog();
        updateProgressRing();
        updateMealBreakdown();
        updateWeeklyChart();
        updateDateDisplay();

        closeSettings();
        showToast('All data has been reset', 'info');
    }

    // ========== Event Listeners ==========

    function bindEvents() {
        // Form
        dom.foodForm.addEventListener('submit', handleFormSubmit);

        // Clear all
        dom.btnClearAll.addEventListener('click', handleClearAll);

        // Settings
        dom.btnSettings.addEventListener('click', openSettings);
        dom.modalClose.addEventListener('click', closeSettings);
        dom.btnSaveSettings.addEventListener('click', handleSaveSettings);
        dom.btnResetAll.addEventListener('click', handleResetAll);

        // Close modal on overlay click
        dom.modalOverlay.addEventListener('click', (e) => {
            if (e.target === dom.modalOverlay) {
                closeSettings();
            }
        });

        // Close modal on Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && dom.modalOverlay.classList.contains('active')) {
                closeSettings();
            }
        });

        // Allow pressing Enter in calorie input to move to meal selector
        dom.foodCalories.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                dom.foodMeal.focus();
            }
        });
    }

    // ========== Initialization ==========

    function init() {
        loadSettings();
        loadEntries();

        updateDateDisplay();
        updateProgressRing();
        updateMealBreakdown();
        renderLog();
        updateWeeklyChart();

        bindEvents();

        // Update date at midnight
        scheduleNextDayRefresh();
    }

    function scheduleNextDayRefresh() {
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        const msUntilMidnight = tomorrow - now;

        setTimeout(() => {
            updateDateDisplay();
            updateProgressRing();
            updateMealBreakdown();
            renderLog();
            updateWeeklyChart();
            scheduleNextDayRefresh();
        }, msUntilMidnight);
    }

    // Start the app
    init();
})();
