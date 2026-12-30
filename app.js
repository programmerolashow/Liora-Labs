/* Switch cafés here. Everything on screen follows these values. */
const CAFE = {
  name: "Demo Café",
  outlet: "Bandra West",
  logo: "assets/logo.png",
  primaryColor: "#6B4F3A",
  rewardText: "Free coffee",
  stampsNeeded: 8,
  staffPin: "1234"
};

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const total = CAFE.stampsNeeded;
  const CODE_PREFIX = "LC-";
  // Each café gets its own saved card, so switching CAFE never shows the last café's stamps.
  const STORE_KEY = "liora-card:" + CAFE.name;

  /* ---------- Reward wording ---------- */

  const reward = CAFE.rewardText.trim();
  const rewardLower = reward.charAt(0).toLowerCase() + reward.slice(1);
  const freeItem = (reward.match(/^free\s+(.+)$/i) || [])[1];
  const rewardPhrase = (freeItem ? "a " : "your ") + rewardLower;

  function ordinal(n) {
    const teen = n % 100 >= 11 && n % 100 <= 13;
    return n + ((!teen && { 1: "st", 2: "nd", 3: "rd" }[n % 10]) || "th");
  }

  const rewardLine = freeItem
    ? `Every ${ordinal(total)} ${freeItem} is on us.`
    : `Collect ${total} stamps for ${rewardPhrase}.`;

  /* ---------- Café colours ---------- */

  const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, share) => a.map((v, i) => Math.round(v * share + b[i] * (1 - share)));
  const css = (rgb) => `rgb(${rgb.join(",")})`;
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  const darkenUntil = (rgb, other, ratio) => {
    while (contrast(rgb, other) < ratio) rgb = mix(rgb, [20, 18, 17], 0.92);
    return rgb;
  };

  /* Cream paper and near-black ink stay constant; everything else is the café's colour. */
  function applyBrand() {
    const white = [255, 255, 255];
    const black = [20, 18, 17];
    const brand = toRgb(CAFE.primaryColor);
    const paper = mix(brand, [250, 246, 238], 0.03);
    const deep = darkenUntil(mix(brand, black, 0.6), white, 9);

    const vars = {
      "--brand": css(brand),
      "--on-brand": css(contrast(brand, white) >= contrast(brand, black) ? white : black),
      "--brand-text": css(darkenUntil(brand, paper, 4.8)), // Pale colours are darkened to stay readable.
      "--deep": css(deep),
      "--paper": css(paper),
      "--tint": css(mix(brand, paper, 0.09)),
      "--line": css(mix(brand, paper, 0.26)),
      "--ink": css(mix(brand, black, 0.16)),
      "--muted": css(darkenUntil(mix(brand, black, 0.55), paper, 5.2))
    };
    for (const [key, value] of Object.entries(vars)) {
      document.documentElement.style.setProperty(key, value);
    }
    $("theme-color").content = css(paper);
  }

  function applyCafe() {
    applyBrand();
    document.title = `${CAFE.name} rewards`;
    $("meta-app-title").content = CAFE.name;
    $("touch-icon").href = CAFE.logo;
    $("favicon").href = CAFE.logo;
    document.querySelectorAll("[data-cafe]").forEach((el) => {
      el.textContent = CAFE[el.dataset.cafe] || "";
    });
    document.querySelectorAll("[data-logo]").forEach((img) => {
      img.src = CAFE.logo;
    });
    $("reward-line").textContent = rewardLine;
    $("reward-line").classList.toggle("long", rewardLine.length > 34);
    $("welcome-lead").textContent = "Collect a stamp each time you visit. Your card lives on your phone.";
  }

  /* ---------- Saved card (this phone only, no server) ---------- */

  let memoryCard = null; // Used when the browser blocks localStorage.

  function loadCard() {
    let card = memoryCard;
    try {
      card = JSON.parse(localStorage.getItem(STORE_KEY)) || memoryCard;
    } catch { /* keep the in-memory card */ }
    if (!card) return null;
    card.stamps = Math.min(card.stamps, total);
    card.redemptions = card.redemptions || [];
    return card;
  }

  function saveCard(card) {
    if (card) card.rewardReady = card.stamps >= total;
    memoryCard = card;
    try {
      if (card) localStorage.setItem(STORE_KEY, JSON.stringify(card));
      else localStorage.removeItem(STORE_KEY);
    } catch { /* in-memory card still works until refresh */ }
  }

  /* An iPhone home-screen app does not share storage with Safari. Keeping the
     card in the link means the icon still opens the right card. */
  const cardHash = (c) => `#card=${c.code}.${c.stamps}.${encodeURIComponent(c.name)}`;

  function cardFromHash() {
    const m = location.hash.match(/^#card=(LC-\d{4})\.(\d{1,2})\.(.+)$/);
    if (!m) return null;
    try {
      return {
        name: decodeURIComponent(m[3]).slice(0, 40),
        code: m[1],
        // A link alone never unlocks a reward, so an old one cannot be redeemed twice.
        stamps: Math.min(Number(m[2]), total - 1),
        thanks: false,
        tipDismissed: false,
        redemptions: []
      };
    } catch {
      return null;
    }
  }

  /* ---------- Stamp and redeem ---------- */

  function addStamp() {
    const card = loadCard();
    if (!card || card.stamps >= total) return;
    card.stamps += 1;
    card.thanks = false;
    saveCard(card);
    if (card.stamps === total) {
      setTimeout(() => whatsapp(`WhatsApp sent: ${rewardLower} ready.`), 900);
    }
  }

  function redeem() {
    const card = loadCard();
    if (!card || card.stamps < total) return;
    card.stamps = 0;
    card.thanks = true;
    card.redemptions.push(new Date().toISOString());
    saveCard(card);
  }

  /* ---------- Fake WhatsApp message ---------- */

  let toastTimer;
  function whatsapp(message) {
    $("toast-text").textContent = message;
    $("toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.remove("show"), 5000);
  }

  /* ---------- Screens ---------- */

  let current = null;
  let unlocked = false; // Staff PIN entered.

  function show(name) {
    if (current === name) return;
    $("toast").classList.remove("show");
    const firstPaint = current === null;
    current = name;
    document.querySelectorAll("[data-screen]").forEach((el) => {
      el.hidden = el.dataset.screen !== name;
    });
    document.body.dataset.view = name;
    if (name !== "staff") unlocked = false; // Leaving the staff screen locks it again.
    if (name !== "card") toggleDemo(false);
    window.scrollTo(0, 0);
    if (!firstPaint) {
      const heading = document.querySelector(`[data-screen="${name}"] h1`);
      heading.focus({ preventScroll: true });
    }
  }

  function render() {
    if (location.hash === "#staff") {
      show("staff");
      renderStaff();
      return;
    }
    let card = loadCard();
    if (!card) {
      card = cardFromHash();
      if (card) saveCard(card);
    }
    if (card) {
      show("card");
      renderCard(card);
    } else {
      show(location.hash === "#join" ? "join" : "welcome");
    }
  }

  /* ---------- Stamp card ---------- */

  let shownStamps = null; // What the customer last saw, so only new stamps animate.

  function buildStamps(container, inked = 0) {
    const columns = [4, 5, 3].find((n) => total % n === 0) || 4;
    container.style.setProperty("--columns", columns);
    for (let i = 0; i < total; i++) {
      const stamp = document.createElement("div");
      const last = i === total - 1;
      stamp.className = `stamp${last ? " reward" : ""}${i < inked ? " filled" : ""}`;
      // Slightly uneven, the way a hand-inked stamp lands.
      stamp.style.setProperty("--tilt", `${[-9, 5, -3, 11, -6, 8, -12, 4][i % 8]}deg`);
      stamp.style.setProperty("--i", i);
      stamp.innerHTML =
        (last ? '<svg class="icon" aria-hidden="true"><use href="#i-cup"/></svg>' : `<span>${i + 1}</span>`) +
        '<span class="ink" aria-hidden="true"><svg class="seal"><use href="#i-seal"/></svg>' +
        '<svg class="icon"><use href="#i-cup"/></svg></span>';
      container.append(stamp);
    }
  }

  function renderCard(card) {
    const ready = card.rewardReady = card.stamps >= total;
    const before = shownStamps === null ? card.stamps : shownStamps;
    const left = total - card.stamps;

    if (location.hash !== cardHash(card)) {
      history.replaceState(null, "", cardHash(card));
    }

    $("card-name").textContent = `Hi, ${card.name}.`;
    $("card-code").textContent = card.code;
    $("card-lead").textContent = card.thanks ? "Thanks for coming back."
      : ready ? "This one’s on us."
      : card.stamps === 1 && !card.redemptions.length ? "Welcome. Your first stamp is on the card."
      : left === 1 ? "One more visit to go."
      : "Good to see you again.";

    [...$("stamps").children].forEach((stamp, i) => {
      const filled = i < card.stamps;
      stamp.classList.toggle("filled", filled);
      stamp.classList.toggle("fresh", filled && i >= before);
    });
    $("stamps").setAttribute("aria-label", `${card.stamps} of ${total} stamps collected`);

    $("card").classList.toggle("ready", ready);
    if (!ready || before < total) $("card").classList.toggle("unlocking", ready);
    $("ready-message").hidden = !ready;
    $("ready-title").textContent = `${reward} ready.`;
    $("progress").hidden = ready;
    $("progress-count").textContent = `${card.stamps} of ${total} stamps`;
    $("progress-left").textContent = `${left} more for ${rewardPhrase}`;

    const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
    $("tip").hidden = card.tipDismissed || installed || ready;
    $("demo-stamp").disabled = ready;
    $("demo-redeem").disabled = !ready;
    shownStamps = card.stamps;
  }

  /* ---------- Join form ---------- */

  function phoneDigits() {
    const digits = $("phone").value.replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
    if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
    return digits;
  }

  function setError(id, message) {
    $(`${id}-error`).textContent = message;
    $(id).setAttribute("aria-invalid", message ? "true" : "false");
    return !message;
  }

  const nameValid = () => $("name").value.trim() !== "";
  const phoneValid = () => phoneDigits().length === 10;
  const checkName = () => setError("name", nameValid() ? "" : "Enter your name.");
  const checkPhone = () => setError("phone", phoneValid() ? "" : "Enter a 10-digit mobile number.");
  const checkConsent = () => setError("consent", $("consent").checked ? "" : "Tick the box to join.");

  function setupJoin() {
    const syncButton = () => {
      $("join-button").disabled = !(nameValid() && phoneValid() && $("consent").checked);
    };
    // Some browsers restore a ticked box on refresh. Consent must always start unticked.
    $("consent").checked = false;
    window.addEventListener("pageshow", syncButton);
    syncButton();

    $("join-form").addEventListener("input", syncButton);
    $("consent").addEventListener("change", () => {
      checkConsent();
      syncButton();
    });
    $("name").addEventListener("input", () => { if ($("name-error").textContent) checkName(); });
    $("phone").addEventListener("input", () => {
      if ($("phone-error").textContent || phoneDigits().length > 10) checkPhone();
    });
    // Errors appear when someone leaves a field, not while they are still typing.
    $("name").addEventListener("blur", () => { if ($("name").value) checkName(); });
    $("phone").addEventListener("blur", () => { if ($("phone").value) checkPhone(); });
    // The button is disabled until the form is valid, so Enter explains what is missing.
    $("join-form").addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || !$("join-button").disabled) return;
      if (event.target !== $("name") && event.target !== $("phone")) return;
      event.preventDefault();
      if (event.target === $("name") && checkName() && !$("phone").value) return $("phone").focus();
      const missing = [["name", checkName()], ["phone", checkPhone()], ["consent", checkConsent()]].find(([, ok]) => !ok);
      if (missing) $(missing[0]).focus();
    });

    $("join-form").addEventListener("submit", (event) => {
      event.preventDefault();
      if (![checkName(), checkPhone(), checkConsent()].every(Boolean)) return;
      saveCard({
        name: $("name").value.trim(),
        phone: "+91" + phoneDigits(), // Made-up numbers only. Stays in this browser.
        code: CODE_PREFIX + (1000 + Math.floor(Math.random() * 9000)),
        stamps: 1,
        thanks: false,
        tipDismissed: false,
        redemptions: []
      });
      shownStamps = 0;
      document.activeElement.blur();
      $("join-form").reset();
      syncButton();
      render();
      setTimeout(() => whatsapp("WhatsApp welcome message sent successfully."), 1100);
    });
  }

  /* ---------- Add to home screen tip ---------- */

  function setupTip() {
    const choose = (platform) => {
      for (const p of ["iphone", "android"]) {
        $(`tab-${p}`).setAttribute("aria-pressed", String(p === platform));
        $(`steps-${p}`).hidden = p !== platform;
      }
    };
    choose(/android/i.test(navigator.userAgent) ? "android" : "iphone");
    $("tab-iphone").addEventListener("click", () => choose("iphone"));
    $("tab-android").addEventListener("click", () => choose("android"));
    $("tip-close").addEventListener("click", () => {
      const card = loadCard();
      card.tipDismissed = true;
      saveCard(card);
      render();
    });
  }

  /* ---------- Demo mode ---------- */

  function toggleDemo(open) {
    $("demo-dock").hidden = !open;
    $("demo-toggle").setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("demo-open", open);
  }

  function setupDemo() {
    $("demo-toggle").addEventListener("click", () => {
      toggleDemo(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    $("demo-close").addEventListener("click", () => toggleDemo(false));
    $("demo-stamp").addEventListener("click", () => { addStamp(); render(); });
    $("demo-redeem").addEventListener("click", () => { redeem(); render(); });
    $("demo-reset").addEventListener("click", () => {
      saveCard(null);
      shownStamps = null;
      $("staff-code").value = "";
      history.replaceState(null, "", location.pathname + location.search);
      render();
    });
  }

  /* ---------- Staff screen ---------- */

  let busy = false;

  function staffCustomer() {
    const card = loadCard();
    return card && card.code === CODE_PREFIX + $("staff-code").value ? card : null;
  }

  function renderStaff() {
    $("pin-form").hidden = unlocked;
    $("staff-panel").hidden = !unlocked;
    if (!unlocked) return;

    const complete = $("staff-code").value.length === 4;
    const card = staffCustomer();
    const ready = Boolean(card) && card.stamps >= total;
    $("staff-add").disabled = busy || !card || ready;
    $("staff-redeem").disabled = busy || !ready;

    let status = "Type the 4 digits on the customer’s card.";
    if (card) status = `${card.name}: ${ready ? `${rewardLower} ready` : `${card.stamps} of ${total} stamps`}`;
    else if (complete) status = "No card with that code on this phone. Check the digits.";
    $("staff-status").textContent = status;
  }

  function staffAction(action, message) {
    if (busy || !staffCustomer()) return;
    action();
    // The short pause also prevents a double tap from adding two stamps.
    busy = true;
    $("staff-done-text").textContent = message;
    $("staff-done").classList.add("show");
    renderStaff();
    setTimeout(() => {
      busy = false;
      $("staff-done").classList.remove("show");
      renderStaff();
    }, 1200);
  }

  function setupStaff() {
    const digitsOnly = (input) => { input.value = input.value.replace(/\D/g, "").slice(0, 4); };

    $("pin").addEventListener("input", () => {
      digitsOnly($("pin"));
      setError("pin", "");
      if ($("pin").value.length < 4) return;
      if ($("pin").value === CAFE.staffPin) {
        unlocked = true;
        $("pin").value = "";
        renderStaff();
        $("staff-code").focus();
      } else {
        $("pin").value = "";
        setError("pin", "Wrong PIN. Try again.");
      }
    });
    $("pin-form").addEventListener("submit", (event) => event.preventDefault());

    $("staff-code").addEventListener("input", () => {
      digitsOnly($("staff-code"));
      renderStaff();
      // Drop the keyboard so both buttons are in view.
      if (staffCustomer()) $("staff-code").blur();
    });
    $("staff-add").addEventListener("click", () => staffAction(addStamp, "Stamp added"));
    $("staff-redeem").addEventListener("click", () => staffAction(redeem, "Redeemed"));
  }

  /* ---------- Start ---------- */

  applyCafe();
  buildStamps($("stamps"));
  buildStamps($("preview-stamps"), 1);
  setupJoin();
  setupTip();
  setupDemo();
  setupStaff();
  window.addEventListener("hashchange", render);
  window.addEventListener("storage", render); // Staff and card open in two tabs stay in step.
  render();
})();
