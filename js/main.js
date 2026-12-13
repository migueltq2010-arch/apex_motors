(() => {
  "use strict";

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 2. Menu Fullscreen acessível
  const menuButton = $("#hamburgerBtn");
  const menu = $("#fullscreenMenu");
  const menuCloseButton = $("#menuCloseBtn");
  const setMenu = (open) => {
    if (!menuButton || !menu) return;
    if (!open && menu.contains(document.activeElement)) {
      document.activeElement.blur(); // Resolve o aviso de aria-hidden no console
    }
    menuButton.classList.toggle("is-active", open);
    menu.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Fechar menu de navegação" : "Abrir menu de navegação");
    menu.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("menu-open", open);
  };

  menuButton?.addEventListener("click", () => {
    setMenu(menuButton.getAttribute("aria-expanded") !== "true");
  });
  menuCloseButton?.addEventListener("click", () => setMenu(false));

  // Faz todos os links âncora (#contato, #catalogo, etc.) fecharem o menu e descerem suavemente
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const targetId = link.getAttribute("href");
      if (!targetId || targetId === "#") return;

      const targetSection = $(targetId);
      if (targetSection) {
        event.preventDefault();
        setMenu(false); // Fecha o menu mobile se estiver aberto

        // Aguarda um instante para destravar o scroll do body e rola até a seção
        setTimeout(() => {
          targetSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 50);
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setMenu(false);
      closeModal();
    }
  });
  
  // 3. Filtros de categoria (Início & Estoque, incluindo Usados)
  const filterButtons = $$(".filter-chip");
  const carCards = $$(".car-card");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter || "all";
      filterButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });

      const visibleCards = [];
      carCards.forEach((card) => {
        const visible = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("is-hidden", !visible);
        if (!visible) {
          card.classList.remove("is-overlay-open");
        } else {
          visibleCards.push(card);
        }
      });

      if (!reducedMotion && window.gsap && visibleCards.length) {
        gsap.fromTo(
          visibleCards,
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.05, ease: "power2.out", clearProps: "transform" }
        );
      }

      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  });


  // 4. Modal Expandido de Detalhes ao clicar no Card do Carro (Estilo Mercado Livre)
  const detailModal = $("#carDetailsModal");
  const closeDetailBtn = $("#closeDetailModalBtn");
  const detailImg = $("#detailCarImg");
  const detailBadge = $("#detailCarBadge");
  const detailCategory = $("#detailCarCategory");
  const detailTitle = $("#detailCarTitle");
  const detailMeta = $("#detailCarMeta");
  const detailSpecs = $("#detailCarSpecs");
  const detailPrice = $("#detailCarPrice");
  const detailBuyBtn = $("#detailBuyBtn");
  const detailSimBtn = $("#detailSimBtn");

  let selectedCarFullName = "";
  let selectedCarPriceValue = 0;

  const closeDetailModal = () => {
    if (!detailModal) return;
    detailModal.classList.remove("is-open");
    document.body.classList.remove("modal-open");
  };

  const openCarDetails = (card) => {
    if (!detailModal) return;

    const imgEl = $(".car-media > img", card);
    const badgeEl = $(".car-badge-top", card);
    const catEl = $(".car-category", card);
    const titleEl = $(".car-title", card);
    const metaEl = $(".car-meta", card);
    const priceEl = $(".car-price strong", card);
    const specItems = $$(".overlay-specs li", card);
    const buyBtnInCard = $("[data-buy-car]", card);

    selectedCarFullName = buyBtnInCard?.dataset.buyCar
      || $(`[data-simulate-car]`, card)?.dataset.simulateCar
      || titleEl?.textContent.trim()
      || "Veículo";
    selectedCarPriceValue = Number((priceEl?.textContent || "").replace(/\D/g, "")) || 0;

    if (detailImg && imgEl) {
      detailImg.src = imgEl.src;
      detailImg.alt = imgEl.alt || selectedCarFullName;
    }
    if (detailBadge) detailBadge.textContent = badgeEl?.textContent.trim() || "";
    if (detailCategory) detailCategory.textContent = catEl?.textContent.trim() || "";
    if (detailTitle) detailTitle.textContent = titleEl?.textContent.trim() || "";
    if (detailMeta) detailMeta.textContent = metaEl?.textContent.trim() || "";
    if (detailPrice) detailPrice.textContent = priceEl?.textContent.trim() || "";

    if (detailSpecs) {
      detailSpecs.innerHTML = "";
      specItems.forEach((li) => {
        const newLi = document.createElement("li");
        newLi.textContent = li.textContent.trim();
        detailSpecs.appendChild(newLi);
      });
    }

    detailModal.classList.add("is-open");
    document.body.classList.add("modal-open");
    closeDetailBtn?.focus({ preventScroll: true });
  };

  $$(".car-card").forEach((card) => {
    card.style.cursor = "pointer";
    card.addEventListener("click", (event) => {
      if (event.target.closest("[data-buy-car], [data-simulate-car]")) return;
      openCarDetails(card);
    });
  });

  detailBuyBtn?.addEventListener("click", () => {
    closeDetailModal();
    openModal(selectedCarFullName);
  });

  detailSimBtn?.addEventListener("click", () => {
    closeDetailModal();
    selectSimulatorVehicle(selectedCarFullName, selectedCarPriceValue);
    const simSection = $("#simulador");
    if (simSection) {
      simSection.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.location.href = "financiamento.html";
    }
  });

  closeDetailBtn?.addEventListener("click", closeDetailModal);
  detailModal?.addEventListener("click", (event) => {
    if (event.target === detailModal) closeDetailModal();
  });

  // 5. Modal de Reserva Online
  const modal = $("#bookingModal");
  const modalName = $("#modalCarName");
  const bookingForm = $("#bookingForm");
  const bookingFeedback = $("#bookingFeedback");

  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove("is-open");
    document.body.classList.remove("modal-open");
  };
  const openModal = (name) => {
    if (!modal) return;
    if (modalName) modalName.textContent = name || "Veículo selecionado";
    if (bookingForm) {
      bookingForm.reset();
      clientNameInput?.setCustomValidity("");
      clientPhoneInput?.setCustomValidity("");
      bookingForm.style.display = "block";
    }
    if (bookingFeedback) bookingFeedback.style.display = "none";
    modal.classList.add("is-open");
    document.body.classList.add("modal-open");
    $("#clientName")?.focus({ preventScroll: true });
  };

  $$("[data-buy-car]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openModal(button.dataset.buyCar);
    });
  });

  $("#closeModalBtn")?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });

  const clientNameInput = $("#clientName");
  const clientPhoneInput = $("#clientPhone");

  // Mantém o telefone em formato brasileiro e valida DDD + número.
  const formatBrazilianPhone = (value) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (!digits) return "";
    if (digits.length <= 2) return `(${digits}`;

    const areaCode = digits.slice(0, 2);
    const subscriber = digits.slice(2);
    if (digits.length <= 10) {
      return `(${areaCode}) ${subscriber.slice(0, 4)}${subscriber.length > 4 ? `-${subscriber.slice(4)}` : ""}`;
    }
    return `(${areaCode}) ${subscriber.slice(0, 5)}${subscriber.length > 5 ? `-${subscriber.slice(5)}` : ""}`;
  };

  clientPhoneInput?.addEventListener("input", () => {
    const formatted = formatBrazilianPhone(clientPhoneInput.value);
    clientPhoneInput.value = formatted;
    clientPhoneInput.setCustomValidity("");
  });
  clientNameInput?.addEventListener("input", () => clientNameInput.setCustomValidity(""));

  bookingForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!clientNameInput || !clientPhoneInput) return;

    const clientName = clientNameInput.value.trim();
    const phoneDigits = clientPhoneInput.value.replace(/\D/g, "");

    clientNameInput.setCustomValidity(
      clientName.length < 3 ? "Informe seu nome completo (mínimo de 3 caracteres)." : ""
    );
    clientPhoneInput.setCustomValidity(
      phoneDigits.length !== 10 && phoneDigits.length !== 11
        ? "Informe um WhatsApp válido com DDD e número (10 ou 11 dígitos)."
        : ""
    );

    if (!bookingForm.reportValidity()) return;

    clientNameInput.value = clientName;

    // Easter egg: nome "Recalculando" + telefone válido abre o poema secreto.
    const selectedVehicle = (modalName?.textContent || "").toLocaleLowerCase("pt-BR");
    const isOmega41 = selectedVehicle.includes("omega") && selectedVehicle.includes("4.1");

    if (clientName.toLocaleLowerCase("pt-BR") === "recalculando" && isOmega41) {
      let secretAccessGranted = false;
      try {
        sessionStorage.setItem("apex_recalculando_access", "1");
        secretAccessGranted = sessionStorage.getItem("apex_recalculando_access") === "1";
      } catch (error) {
        // Se o armazenamento estiver bloqueado, mantém o fluxo normal de sucesso.
      }

      if (secretAccessGranted) {
        window.location.href = "detalhe.html";
        return;
      }
    }

    if (bookingFeedback) bookingFeedback.style.display = "block";
    bookingForm.style.display = "none";
  });

  // 6. Simulador de Financiamento
  const vehicle = $("#simVehicle");
  const down = $("#simDownPayment");
  const months = $("#simMonths");
  const monthly = $("#simMonthlyValue");
  const summary = $("#simSummary");

  const formatBRL = (value) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  // Seleciona no simulador o mesmo veículo aberto no card de detalhes.
  const selectSimulatorVehicle = (name, price) => {
    if (!vehicle) return false;

    const normalizedName = String(name || "").trim().toLocaleLowerCase("pt-BR");
    const options = Array.from(vehicle.options);
    const matchingOption = options.find((option) => {
      const optionPrice = Number(option.value) || 0;
      const optionName = option.textContent.trim().toLocaleLowerCase("pt-BR");
      return (price > 0 && optionPrice === price)
        || (normalizedName && (optionName.includes(normalizedName) || normalizedName.includes(optionName.split(" — ")[0])));
    });

    if (!matchingOption) return false;
    vehicle.value = matchingOption.value;
    updateSimulation();
    return true;
  };

  const updateSimulation = () => {
    if (!vehicle || !down || !months || !monthly) return;
    const price = Math.max(0, Number(vehicle.value) || 0);
    const entry = Math.min(price, Math.max(0, Number(down.value) || 0));
    const principal = Math.max(0, price - entry);
    const count = Number(months.value) || 48;
    const rate = 0.0179;
    const payment = principal === 0 ? 0 : (principal * rate) / (1 - Math.pow(1 + rate, -count));

    monthly.textContent = formatBRL(payment);
    if (summary) {
      summary.textContent = `Entrada de ${formatBRL(entry)} • ${count}x fixas estimadas (sujeito à análise de crédito).`;
    }
  };

  [vehicle, down, months].forEach((control) => {
    control?.addEventListener("input", updateSimulation);
    control?.addEventListener("change", updateSimulation);
  });

  // O botão do Opala abre diretamente a simulação, sem exigir cadastro/contato.
  $$(`[data-simulate-car]`).forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const card = button.closest(".car-card");
      const title = button.dataset.simulateCar || $(".car-title", card)?.textContent.trim() || "Veículo";
      const priceText = $(".car-price strong", card)?.textContent || "";
      const price = Number(priceText.replace(/\D/g, "")) || 0;
      selectSimulatorVehicle(title, price);
      $("#simulador")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  updateSimulation();

  // 7. Formulários de Contato / Venda de Veículo
  $$("form").forEach((form) => {
    if (form.id === "bookingForm") return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      window.alert("Solicitação enviada com sucesso! Nossa equipe retornará em breve.");
      form.reset();
    });
  });



  // APEX HERO RIGHTWARD MARQUEE — GSAP com fallback CSS
  const heroShowcase = $(".hero-showcase");
  const heroCarsTrack = $(".hero-cars-track", heroShowcase);
  if (!reducedMotion && heroShowcase && heroCarsTrack && window.gsap) {
    heroShowcase.classList.add("is-gsap");
    gsap.set(heroCarsTrack, { xPercent: -50 });
    const heroMarqueeTween = gsap.to(heroCarsTrack, {
      xPercent: 0,
      duration: 48,
      ease: "none",
      repeat: -1
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) heroMarqueeTween.pause();
      else heroMarqueeTween.resume();
    });
  }

  // 8. Animações GSAP & ScrollTrigger (Surgimento ao rolar + Empilhamento no Mobile)
  if (!reducedMotion && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);

    // Hero entrance
    const heroItems = $$(".hero-animate");
    if (heroItems.length) {
      gsap.from(heroItems, {
        y: 24,
        autoAlpha: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform"
      });
    }

    // Surgimento suave dos blocos conforme o usuário desce a página
    const revealElements = $$(
      ".section-header, .filter-bar, .car-card, .step-card, .simulator-box, .testimonial-card, .page-hero .container, .footer-col"
    );

    revealElements.forEach((el) => {
      gsap.fromTo(
        el,
        { autoAlpha: 0, y: 28 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.65,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true
          }
        }
      );
    });

    // Empilhamento de cards no scroll em dispositivos mobile
    const stackGroups = $$(".mobile-stack-group");
    if (stackGroups.length) {
      const mm = gsap.matchMedia();
      mm.add("(max-width: 640px)", () => {
        stackGroups.forEach((group) => {
          const cards = $$(".stack-card-mobile", group);
          cards.forEach((card, index) => {
            card.style.setProperty("--stack-index", String(index));
            card.style.zIndex = String(index + 1);

            if (index < cards.length - 1) {
              const targetScale = 1 - (cards.length - 1 - index) * 0.035;
              gsap.to(card, {
                scale: targetScale,
                ease: "none",
                scrollTrigger: {
                  trigger: cards[index + 1],
                  start: "top 75%",
                  end: "top 22%",
                  scrub: true
                }
              });
            }
          });
        });
      });
    }
  }
})();