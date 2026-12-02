/**
 * CampusVoice — Main Landing Page & Shared UI Script
 * --------------------------------------------------
 * Handles:
 *  - Mobile navigation menu toggle & outside-click / Escape close
 *  - Navbar scroll state
 *  - Smooth scrolling for in-page anchor links
 *  - FAQ accordion (single-open pattern with ARIA attributes)
 *  - Subtle hero headline entrance animation
 *  - Global toast notification utility (window.showToast)
 */

(function () {
  'use strict';

  /* ───────────────────── TOAST UTILITY ───────────────────────── */
  function showToast(message, type) {
    var toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'alert');
      toast.setAttribute('aria-live', 'assertive');
      toast.setAttribute('aria-atomic', 'true');
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.remove('toast-error', 'toast-success', 'show');

    if (type === 'error') {
      toast.classList.add('toast-error');
    } else if (type === 'success') {
      toast.classList.add('toast-success');
    }

    // Force reflow so re-triggering restarts the transition cleanly
    void toast.offsetWidth;
    toast.classList.add('show');

    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(function () {
      toast.classList.remove('show');
    }, 3200);
  }

  window.showToast = showToast;

  /* ───────────────────── DOM READY ───────────────────────────── */
  document.addEventListener('DOMContentLoaded', function () {
    initMobileNav();
    initNavbarScroll();
    initSmoothScroll();
    initFaqAccordion();
    initHeroAnimation();
  });

  /* ───────────────────── MOBILE NAVIGATION ───────────────────── */
  function initMobileNav() {
    var hamburger = document.querySelector('.hamburger');
    var mobileMenu = document.getElementById('mobile-menu') || document.getElementById('nav-menu');

    if (!hamburger || !mobileMenu) return;

    function closeMenu() {
      mobileMenu.classList.remove('nav-open', 'is-open');
      hamburger.classList.remove('is-active');
      hamburger.setAttribute('aria-expanded', 'false');
      if (mobileMenu.id === 'mobile-menu') {
        mobileMenu.setAttribute('aria-hidden', 'true');
      }
    }

    function openMenu() {
      mobileMenu.classList.add('nav-open', 'is-open');
      hamburger.classList.add('is-active');
      hamburger.setAttribute('aria-expanded', 'true');
      if (mobileMenu.id === 'mobile-menu') {
        mobileMenu.setAttribute('aria-hidden', 'false');
      }
    }

    hamburger.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = mobileMenu.classList.contains('nav-open') || mobileMenu.classList.contains('is-open');
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    // Close when clicking any link inside mobile menu
    var menuLinks = mobileMenu.querySelectorAll('a');
    menuLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        closeMenu();
      });
    });

    // Close on outside click
    document.addEventListener('click', function (e) {
      if (
        (mobileMenu.classList.contains('nav-open') || mobileMenu.classList.contains('is-open')) &&
        !mobileMenu.contains(e.target) &&
        !hamburger.contains(e.target)
      ) {
        closeMenu();
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeMenu();
      }
    });
  }

  /* ───────────────────── NAVBAR SCROLL ───────────────────────── */
  function initNavbarScroll() {
    var navbar = document.querySelector('.navbar');
    if (!navbar) return;

    function onScroll() {
      if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ───────────────────── SMOOTH SCROLLING ────────────────────── */
  function initSmoothScroll() {
    var anchors = document.querySelectorAll('a[href^="#"]');
    anchors.forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        var targetId = anchor.getAttribute('href');
        if (!targetId || targetId === '#') return;

        var targetEl = document.querySelector(targetId);
        if (!targetEl) return;

        e.preventDefault();
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* ───────────────────── FAQ ACCORDION ───────────────────────── */
  function initFaqAccordion() {
    var questions = document.querySelectorAll('.faq-question');
    if (!questions.length) return;

    questions.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var isCurrentlyOpen = btn.getAttribute('aria-expanded') === 'true';

        // Close all items first (only one open at a time)
        questions.forEach(function (otherBtn) {
          otherBtn.setAttribute('aria-expanded', 'false');
          var otherItem = otherBtn.closest('.faq-item');
          if (otherItem) otherItem.classList.remove('open', 'is-open');

          var otherIcon = otherBtn.querySelector('.faq-icon');
          if (otherIcon) otherIcon.textContent = '+';

          var otherAnswerId = otherBtn.getAttribute('aria-controls');
          var otherAnswer = otherAnswerId ? document.getElementById(otherAnswerId) : null;
          if (otherAnswer) otherAnswer.setAttribute('hidden', '');
        });

        // Open clicked item if it was closed
        if (!isCurrentlyOpen) {
          btn.setAttribute('aria-expanded', 'true');
          var item = btn.closest('.faq-item');
          if (item) item.classList.add('open', 'is-open');

          var icon = btn.querySelector('.faq-icon');
          if (icon) icon.textContent = '−';

          var answerId = btn.getAttribute('aria-controls');
          var answer = answerId ? document.getElementById(answerId) : null;
          if (answer) answer.removeAttribute('hidden');
        }
      });
    });
  }

  /* ───────────────────── HERO ENTRANCE ───────────────────────── */
  function initHeroAnimation() {
    var lines = document.querySelectorAll('.hero-headline > span');
    if (!lines.length) return;

    lines.forEach(function (line, idx) {
      line.style.opacity = '0';
      line.style.transform = 'translateY(14px)';
      line.style.transition = 'opacity 0.45s ease, transform 0.45s ease';
      setTimeout(function () {
        line.style.opacity = '1';
        line.style.transform = 'translateY(0)';
      }, 80 + idx * 110);
    });
  }
})();
