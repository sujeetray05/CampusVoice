/**
 * CampusVoice — Community Discussions Script
 * ------------------------------------------
 * Handles:
 *  - Loading & rendering feedback cards from CampusVoiceAPI
 *  - Safe DOM creation (textContent only, no raw HTML injection)
 *  - Category filtering & URL ?category= deep-linking
 *  - Debounced search (300ms)
 *  - Sorting (Newest / Most Upvoted)
 *  - Demonstration upvoting with persistent voted state
 *  - Empty state & toast notifications
 *  - Mobile navigation menu toggle
 */

(function () {
  'use strict';

  const feedEl       = document.getElementById('discussionsFeed');
  const emptyStateEl = document.getElementById('emptyState');
  const searchInput  = document.getElementById('searchInput');
  const filterBtns   = document.querySelectorAll('.filter-btn');
  const sortBtns     = document.querySelectorAll('.sort-btn');
  const toastEl      = document.getElementById('toast');

  if (!feedEl) return; // guard: only run on discussions page

  const state = {
    category: 'all',
    search: '',
    sort: 'newest',
  };

  let searchTimer = null;
  let toastTimer  = null;

  /* ───────────────────── TOAST HELPER ────────────────────────── */
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 3000);
  }

  /* ───────────────────── MOBILE NAV ──────────────────────────── */
  function initMobileNav() {
    const hamburger  = document.querySelector('.hamburger');
    const mobileMenu = document.getElementById('mobile-menu');
    if (!hamburger || !mobileMenu) return;

    function closeMenu() {
      mobileMenu.classList.remove('nav-open', 'is-open');
      hamburger.classList.remove('is-active');
      hamburger.setAttribute('aria-expanded', 'false');
      mobileMenu.setAttribute('aria-hidden', 'true');
    }

    hamburger.addEventListener('click', function (e) {
      e.stopPropagation();
      const isOpen = mobileMenu.classList.contains('nav-open') || mobileMenu.classList.contains('is-open');
      if (isOpen) {
        closeMenu();
      } else {
        mobileMenu.classList.add('nav-open', 'is-open');
        hamburger.classList.add('is-active');
        hamburger.setAttribute('aria-expanded', 'true');
        mobileMenu.setAttribute('aria-hidden', 'false');
      }
    });

    document.addEventListener('click', function (e) {
      if (
        (mobileMenu.classList.contains('nav-open') || mobileMenu.classList.contains('is-open')) &&
        !mobileMenu.contains(e.target) &&
        !hamburger.contains(e.target)
      ) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ───────────────────── STATUS CLASS MAP ────────────────────── */
  function getStatusClass(status) {
    switch (status) {
      case 'In Progress':
        return 'status-in-progress';
      case 'Resolved':
        return 'status-resolved';
      case 'Pending':
      default:
        return 'status-pending';
    }
  }

  /* ───────────────────── SAFE CARD RENDERER ──────────────────── */
  function createFeedbackCard(item, votedSet) {
    const api = window.CampusVoiceAPI;
    const categorySlug = api && api.normalizeCategorySlug
      ? api.normalizeCategorySlug(item.category)
      : String(item.category || 'other').toLowerCase().replace(/\s+/g, '-');
    const categoryLabel = api && api.getCategoryLabel
      ? api.getCategoryLabel(item.category).toUpperCase()
      : String(item.category || 'OTHER').toUpperCase();

    const article = document.createElement('article');
    article.className = 'feedback-card';
    article.setAttribute('data-id', item.id);
    article.setAttribute('data-category', categorySlug);

    // Header
    const header = document.createElement('div');
    header.className = 'card-header';

    const author = document.createElement('span');
    author.className = 'card-author';
    author.textContent = 'Anonymous Student';

    const category = document.createElement('span');
    category.className = 'card-category';
    category.textContent = categoryLabel;

    header.appendChild(author);
    header.appendChild(category);

    // Title
    const title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = item.title || '';

    // Description
    const desc = document.createElement('p');
    desc.className = 'card-desc';
    desc.textContent = item.description || '';

    // Footer
    const footer = document.createElement('div');
    footer.className = 'card-footer';

    const isVoted = votedSet.has(item.id);
    const upvoteBtn = document.createElement('button');
    upvoteBtn.className = 'upvote-btn' + (isVoted ? ' voted' : '');
    upvoteBtn.setAttribute('type', 'button');
    upvoteBtn.setAttribute('aria-label', 'Upvote this post');
    upvoteBtn.setAttribute('aria-pressed', isVoted ? 'true' : 'false');
    upvoteBtn.setAttribute('data-id', item.id);

    const arrow = document.createElement('span');
    arrow.className = 'upvote-arrow';
    arrow.textContent = '↑';

    const count = document.createElement('span');
    count.className = 'upvote-count';
    count.textContent = String(item.upvotes != null ? item.upvotes : 0);

    upvoteBtn.appendChild(arrow);
    upvoteBtn.appendChild(count);

    upvoteBtn.addEventListener('click', function () {
      handleUpvote(item.id, upvoteBtn, count);
    });

    const meta = document.createElement('div');
    meta.className = 'card-meta';

    const dateSpan = document.createElement('span');
    dateSpan.className = 'card-date';
    dateSpan.textContent = item.date || '';

    const statusSpan = document.createElement('span');
    const statusText = item.status || 'Pending';
    statusSpan.className = 'card-status ' + getStatusClass(statusText);
    statusSpan.textContent = '● ' + statusText;

    meta.appendChild(dateSpan);
    meta.appendChild(statusSpan);

    footer.appendChild(upvoteBtn);
    footer.appendChild(meta);

    article.appendChild(header);
    article.appendChild(title);
    article.appendChild(desc);
    article.appendChild(footer);

    return article;
  }

  /* ───────────────────── UPVOTE HANDLER ──────────────────────── */
  async function handleUpvote(feedbackId, btn, countEl) {
    if (!window.CampusVoiceAPI) return;

    btn.disabled = true;
    try {
      const res = await window.CampusVoiceAPI.upvoteFeedback(feedbackId);
      if (res && res.success) {
        countEl.textContent = String(res.newCount);
        btn.classList.add('voted');
        btn.setAttribute('aria-pressed', 'true');
        showToast('Upvoted! Thanks for supporting fellow students.');
      } else {
        showToast((res && res.error) || 'You have already upvoted this post.');
      }
    } catch (err) {
      showToast('Could not register upvote. Please try again.');
    } finally {
      btn.disabled = false;
    }
  }

  /* ───────────────────── LOAD DISCUSSIONS ────────────────────── */
  async function loadDiscussions() {
    if (!window.CampusVoiceAPI) return;

    try {
      const items = await window.CampusVoiceAPI.getFeedback({
        category: state.category,
        search: state.search,
        sort: state.sort,
      });

      const votedIds = window.CampusVoiceAPI.getVotedIds
        ? window.CampusVoiceAPI.getVotedIds()
        : [];
      const votedSet = new Set(votedIds);

      // Clear feed
      while (feedEl.firstChild) {
        feedEl.removeChild(feedEl.firstChild);
      }

      if (!items || items.length === 0) {
        if (emptyStateEl) emptyStateEl.style.display = 'block';
        return;
      }

      if (emptyStateEl) emptyStateEl.style.display = 'none';

      const frag = document.createDocumentFragment();
      items.forEach(function (item) {
        frag.appendChild(createFeedbackCard(item, votedSet));
      });
      feedEl.appendChild(frag);
    } catch (err) {
      showToast('Failed to load discussions.');
    }
  }

  /* ───────────────────── FILTERS / SEARCH / SORT ─────────────── */
  function setActiveCategory(categorySlug) {
    state.category = categorySlug || 'all';
    filterBtns.forEach(function (btn) {
      const isMatch = btn.getAttribute('data-category') === state.category;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });
  }

  function initControls() {
    // Category filter buttons
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const cat = btn.getAttribute('data-category') || 'all';
        setActiveCategory(cat);
        loadDiscussions();
      });
    });

    // Sort buttons
    sortBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const sortVal = btn.getAttribute('data-sort') || 'newest';
        state.sort = sortVal;
        sortBtns.forEach(function (b) {
          const isMatch = b === btn;
          b.classList.toggle('active', isMatch);
          b.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
        });
        loadDiscussions();
      });
    });

    // Debounced search input
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          state.search = searchInput.value.trim();
          loadDiscussions();
        }, 300);
      });

      // Keyboard shortcut: Cmd+K / Ctrl+K to focus search
      document.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          searchInput.focus();
        }
      });
    }
  }

  /* ───────────────────── INIT ────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', function () {
    initMobileNav();
    initControls();

    // Read ?category= from URL if present
    try {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get('category');
      if (catParam) {
        const normalized = window.CampusVoiceAPI && window.CampusVoiceAPI.normalizeCategorySlug
          ? window.CampusVoiceAPI.normalizeCategorySlug(catParam)
          : catParam.toLowerCase();
        // Check if a matching filter button exists
        const matchingBtn = Array.from(filterBtns).find(function (b) {
          return b.getAttribute('data-category') === normalized;
        });
        if (matchingBtn) {
          setActiveCategory(normalized);
        }
      }
    } catch (e) {
      // ignore URLSearchParams errors on older browsers
    }

    loadDiscussions();
  });
})();
