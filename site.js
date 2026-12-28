// CEOM Consulting — Navigation, Attribution Capture & Inquiry Form Handling
(() => {
  // Footer year
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Accessible mobile nav with Escape close + focus return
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

  // Campaign attribution capture (UTMs + ad click IDs) without sending PII to analytics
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
    // Track internal referring page for /contact.html
    if (!window.location.pathname.startsWith('/contact')) {
      sessionStorage.setItem('ceomc_ref_page', window.location.pathname);
    }
  } catch (_) {}

  // Inquiry form on /contact.html
  const form = document.getElementById('ceom-inquiry-form');
  if (!form) return;

  // Pre-select interest from query string (?interest=cohort or ?interest=diagnostic)
  const interestParam = (params.get('interest') || '').toLowerCase();
  if (interestParam === 'cohort') {
    const cohortRadio = form.querySelector('input[name="interest"][value="Leadership Cohort"]');
    if (cohortRadio) cohortRadio.checked = true;
  }

  // Endpoint placeholder: wire to AWS Lambda -> Zoho Flow once Zoho owner confirms destination.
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
    const interest = interestEl ? interestEl.value : 'Organizational Diagnostic';

    const errors = [];
    if (!name) errors.push('Please enter your name.');
    if (!email || !form.work_email.checkValidity()) errors.push('Please enter a valid work email address.');
    if (!org) errors.push('Please enter your organization.');
    if (!role) errors.push('Please enter your role.');
    if (!problem) errors.push('Please share a brief description of the recurring problem (an estimate or uncertain answer is welcome).');

    if (errors.length > 0) {
      errorBox.textContent = errors[0];
      errorBox.hidden = false;
      errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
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

    // Per brief Section 08: Never display a success message for a failed submission.
    // Keep entered answers visible and provide a retry + verified CEOM email alternative.
    if (!INQUIRY_ENDPOINT) {
      const subject = encodeURIComponent(`CEOM Consulting Inquiry (${interest}) — ${org}`);
      const body = encodeURIComponent(
        `Name: ${name}\nWork Email: ${email}\nOrganization: ${org}\nRole: ${role}\nInterest: ${interest}\nReferring Page: ${refPage}\n\nWhat keeps happening & estimated cost:\n${problem}`
      );
      errorBox.innerHTML = `Direct form delivery is not yet connected on this staging preview. Your answers above are preserved—please email <a href="mailto:me@jimkoetting.com?subject=${subject}&body=${body}" class="text-link">me@jimkoetting.com</a> directly (or click that link to open a pre-filled email).`;
      errorBox.hidden = false;
      errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
      if (!res.ok) throw new Error('Submission failed');

      form.hidden = true;
      confirmBox.hidden = false;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (_) {
      errorBox.innerHTML = 'We could not send your inquiry right now. Your answers above are still intact—please try again or email <a href="mailto:me@jimkoetting.com" class="text-link">me@jimkoetting.com</a> directly.';
      errorBox.hidden = false;
      errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      submitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Inquiry';
    }
  });
})();
