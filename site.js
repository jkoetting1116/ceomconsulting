// CEOM Consulting — Navigation, Workday Explorer, Sample Sharing, Attribution & Inquiry Form
(() => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // 1. Accessible Mobile Nav (Escape close + focus return)
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    const closeNav = (returnFocus = false) => {
      toggle.setAttribute('aria-expanded', 'false');
      nav.classList.remove('is-open');
      if (returnFocus) toggle.focus();
    };
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open');
    });
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => closeNav(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) closeNav(true);
    });
  }

  // 2. Interactive Workday Explorer (Homepage #workday-explorer)
  // Calculation contract (Section 07):
  // H > 0, M > 0, 0 <= D < H, W integer 1..366
  // Delivery time = H - D
  // Required hourly output relative to today = M * H / (H - D)
  // Annual protected hours = D * W
  const expForm = document.getElementById('workday-explorer-form');
  if (expForm) {
    const hIn = document.getElementById('exp-hours');
    const dIn = document.getElementById('exp-dev');
    const mIn = document.getElementById('exp-mult');
    const wIn = document.getElementById('exp-days');
    const errEl = document.getElementById('exp-error');

    const outDel = document.getElementById('out-delivery');
    const outRate = document.getElementById('out-rate');
    const outAnnual = document.getElementById('out-annual-dev');
    const barDel = document.getElementById('bar-proposed-delivery');
    const barDev = document.getElementById('bar-proposed-dev');
    const barTodayLbl = document.getElementById('bar-today-label');
    const barPropLbl = document.getElementById('bar-proposed-label');
    const exCallout = document.getElementById('two-hour-callout');

    const btnTwoHr = document.getElementById('preset-two-hour');
    const btnOwn = document.getElementById('preset-own');
    const btnReset = document.getElementById('preset-reset');

    const fmtNum = (n, maxDec = 2) => {
      const rounded = Number(n.toFixed(maxDec));
      return rounded.toLocaleString('en-US', { maximumFractionDigits: maxDec });
    };

    const setActivePreset = (mode) => {
      if (btnTwoHr) btnTwoHr.classList.toggle('is-active', mode === 'two-hour');
      if (btnOwn) btnOwn.classList.toggle('is-active', mode === 'own');
    };

    const recalc = () => {
      const H = parseFloat(hIn.value);
      const D = parseFloat(dIn.value);
      const M = parseFloat(mIn.value);
      const WRaw = wIn.value.trim();
      const W = Number(WRaw);

      const bad =
        !Number.isFinite(H) || H <= 0 ||
        !Number.isFinite(D) || D < 0 || D >= H ||
        !Number.isFinite(M) || M <= 0 ||
        WRaw === '' || !Number.isInteger(W) || W < 1 || W > 366;

      if (bad) {
        errEl.hidden = false;
        errEl.textContent = 'Enter a workday above 0, protected time from 0 up to less than the workday, output multiple above 0, and working days as a whole number (1–366).';
        outDel.textContent = '—';
        outRate.textContent = '—';
        outAnnual.textContent = '—';
        if (exCallout) exCallout.hidden = true;
        return;
      }

      errEl.hidden = true;
      const delivery = H - D;
      const requiredRate = (M * H) / delivery;
      const annualDev = D * W;

      outDel.textContent = `${fmtNum(delivery, 2)} ${delivery === 1 ? 'hour' : 'hours'}`;
      outRate.textContent = `${fmtNum(requiredRate, 2)}×`;
      outAnnual.textContent = `${Math.round(annualDev).toLocaleString('en-US')} hrs`;

      const delPct = (delivery / H) * 100;
      const devPct = (D / H) * 100;
      if (barDel) barDel.style.width = `${delPct}%`;
      if (barDev) barDev.style.width = `${devPct}%`;
      if (barTodayLbl) barTodayLbl.textContent = `${fmtNum(H, 2)} hrs delivery · 0 hrs protected`;
      if (barPropLbl) barPropLbl.textContent = `${fmtNum(delivery, 2)} hrs delivery · ${fmtNum(D, 2)} hrs protected`;

      const isDefaultTwoHour = H === 8 && D === 2 && M === 2 && W === 250;
      if (exCallout) exCallout.hidden = !isDefaultTwoHour;
      setActivePreset(isDefaultTwoHour ? 'two-hour' : 'own');
    };

    const applyDefaults = () => {
      hIn.value = '8';
      dIn.value = '2';
      mIn.value = '2';
      wIn.value = '250';
      recalc();
    };

    if (btnTwoHr) btnTwoHr.addEventListener('click', applyDefaults);
    if (btnReset) btnReset.addEventListener('click', applyDefaults);
    if (btnOwn) {
      btnOwn.addEventListener('click', () => {
        setActivePreset('own');
        hIn.focus();
        hIn.select();
      });
    }

    [hIn, dIn, mIn, wIn].forEach((el) => el.addEventListener('input', recalc));
    recalc();
  }

  // 3. Share & Print controls for Sample Diagnostic (/diagnostic.html#sample)
  const shareBtn = document.getElementById('share-sample-btn');
  const shareStatus = document.getElementById('share-status');
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      const shareUrl = `${window.location.origin}/diagnostic.html#sample`;
      try {
        if (navigator.share) {
          await navigator.share({
            title: 'Sample Organizational Capacity Diagnostic — CEOM Consulting',
            url: shareUrl
          });
          if (shareStatus) shareStatus.textContent = 'Shared.';
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(shareUrl);
          if (shareStatus) shareStatus.textContent = 'Link copied to clipboard.';
        } else {
          if (shareStatus) shareStatus.textContent = shareUrl;
        }
      } catch (_) {
        if (shareStatus) shareStatus.textContent = shareUrl;
      }
    });
  }

  const printBtn = document.getElementById('print-sample-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      document.body.classList.add('printing-sample');
      window.print();
      setTimeout(() => document.body.classList.remove('printing-sample'), 400);
    });
  }

  // 4. Campaign Attribution Capture (UTMs + Click IDs — no PII in analytics)
  const ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'li_fat_id', 'msclkid'];
  const params = new URLSearchParams(window.location.search);
  const found = {};
  let hasCampaign = false;
  ATTR_KEYS.forEach((k) => {
    const v = params.get(k);
    if (v && v.trim()) { found[k] = v.trim(); hasCampaign = true; }
  });
  const extRef = (document.referrer && !document.referrer.startsWith(window.location.origin)) ? document.referrer : '';
  const snap = { ...found, landing_page: window.location.origin + window.location.pathname, referrer: extRef };
  try {
    if (!localStorage.getItem('ceomc_first_touch')) localStorage.setItem('ceomc_first_touch', JSON.stringify(snap));
    if (hasCampaign || !sessionStorage.getItem('ceomc_last_touch')) sessionStorage.setItem('ceomc_last_touch', JSON.stringify(snap));
    if (!window.location.pathname.startsWith('/contact')) {
      sessionStorage.setItem('ceomc_ref_page', window.location.pathname);
    }
  } catch (_) {}

  // 5. Inquiry Form (/contact.html)
  const form = document.getElementById('ceom-inquiry-form');
  if (!form) return;

  const promptLabel = document.getElementById('problem-prompt-label');
  const interestRadios = Array.from(form.querySelectorAll('input[name="interest"]'));

  const syncPrompt = () => {
    const checked = form.querySelector('input[name="interest"]:checked');
    if (!promptLabel || !checked) return;
    if (checked.value === 'Leadership cohort') {
      promptLabel.innerHTML = 'Who would participate, and what would you like them to practice? <span class="req" aria-hidden="true">*</span>';
    } else {
      promptLabel.innerHTML = 'What keeps happening, and what would you like to change? <span class="req" aria-hidden="true">*</span>';
    }
  };

  const interestParam = (params.get('interest') || '').toLowerCase();
  if (interestParam === 'cohort') {
    const r = form.querySelector('input[name="interest"][value="Leadership cohort"]');
    if (r) r.checked = true;
  } else if (interestParam === 'diagnostic') {
    const r = form.querySelector('input[name="interest"][value="Organizational capacity diagnostic"]');
    if (r) r.checked = true;
  } else if (interestParam === 'problem' || interestParam === 'workflow') {
    const r = form.querySelector('input[name="interest"][value="Exploring a business problem"]');
    if (r) r.checked = true;
  }
  interestRadios.forEach((r) => r.addEventListener('change', syncPrompt));
  syncPrompt();

  // Endpoint placeholder: wire to AWS Lambda -> Zoho Flow once backend destination is confirmed.
  const INQUIRY_ENDPOINT = '';

  const errorBox = document.getElementById('form-error');
  const confirmBox = document.getElementById('form-confirmation');
  const submitBtn = document.getElementById('inquiry-submit-btn');
  let submitting = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    errorBox.hidden = true;
    errorBox.textContent = '';

    // Honeypot check
    if (form.company_website && form.company_website.value.trim() !== '') return;

    const name = form.full_name.value.trim();
    const email = form.work_email.value.trim();
    const org = form.organization.value.trim();
    const role = form.role.value.trim();
    const problem = form.problem_description.value.trim();
    const interestEl = form.querySelector('input[name="interest"]:checked');
    const interest = interestEl ? interestEl.value : 'Exploring a business problem';

    if (!email || !form.work_email.checkValidity()) {
      errorBox.textContent = 'Please enter an email address where we can reach you.';
      errorBox.hidden = false;
      form.work_email.focus();
      return;
    }
    if (!name || !org || !problem) {
      errorBox.textContent = 'Please complete your name, organization, and a brief note so we know how to help.';
      errorBox.hidden = false;
      return;
    }

    let attr = {};
    let refPage = '';
    try {
      attr = { ...JSON.parse(localStorage.getItem('ceomc_first_touch') || '{}'), ...JSON.parse(sessionStorage.getItem('ceomc_last_touch') || '{}') };
      refPage = sessionStorage.getItem('ceomc_ref_page') || document.referrer || '/';
    } catch (_) {}

    const payload = {
      Name: name,
      Email: email,
      Organization: org,
      Role: role,
      Interest: interest,
      Problem_Description: problem,
      Referring_Page: refPage,
      ...attr,
      Submitted_At: new Date().toISOString()
    };

    if (!INQUIRY_ENDPOINT) {
      const subject = encodeURIComponent(`CEOM Consulting — ${interest} (${org})`);
      const body = encodeURIComponent(
        `Name: ${name}\nWork Email: ${email}\nOrganization: ${org}${role ? `\nRole: ${role}` : ''}\nInterest: ${interest}\nReferring Page: ${refPage}\n\nNote:\n${problem}`
      );
      errorBox.innerHTML = `We couldn’t send your note. Your entries are still here. Please try again or email <a href="mailto:me@jimkoetting.com?subject=${subject}&body=${body}" class="text-link">me@jimkoetting.com</a>.`;
      errorBox.hidden = false;
      return;
    }

    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    try {
      const res = await fetch(INQUIRY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Delivery failed');

      form.hidden = true;
      confirmBox.hidden = false;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (_) {
      errorBox.innerHTML = 'We couldn’t send your note. Your entries are still here. Please try again or email <a href="mailto:me@jimkoetting.com" class="text-link">me@jimkoetting.com</a>.';
      errorBox.hidden = false;
    } finally {
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send My Inquiry';
    }
  });
})();
