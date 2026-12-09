(function () {
  "use strict";

  const header = document.querySelector(".site-header");
  const nav = document.getElementById("primary-nav");
  const navToggle = document.getElementById("nav-toggle");
  const hero = document.querySelector(".hero");
  const parallaxItems = Array.prototype.slice.call(
    document.querySelectorAll("[data-parallax]")
  );
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let progressBar = null;

  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.setAttribute("aria-hidden", "true");
  progressBar = document.createElement("span");
  progressBar.className = "scroll-progress__bar";
  progress.appendChild(progressBar);
  document.body.appendChild(progress);

  const applyScrollFx = function () {    const scrollY = window.scrollY || window.pageYOffset || 0;

    if (header) header.classList.toggle("is-scrolled", scrollY > 8);

    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      progressBar.style.transform = "scaleX(" + ratio + ")";
    }

    if (reduceMotion.matches) {
      if (hero) hero.style.removeProperty("--hero-shift");
      parallaxItems.forEach(function (item) {
        item.style.removeProperty("transform");
      });
      return;
    }

    if (hero) {
      const shift = Math.min(scrollY * 0.12, 30);
      hero.style.setProperty("--hero-shift", shift.toFixed(2) + "px");
    }

    const viewportCenter = window.innerHeight / 2;
    parallaxItems.forEach(function (item) {
      const rect = item.getBoundingClientRect();
      const speed = parseFloat(item.getAttribute("data-parallax-speed")) || 0.08;
      const delta = rect.top + rect.height / 2 - viewportCenter;
      const shift = Math.max(-14, Math.min(14, -delta * speed));
      item.style.transform =
        "translate3d(0, " + shift.toFixed(2) + "px, 0) scale(1.12)";
    });
  };

  let scrollFxQueued = false;
  const requestScrollFx = function () {
    if (scrollFxQueued) return;
    scrollFxQueued = true;
    window.requestAnimationFrame(function () {
      scrollFxQueued = false;
      applyScrollFx();
    });
  };

  applyScrollFx();
  window.addEventListener("scroll", requestScrollFx, { passive: true });
  window.addEventListener("resize", requestScrollFx);

  const onMotionChange = function () {
    applyScrollFx();
  };
  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", onMotionChange);
  } else if (reduceMotion.addListener) {
    reduceMotion.addListener(onMotionChange);
  }

  /* Mobile navigation */
  function closeNav() {
    if (!nav || !navToggle) return;
    nav.classList.remove("is-open");
    navToggle.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  }

  if (nav && navToggle) {
    navToggle.addEventListener("click", function () {
      const isOpen = nav.classList.toggle("is-open");
      navToggle.classList.toggle("is-open", isOpen);
      navToggle.setAttribute("aria-expanded", String(isOpen));
      navToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1023) closeNav();
    });
  }

  /* Scroll reveal */
  const revealItems = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && revealItems.length) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add("is-revealed");
    });
  }

  /* Footer year */
  document.querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = new Date().getFullYear();
  });

  /* Product filtering (products page) */
  const filterTabs = Array.prototype.slice.call(
    document.querySelectorAll(".filter-tab")
  );
  const catalog = document.getElementById("product-catalog");
  const countNode = document.getElementById("product-count");

  if (filterTabs.length && catalog) {
    const cards = Array.prototype.slice.call(
      catalog.querySelectorAll(".product-card")
    );

    const setFilter = function (filter) {
      let visible = 0;

      filterTabs.forEach(function (tab) {
        const active = tab.dataset.filter === filter;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-pressed", String(active));
      });

      cards.forEach(function (card) {
        const match =
          filter === "all" || card.dataset.category === filter;
        card.classList.toggle("is-hidden", !match);
        if (match) visible += 1;
      });

      if (countNode) {
        countNode.textContent =
          "Showing " + visible + " of " + cards.length + " products";
      }

      const empty = document.getElementById("catalog-empty");
      if (empty) empty.hidden = visible !== 0;

      try {
        if (filter === "all") {
          if (window.location.hash) {
            history.replaceState(null, "", window.location.pathname + window.location.search);
          }
        } else if (window.location.hash !== "#" + filter) {
          history.replaceState(null, "", "#" + filter);
        }
      } catch (err) {}
    };

    filterTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        setFilter(tab.dataset.filter || "all");
      });
    });

    const hash = window.location.hash.replace("#", "");
    const initial =
      hash === "cereals" || hash === "produce" ? hash : "all";
    setFilter(initial);

    window.addEventListener("hashchange", function () {
      const next = window.location.hash.replace("#", "");
      setFilter(next === "cereals" || next === "produce" ? next : "all");
    });
  }

  /* Contact / order form -> WhatsApp */
  const orderForm = document.getElementById("order-form");
  if (orderForm) {
    orderForm.addEventListener("submit", function (event) {
      event.preventDefault();

      if (!orderForm.reportValidity()) return;

      const data = new FormData(orderForm);
      const name = String(data.get("name") || "").trim();
      const phone = String(data.get("phone") || "").trim();
      const customerType = String(data.get("customerType") || "").trim();
      const interest = String(data.get("interest") || "").trim();
      const deliveryLocation = String(data.get("deliveryLocation") || "").trim();
      const message = String(data.get("message") || "").trim();

      let text = "Hello Tropical Vegetable & Cereals Supply!";
      text += "\n\nI would like to make an order / enquiry.";
      text += "\nName: " + name;
      text += "\nPhone: " + phone;
      if (customerType) text += "\nOrdering as: " + customerType;
      if (interest) text += "\nInterested in: " + interest;
      if (deliveryLocation) text += "\nDelivery location: " + deliveryLocation;
      if (message) text += "\n\nDetails: " + message;

      const url =
        "https://wa.me/254743204611?text=" + encodeURIComponent(text);

      const status = document.getElementById("form-status");
      if (status) {
        status.hidden = false;
        status.textContent =
          "Opening WhatsApp with your enquiry. Your order is confirmed once we reply.";
      }

      window.open(url, "_blank", "noopener");
    });
  }

  /* Delivery location -> WhatsApp */
  const deliveryForm = document.getElementById("delivery-form");
  if (deliveryForm) {
    deliveryForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const input = document.getElementById("delivery-location");
      if (input && !input.reportValidity()) return;

      const location = input ? input.value.trim() : "";

      let text = "Hello Tropical Vegetable & Cereals Supply!";
      text += "\n\nI would like to place an order for delivery.";
      if (location) text += "\nDelivery location: " + location;
      text += "\n\nPlease confirm availability, pricing and delivery details.";

      const url = "https://wa.me/254743204611?text=" + encodeURIComponent(text);

      const note = deliveryForm.querySelector(".delivery-form__note");
      if (note) {
        note.textContent =
          "Opening WhatsApp with your delivery location. Send the message to complete your order.";
      }

      window.open(url, "_blank", "noopener");
    });
  }
})();
