/* =============================================================
  //  feedback.js — Form logic for feedback.html
  //  CampusVoice · Frontend Demo (localStorage until backend ready)
   ============================================================= */

(function () {
  'use strict';

  // ── Element References ──────────────────────────────────────
  const form          = document.getElementById('feedbackForm');
  const titleInput    = document.getElementById('feedbackTitle');
  const categoryInput = document.getElementById('feedbackCategory');
  const descInput     = document.getElementById('feedbackDescription');
  const charCountEl   = document.getElementById('charCount');
  const charCounter   = document.getElementById('charCounter');
  const successMsg    = document.getElementById('successMsg');
  const hamburger     = document.getElementById('hamburger');
  const navMenu       = document.getElementById('nav-menu');

  if (!form) return; // guard: only run on feedback page

  // ── Hamburger Menu ──────────────────────────────────────────
  if (hamburger && navMenu) {
    hamburger.addEventListener('click', function () {
      const isOpen = navMenu.classList.toggle('is-open');
      hamburger.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // ── Character Counter ───────────────────────────────────────
  if (descInput && charCountEl) {
    descInput.addEventListener('input', function () {
      const len = descInput.value.length;
      charCountEl.textContent = len;
      if (len >= 450) {
        charCounter.classList.add('near-limit');
      } else {
        charCounter.classList.remove('near-limit');
      }
    });
  }

  // ── Validation Helpers ──────────────────────────────────────
  function setError(input, errorId, message) {
    input.classList.add('is-error');
    const el = document.getElementById(errorId);
    if (el) el.textContent = message;
  }

  function clearError(input, errorId) {
    input.classList.remove('is-error');
    const el = document.getElementById(errorId);
    if (el) el.textContent = '';
  }

  function validateForm() {
    let valid = true;

    // Title
    if (!titleInput.value.trim()) {
      setError(titleInput, 'titleError', 'Please give your feedback a title.');
      valid = false;
    } else {
      clearError(titleInput, 'titleError');
    }

    // Category
    if (!categoryInput.value) {
      setError(categoryInput, 'categoryError', 'Please select a category.');
      valid = false;
    } else {
      clearError(categoryInput, 'categoryError');
    }

    // Description
    if (!descInput.value.trim()) {
      setError(descInput, 'descriptionError', 'Please describe your concern.');
      valid = false;
    } else if (descInput.value.trim().length < 20) {
      setError(descInput, 'descriptionError', 'Description must be at least 20 characters.');
      valid = false;
    } else if (descInput.value.trim().length > 500) {
      setError(descInput, 'descriptionError', 'Description must not exceed 500 characters.');
      valid = false;
    } else {
      clearError(descInput, 'descriptionError');
    }

    return valid;
  }

  // ── Clear errors on input ───────────────────────────────────
  [titleInput, categoryInput, descInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', function () {
      el.classList.remove('is-error');
    });
  });

  // ── Form Submit ─────────────────────────────────────────────
  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    if (!validateForm()) {
      // Focus the first error field
      const firstError = form.querySelector('.is-error');
      if (firstError) firstError.focus();
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'SUBMITTING...';
    }

    try {
      const payload = {
        title: titleInput.value.trim(),
        category: categoryInput.value,
        description: descInput.value.trim(),
      };

      const result = await window.CampusVoiceAPI.submitFeedback(payload);

      if (result && result.success) {
        form.style.display = 'none';
        if (successMsg) {
          successMsg.classList.add('is-visible');
          successMsg.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else {
        const msg = (result && result.error) || 'Failed to submit feedback.';
        setError(descInput, 'descriptionError', msg);
      }
    } catch (err) {
      setError(descInput, 'descriptionError', 'An unexpected error occurred. Please try again.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });

  // ── Reset / Submit Another ──────────────────────────────────
  const submitAnotherBtn = document.getElementById('submitAnotherBtn');
  if (submitAnotherBtn) {
    submitAnotherBtn.addEventListener('click', function () {
      form.reset();
      if (charCountEl) charCountEl.textContent = '0';
      if (charCounter) charCounter.classList.remove('near-limit');
      [titleInput, categoryInput, descInput].forEach(function (el) {
        if (el) el.classList.remove('is-error');
      });
      ['titleError', 'categoryError', 'descriptionError'].forEach(function (id) {
        const errEl = document.getElementById(id);
        if (errEl) errEl.textContent = '';
      });
      if (successMsg) successMsg.classList.remove('is-visible');
      form.style.display = '';
      titleInput.focus();
    });
  }

})();

document.addEventListener("DOMContentLoaded", function () {
  var grid = document.getElementById("categoryCardsGrid");
  var select = document.getElementById("feedbackCategory");
  if (!grid || !select) return;
  grid.querySelectorAll(".category-select-card").forEach(function (card) {
    card.addEventListener("click", function () {
      grid.querySelectorAll(".category-select-card").forEach(function (c) { c.classList.remove("selected"); });
      card.classList.add("selected");
      select.value = card.getAttribute("data-value");
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });
});
