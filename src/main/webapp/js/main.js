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


  function rafThrottle(fn) {
    var ticking = false;
    return function (e) {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        fn(e);
        ticking = false;
      });
    };
  }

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

  /* ───────────────────── HERO ENTRANCE & 3D SCROLL ───────────── */
  function initHeroAnimation() {
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof gsap === 'undefined') {
      return; // Content remains immediately visible
    }

    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }

    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    // 1. Navbar + logo
    tl.from('.navbar', { y: -24, opacity: 0, duration: 0.45 })
      // 2. Eyebrow
      .from('.hero-eyebrow', { y: 14, opacity: 0, duration: 0.35 }, '-=0.2')
      // 3-5. Headline lines with 3D perspective
      .from('.hero-headline > span', {
        y: 28,
        rotateX: -35,
        z: -40,
        opacity: 0,
        duration: 0.5,
        stagger: 0.14,
        transformPerspective: 1000
      }, '-=0.15')
      // 6. Description blur-to-clear
      .from('.hero-sub', {
        y: 16,
        opacity: 0,
        filter: 'blur(8px)',
        duration: 0.45,
        clearProps: 'filter'
      }, '-=0.2')
      // 7. CTA buttons
      .from('.hero-actions .btn', {
        y: 18,
        scale: 0.94,
        opacity: 0,
        duration: 0.4,
        stagger: 0.1
      }, '-=0.2')
      // 8. Speech bubbles 3D entrance
      .from('.hero-bubbles .bubble', {
        y: 24,
        rotateY: 18,
        rotateX: -12,
        z: -50,
        opacity: 0,
        duration: 0.55,
        stagger: 0.16,
        transformPerspective: 1000
      }, '-=0.35')
      // 9. 01, 02, 03 sequentially
      .from('.steps-bar .step-item', {
        y: 16,
        opacity: 0,
        duration: 0.35,
        stagger: 0.12
      }, '-=0.25');

    // Subtle continuous floating on speech bubbles
    gsap.to('.bubble-cream', {
      y: -8,
      duration: 3.2,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      delay: 2.0
    });
    gsap.to('.bubble-yellow', {
      y: 8,
      duration: 3.6,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      delay: 2.2
    });

    // ScrollTrigger section & card reveals
    if (typeof ScrollTrigger !== 'undefined') {
      gsap.utils.toArray('.how-it-works .section-header, .categories .section-header, .about .section-header, .faq .section-header').forEach(function (header) {
        gsap.from(header, {
          y: 24,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: header, start: 'top 85%', once: true }
        });
      });

      gsap.from('.hiw-card', {
        y: 28,
        opacity: 0,
        duration: 0.55,
        stagger: 0.12,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.hiw-cards', start: 'top 82%', once: true }
      });

      gsap.from('.category-card', {
        y: 24,
        scale: 0.96,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.categories-grid', start: 'top 82%', once: true }
      });

      gsap.from('.faq-item', {
        y: 18,
        opacity: 0,
        duration: 0.45,
        stagger: 0.08,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.faq-list', start: 'top 85%', once: true }
      });
    }

    // Desktop 3D mouse-responsive tilt
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      var hero = document.querySelector('.hero');
      var bubbles = document.querySelectorAll('.hero-bubbles .bubble');
      if (hero && bubbles.length) {
        hero.addEventListener('mousemove', function (e) {
          var rect = hero.getBoundingClientRect();
          var x = (e.clientX - rect.left) / rect.width - 0.5;
          var y = (e.clientY - rect.top) / rect.height - 0.5;
          bubbles.forEach(function (b, idx) {
            var factor = idx === 0 ? 12 : -10;
            b.style.transform = 'perspective(1000px) rotateY(' + (x * factor) + 'deg) rotateX(' + (-y * factor) + 'deg) translateZ(8px)';
          });
        });
        hero.addEventListener('mouseleave', function () {
          bubbles.forEach(function (b) {
            b.style.transform = 'perspective(1000px) rotateY(0deg) rotateX(0deg) translateZ(0px)';
          });
        });
      }

      document.querySelectorAll('.category-card, .hiw-card').forEach(function (card) {
        card.addEventListener('mousemove', function (e) {
          var rect = card.getBoundingClientRect();
          var x = (e.clientX - rect.left) / rect.width - 0.5;
          var y = (e.clientY - rect.top) / rect.height - 0.5;
          card.style.transform = 'perspective(800px) rotateY(' + (x * 8) + 'deg) rotateX(' + (-y * 8) + 'deg) translateY(-4px)';
        });
        card.addEventListener('mouseleave', function () {
          card.style.transform = '';
        });
      });
    }
  }

  /* ───────────── INTERACTIVE 3D GRID, MAGNETIC & VIEWPORT ────── */
  document.addEventListener("DOMContentLoaded", function () {
    var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var isFinePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;

    // Pause/Resume decorative animations toggle
    var toggleBtn = document.getElementById("motion-toggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        var paused = document.body.classList.toggle("animations-paused");
        toggleBtn.setAttribute("aria-pressed", String(paused));
        var label = toggleBtn.querySelector("span");
        if (label) label.textContent = paused ? "Resume Motion" : "Pause Motion";
      });
    }

    // Pause continuous animations when offscreen
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
        });
      }, { threshold: 0.05 });
      document.querySelectorAll(".hero, .orbital-stage").forEach(function (el) {
        io.observe(el);
      });
    }

    if (prefersReduced || !isFinePointer) return;

    // Hero perspective grid & cursor spotlight
    var hero = document.querySelector(".hero");
    var grid = document.querySelector(".hero-perspective-grid");
    var spot = document.querySelector(".hero-cursor-spotlight");
    if (hero && grid && spot) {
      hero.addEventListener("mousemove", function (e) {
        var rect = hero.getBoundingClientRect();
        var xPct = ((e.clientX - rect.left) / rect.width) * 100;
        var yPct = ((e.clientY - rect.top) / rect.height) * 100;
        var dx = (xPct - 50) * 0.35;
        var dy = (yPct - 50) * 0.35;
        grid.style.setProperty("--grid-x", (-dx) + "px");
        grid.style.setProperty("--grid-y", (-dy) + "px");
        spot.style.setProperty("--spot-x", xPct + "%");
        spot.style.setProperty("--spot-y", yPct + "%");
      });
    }

    // Magnetic buttons
    document.querySelectorAll(".hero-actions .btn").forEach(function (btn) {
      btn.addEventListener("mousemove", function (e) {
        var rect = btn.getBoundingClientRect();
        var x = (e.clientX - rect.left - rect.width / 2) * 0.22;
        var y = (e.clientY - rect.top - rect.height / 2) * 0.22;
        btn.style.transform = "translate(" + x + "px, " + y + "px) scale(1.03)";
      });
      btn.addEventListener("mouseleave", function () {
        btn.style.transform = "";
      });
    });

    // Category card cursor spotlight
    document.querySelectorAll(".category-card").forEach(function (card) {
      card.addEventListener("mousemove", function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - rect.left) + "px");
        card.style.setProperty("--my", (e.clientY - rect.top) + "px");
      });
    });
  });

})();
