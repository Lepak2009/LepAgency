const LEAD_ENDPOINT = "https://lepagency-lead-worker.maryanlepak122.workers.dev/lead";

async function sendLead(payload) {
  try {
    const response = await fetch(LEAD_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload)
    });
    return { ok: response.ok };
  } catch {
    return { ok: false };
  }
}

document.documentElement.classList.add("js-ready");

const header = document.getElementById("header");
const nav = document.getElementById("nav");
const toggle = document.getElementById("menu-toggle");
const links = [...document.querySelectorAll(".nav__link")];
const sections = [...document.querySelectorAll("main section[id]")];

function lightProcessSteps(steps) {
  if (steps.dataset.animated === "true") return;
  steps.dataset.animated = "true";
  steps.classList.add("is-visible");
  steps.querySelectorAll(".process-step__node").forEach((node, index) => {
    window.setTimeout(() => node.classList.add("is-lit"), index * 120);
  });
}

toggle?.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
});

const closeMenu = () => {
  nav?.classList.remove("is-open");
  toggle?.setAttribute("aria-expanded", "false");
  toggle?.setAttribute("aria-label", "Відкрити меню");
};

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href^=\"#\"]");
  if (link) closeMenu();
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        if (entry.target.matches(".process-steps")) lightProcessSteps(entry.target);
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.08, rootMargin: "0px 0px -8% 0px" }
);

document.querySelectorAll(".reveal").forEach((el, index) => {
  el.style.transitionDelay = `${Math.min(index % 6, 5) * 70}ms`;
  observer.observe(el);
  const rect = el.getBoundingClientRect();
  if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
    el.classList.add("is-visible");
    if (el.matches(".process-steps")) lightProcessSteps(el);
    observer.unobserve(el);
  }
});

const setActiveLink = () => {
  const y = window.scrollY + (header?.offsetHeight || 0) + 16;
  const currentSection = [...sections].filter((section) => section.offsetTop <= y).pop();
  const currentIndex = currentSection ? sections.indexOf(currentSection) : 0;
  const activeSection = sections
    .slice(0, currentIndex + 1)
    .reverse()
    .find((section) => links.some((link) => link.getAttribute("href") === `#${section.id}`));
  links.forEach((link) => {
    link.classList.toggle("is-active", link.getAttribute("href") === `#${activeSection?.id}`);
  });
};

window.addEventListener("scroll", setActiveLink, { passive: true });
setActiveLink();

const filters = document.querySelectorAll(".filter");
const cards = document.querySelectorAll(".portfolio-grid .portfolio-card");
const loadMoreBtn = document.getElementById("load-more-btn");
const portfolioGrid = document.getElementById("portfolio-grid");
const portfolioCounter = document.getElementById("portfolio-counter");
const portfolioSection = document.getElementById("portfolio");
const mobilePortfolioMedia = window.matchMedia("(max-width: 768px)");
const reducedMotionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");

const countObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      observer.unobserve(entry.target);
      const count = entry.target;
      const target = Number(count.dataset.count);
      if (reducedMotionMedia.matches) {
        count.textContent = String(target);
        return;
      }

      const duration = 1400;
      let startTime = null;
      const animateCount = (timestamp) => {
        if (startTime === null) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const easedProgress = 1 - (1 - progress) ** 3;
        count.textContent = String(Math.round(target * easedProgress));

        if (progress < 1) requestAnimationFrame(animateCount);
      };

      requestAnimationFrame(animateCount);
    });
  },
  { threshold: 0.4 }
);

document.querySelectorAll(".count").forEach((count) => {
  if (count.dataset.countFrom === "portfolio") {
    const portfolioCount = document.querySelectorAll(".portfolio-grid .portfolio-card").length;
    count.dataset.count = String(portfolioCount);
  }

  if (reducedMotionMedia.matches) {
    count.textContent = count.dataset.count;
    return;
  }

  count.textContent = "0";
  countObserver.observe(count);
});

let activeFilter = "all";
let isExpanded = false;

let counterFrame = 0;

function updatePortfolioCounter() {
  if (!mobilePortfolioMedia.matches || !portfolioGrid || !portfolioCounter) return;

  const visibleCards = [...cards].filter((card) => !card.classList.contains("is-hidden"));
  if (!visibleCards.length) {
    portfolioCounter.textContent = "";
    return;
  }

  const gridCenter = portfolioGrid.getBoundingClientRect().left + portfolioGrid.clientWidth / 2;
  let closestIndex = 0;
  let closestDistance = Infinity;

  visibleCards.forEach((card, index) => {
    const rect = card.getBoundingClientRect();
    const distance = Math.abs(rect.left + rect.width / 2 - gridCenter);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });

  portfolioCounter.textContent = `${closestIndex + 1} / ${visibleCards.length}`;
}

function queuePortfolioCounterUpdate() {
  if (counterFrame) cancelAnimationFrame(counterFrame);
  counterFrame = requestAnimationFrame(() => {
    counterFrame = 0;
    updatePortfolioCounter();
  });
}

function scrollPortfolioToStartIfAboveView() {
  if (!portfolioSection) return;
  const sectionTop = portfolioSection.getBoundingClientRect().top;
  const headerBottom = header?.offsetHeight || 0;
  if (sectionTop < headerBottom) {
    portfolioSection.scrollIntoView({
      behavior: reducedMotionMedia.matches ? "auto" : "smooth",
      block: "start"
    });
  }
}

function applyPortfolioView() {
  cards.forEach((card) => {
    const matches = activeFilter === "all" || card.dataset.category === activeFilter;
    const isExtra = card.dataset.extra === "true";
    const show = matches && (
      mobilePortfolioMedia.matches ||
      isExpanded ||
      activeFilter !== "all" ||
      !isExtra
    );
    card.classList.toggle("is-hidden", !show);
  });

  if (loadMoreBtn) {
    const showLoadMore = activeFilter === "all" && !mobilePortfolioMedia.matches;
    loadMoreBtn.parentElement.classList.toggle("is-hidden", !showLoadMore);
  }

  if (mobilePortfolioMedia.matches) {
    portfolioGrid?.scrollTo({ left: 0 });
  }
  queuePortfolioCounterUpdate();
}

filters.forEach((button) => {
  button.addEventListener("click", () => {
    filters.forEach((item) => item.classList.remove("is-active"));
    button.classList.add("is-active");
    filters.forEach((item) => item.setAttribute("aria-selected", String(item === button)));
    activeFilter = button.dataset.filter;
    applyPortfolioView();
    requestAnimationFrame(scrollPortfolioToStartIfAboveView);
  });
});

loadMoreBtn?.addEventListener("click", () => {
  isExpanded = !isExpanded;
  loadMoreBtn.textContent = isExpanded ? "Сховати" : "Показати ще";
  applyPortfolioView();
  if (!isExpanded) {
    requestAnimationFrame(scrollPortfolioToStartIfAboveView);
  }
});

portfolioGrid?.addEventListener("scroll", queuePortfolioCounterUpdate, { passive: true });
mobilePortfolioMedia.addEventListener("change", applyPortfolioView);

applyPortfolioView();

const reviewTabs = document.querySelectorAll(".reviews__tab");
const reviewCards = document.querySelectorAll(".reviews__grid .review-card");
const reviewsGrid = document.getElementById("reviews-grid");
const reviewsSection = document.getElementById("reviews");
const reviewsCounter = document.getElementById("reviews-counter");
const reviewsMoreButton = document.getElementById("reviews-more-btn");
const mobileReviewsMedia = window.matchMedia("(max-width: 768px)");
const svgNamespace = "http://www.w3.org/2000/svg";
let reviewsExpanded = false;
let activeReviewFilter = "all";
let reviewsCounterFrame = 0;

function createReviewStarIcon(className) {
  const icon = document.createElementNS(svgNamespace, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  if (className) icon.classList.add(className);

  const use = document.createElementNS(svgNamespace, "use");
  use.setAttribute("href", "#icon-star");
  icon.append(use);
  return icon;
}

reviewCards.forEach((card) => {
  const stars = card.querySelector(".review-card__stars");
  const author = card.dataset.author || "";
  const clientPrefix = "Клієнт ·";
  const significantAuthor = author.startsWith(clientPrefix)
    ? author.slice(clientPrefix.length).trim()
    : author.trim();
  const initial = [...significantAuthor][0] || "";
  const requestedRating = Number(card.dataset.rating || 5);
  const rating = Number.isFinite(requestedRating)
    ? Math.round(Math.min(5, Math.max(0, requestedRating)) * 2) / 2
    : 0;
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating - fullStars >= 0.5;

  card.querySelector(".review-card__avatar").textContent = initial.toLocaleUpperCase("uk-UA");
  card.querySelector(".review-card__name").textContent = author;
  stars.setAttribute("aria-label", `Оцінка ${rating} з 5`);
  for (let index = 0; index < 5; index += 1) {
    const star = document.createElement("span");
    star.className = "review-card__star";

    if (index < fullStars) {
      star.classList.add("is-filled");
      star.append(createReviewStarIcon());
    } else if (index === fullStars && hasHalfStar) {
      star.classList.add("is-half");
      star.append(createReviewStarIcon(), createReviewStarIcon("review-card__star-fill"));
    } else {
      star.classList.add("is-empty");
      star.append(createReviewStarIcon());
    }

    stars.append(star);
  }
});

reviewCards.forEach((card) => {
  card.addEventListener("animationend", (event) => {
    if (event.target === card && event.animationName === "review-card-enter") {
      card.classList.remove("is-entering");
    }
  });
});

function updateReviewsCounter() {
  if (!mobileReviewsMedia.matches || !reviewsGrid || !reviewsCounter) return;

  const visibleCards = [...reviewCards].filter((card) => !card.classList.contains("is-hidden"));
  if (!visibleCards.length) {
    reviewsCounter.textContent = "";
    return;
  }

  const gridCenter = reviewsGrid.getBoundingClientRect().left + reviewsGrid.clientWidth / 2;
  let closestIndex = 0;
  let closestDistance = Infinity;

  visibleCards.forEach((card, index) => {
    const rect = card.getBoundingClientRect();
    const distance = Math.abs(rect.left + rect.width / 2 - gridCenter);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });

  reviewsCounter.textContent = `${closestIndex + 1} / ${visibleCards.length}`;
}

function queueReviewsCounterUpdate() {
  if (reviewsCounterFrame) cancelAnimationFrame(reviewsCounterFrame);
  reviewsCounterFrame = requestAnimationFrame(() => {
    reviewsCounterFrame = 0;
    updateReviewsCounter();
  });
}

function scrollReviewsToStartIfAboveView() {
  if (!reviewsSection) return;
  const sectionTop = reviewsSection.getBoundingClientRect().top;
  const headerBottom = header?.offsetHeight || 0;
  if (sectionTop < headerBottom) {
    window.scrollTo({
      top: window.scrollY + sectionTop - headerBottom,
      behavior: reducedMotionMedia.matches ? "auto" : "smooth"
    });
  }
}

function applyReviewsView() {
  reviewCards.forEach((card) => {
    const matches = activeReviewFilter === "all" || card.dataset.category === activeReviewFilter;
    const isExtra = card.dataset.extra === "true";
    const show = matches && (
      mobileReviewsMedia.matches ||
      reviewsExpanded ||
      activeReviewFilter !== "all" ||
      !isExtra
    );
    const wasHidden = card.classList.contains("is-hidden");
    card.classList.toggle("is-hidden", !show);

    if (show && wasHidden) {
      card.classList.add("is-visible");
      if (!mobileReviewsMedia.matches && !reducedMotionMedia.matches) {
        card.classList.remove("is-entering");
        void card.offsetWidth;
        card.classList.add("is-entering");
      }
    }
  });

  if (reviewsMoreButton) {
    const hasExtraCards = [...reviewCards].some((card) => card.dataset.extra === "true");
    const showMoreButton = activeReviewFilter === "all" && !mobileReviewsMedia.matches && hasExtraCards;
    reviewsMoreButton.parentElement.classList.toggle("is-hidden", !showMoreButton);
    reviewsMoreButton.textContent = reviewsExpanded ? "Сховати" : "Показати ще";
  }

  if (mobileReviewsMedia.matches) {
    reviewsGrid?.scrollTo({ left: 0 });
  }
  queueReviewsCounterUpdate();
}

reviewTabs.forEach((button) => {
  button.addEventListener("click", () => {
    reviewTabs.forEach((item) => {
      const isActive = item === button;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-selected", String(isActive));
    });

    activeReviewFilter = button.dataset.filter;
    reviewsExpanded = false;
    applyReviewsView();
  });
});

reviewsMoreButton?.addEventListener("click", () => {
  reviewsExpanded = !reviewsExpanded;
  applyReviewsView();
  if (!reviewsExpanded) {
    requestAnimationFrame(scrollReviewsToStartIfAboveView);
  }
});

reviewsGrid?.addEventListener("scroll", queueReviewsCounterUpdate, { passive: true });
mobileReviewsMedia.addEventListener("change", applyReviewsView);
applyReviewsView();

const TELEGRAM_USER = "MaryanLep";
const LEAD_SUCCESS_MESSAGE = "Дякуємо! Заявку отримано, відповімо протягом кількох годин";

function showFormError(statusElement, message) {
  if (!statusElement) return;

  statusElement.replaceChildren(document.createTextNode("Не вдалося надіслати "));
  const telegramButton = document.createElement("button");
  telegramButton.className = "btn btn--ghost btn--sm";
  telegramButton.type = "button";
  telegramButton.textContent = "Надіслати через Telegram";
  telegramButton.addEventListener("click", () => {
    window.open(`https://t.me/${TELEGRAM_USER}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  });
  statusElement.append(telegramButton);
}

const form = document.getElementById("contact-form");
const status = document.getElementById("form-status");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!form.reportValidity()) {
    if (status) status.textContent = "Перевірте поля форми.";
    return;
  }

  const data = new FormData(form);
  const text = [
    `Ім’я: ${data.get("name")}`,
    `Email: ${data.get("email")}`,
    `Повідомлення: ${data.get("message")}`
  ].join("\n");

  const submitButton = form.querySelector('[type="submit"]');
  const originalButtonText = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = "Надсилаємо…";
  if (status) status.textContent = "";

  try {
    const result = await sendLead({
      name: data.get("name"),
      email: data.get("email"),
      message: data.get("message"),
      source: "contact-form",
      page: location.href,
      website: data.get("website")
    });

    if (result.ok) {
      form.reset();
      if (status) status.textContent = LEAD_SUCCESS_MESSAGE;
    } else {
      showFormError(status, text);
    }
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = originalButtonText;
  }
});

// Modal functionality
const websiteData = {
  landing: {
    title: "Лендінг",
    description: "Односторінковий сайт для продажу послуги, товару чи акції. Одна ціль, одна дія клієнта.",
    price: "від $100",
    term: "від 1 до 5 днів",
    features: [
      "Продумана структура сторінки",
      "Дизайн і верстка, адаптивна версія для телефона",
      "Форма заявки",
      "Наповнення вашими текстами й фото",
      "Аналіз аудиторії та конкурентів"
    ]
  },
  corporate: {
    title: "Корпоративний сайт",
    description: "Сайт компанії з послугами, контактами та блогом. Показує, що вам можна довіряти.",
    price: "від $150",
    term: "від 1 до 2 тижнів",
    features: [
      "До 8 сторінок",
      "Проста адмін-панель: самі змінюєте тексти",
      "Базове SEO",
      "Форми зв’язку"
    ]
  },
  store: {
    title: "Інтернет-магазин",
    description: "Каталог, кошик, оплата й замовлення, щоб продавати онлайн без ручної роботи.",
    price: "від $400",
    term: "від 2 до 3 тижнів",
    features: [
      "Каталог із фільтрами",
      "Оплата та доставка",
      "Особистий кабінет",
      "Адмін-панель для керування товарами"
    ]
  },
  bot: {
    title: "Telegram-бот",
    description: "Бот для автоматизації продажів, запису клієнтів і підтримки: приймає замовлення, оплату й заявки без участі менеджера.",
    price: "від $100",
    term: "від 3 до 10 днів",
    features: [
      "Аналіз процесів і сценарій діалогу під ваш бізнес",
      "Меню, кнопки, FAQ-відповіді, запис на послуги",
      "Приймання оплат і створення замовлень",
      "Розсилки, нагадування, промокоди",
      "Адмін-панель і статистика",
      "Інтеграції: CRM, Google Sheets, сайт, платіжні системи",
      "Технології: Python, aiogram 3, PostgreSQL, Redis, Docker",
      "Розгортання на сервері, 14 днів безкоштовних правок після запуску"
    ]
  }
};

const detailsModal = document.getElementById("details-modal");
const formModal = document.getElementById("form-modal");
const priceCards = document.querySelectorAll(".price-card");
const modalTitle = document.getElementById("modal-title");
const modalDescription = document.getElementById("modal-description");
const modalTerm = document.getElementById("modal-term");
const modalPrice = document.getElementById("modal-price");
const modalFeatures = document.getElementById("modal-features");
const modalDiscussBtn = document.getElementById("modal-discuss-btn");
const modalForm = document.getElementById("modal-form");
const formWebsiteType = document.getElementById("form-website-type");
const formBudget = document.getElementById("form-budget");
const otherBudgetLabel = document.getElementById("other-budget-label");
const formOtherBudget = document.getElementById("form-other-budget");

let currentWebsiteType = "";

const canSpotlight =
  window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (canSpotlight) {
  priceCards.forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const bounds = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - bounds.left}px`);
      card.style.setProperty("--my", `${event.clientY - bounds.top}px`);
    });
  });
}

// Open details modal on card click
priceCards.forEach((card) => {
  card.addEventListener("click", () => {
    const type = card.dataset.type;
    if (!type || !websiteData[type]) return;

    currentWebsiteType = type;
    const data = websiteData[type];

    modalTitle.textContent = data.title;
    modalDescription.textContent = data.description;
    modalTerm.textContent = data.term;
    modalPrice.textContent = data.price;
    modalFeatures.innerHTML = data.features.map((feature) => `<li>${feature}</li>`).join("");

    openModal(detailsModal);
  });
});

// Open form modal on "Обговорити проєкт" button click
modalDiscussBtn?.addEventListener("click", () => {
  formWebsiteType.value = websiteData[currentWebsiteType].title;
  closeModal(detailsModal);
  openModal(formModal);
});

// Handle budget dropdown change
formBudget?.addEventListener("change", () => {
  if (formBudget.value === "other") {
    otherBudgetLabel.classList.remove("hidden");
    formOtherBudget.required = true;
  } else {
    otherBudgetLabel.classList.add("hidden");
    formOtherBudget.required = false;
    formOtherBudget.value = "";
  }
});

const modalFormStatus = document.getElementById("modal-form-status");
const leadToast = document.getElementById("lead-toast");
let leadToastTimeout;

function showLeadToast(message) {
  leadToast.textContent = message;
  leadToast.classList.add("is-visible");
  window.clearTimeout(leadToastTimeout);
  leadToastTimeout = window.setTimeout(() => leadToast.classList.remove("is-visible"), 5000);
}

// Handle form submission
modalForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!modalForm.reportValidity()) return;

  const formData = new FormData(modalForm);
  const name = formData.get("name");
  const telegram = formData.get("telegram");
  const websiteType = formData.get("website-type");
  let budget = formData.get("budget");

  if (budget === "other") {
    budget = formData.get("other-budget") || "Вкажу інше";
  }
  const description = formData.get("description");

  const message = [
    `Ім’я: ${name}`,
    `Контакт: ${telegram}`,
    `Тип проєкту: ${websiteType}`,
    `Бюджет: ${budget}`,
    `Опис: ${description}`
  ].join("\n");
  const submitButton = modalForm.querySelector('[type="submit"]');
  const originalButtonText = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = "Надсилаємо…";
  if (modalFormStatus) modalFormStatus.textContent = "";

  try {
    const result = await sendLead({
      name,
      contact: telegram,
      siteType: websiteType,
      budget,
      message: description,
      source: "modal-form",
      page: location.href,
      website: formData.get("website")
    });

    if (result.ok) {
      closeModal(formModal);
      modalForm.reset();
      formBudget.value = "";
      formOtherBudget.required = false;
      otherBudgetLabel.classList.add("hidden");
      showLeadToast(LEAD_SUCCESS_MESSAGE);
    } else {
      showFormError(modalFormStatus, message);
    }
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = originalButtonText;
  }
});

// Modal open/close functions
function openModal(modal) {
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal(modal) {
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

// Close modal on overlay click or close button
document.querySelectorAll("[data-close-modal]").forEach((element) => {
  element.addEventListener("click", (event) => {
    const modal = event.target.closest(".modal");
    if (modal) closeModal(modal);
  });
});

// Close modal on Escape key
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    document.querySelectorAll(".modal[aria-hidden=\"false\"]").forEach((modal) => {
      closeModal(modal);
    });
  }
});

const allowFancy =
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

if (allowFancy) {
// Parallax scrolling effect
const bgGlows = document.querySelectorAll(".bg-glow");
const bgGrid = document.querySelector(".bg-grid");

window.addEventListener("scroll", () => {
  const scrollY = window.scrollY;

  bgGlows.forEach((glow, index) => {
    const speed = 0.3 + (index * 0.1);
    glow.style.transform = `translateY(${scrollY * speed}px)`;
  });

  if (bgGrid) {
    bgGrid.style.transform = `translateY(${scrollY * 0.15}px)`;
  }
}, { passive: true });

// Cursor trail effect
const cursorTrail = document.createElement("div");
cursorTrail.className = "cursor-trail";
document.body.appendChild(cursorTrail);

const cursorDot = document.createElement("div");
cursorDot.className = "cursor-trail-dot";
document.body.appendChild(cursorDot);

let mouseX = 0, mouseY = 0;
let trailX = 0, trailY = 0;
let dotX = 0, dotY = 0;

document.addEventListener("mousemove", (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
  cursorTrail.classList.add("active");
});

document.addEventListener("mouseleave", () => {
  cursorTrail.classList.remove("active");
});

function animateCursor() {
  trailX += (mouseX - trailX) * 0.1;
  trailY += (mouseY - trailY) * 0.1;
  dotX += (mouseX - dotX) * 0.2;
  dotY += (mouseY - dotY) * 0.2;

  cursorTrail.style.left = `${trailX - 10}px`;
  cursorTrail.style.top = `${trailY - 10}px`;
  cursorDot.style.left = `${dotX - 4}px`;
  cursorDot.style.top = `${dotY - 4}px`;

  requestAnimationFrame(animateCursor);
}

animateCursor();

}

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();
