(() => {
  const D = window.DADOS;
  if (!D) return;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const norm = (s) =>
    (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  // ---------- Header / hero ----------
  $("#hero-nome").textContent = D.plano.paciente.split(" ")[0];
  $("#pill-total").textContent = D.plano.totalKcal + " kcal/dia";

  // ---------- Tabs ----------
  const tabs = $$(".tab");
  const panels = $$(".panel");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const id = tab.dataset.tab;
      tabs.forEach((t) => t.classList.toggle("is-active", t === tab));
      panels.forEach((p) => p.classList.toggle("is-active", p.id === "panel-" + id));
    });
  });

  // ---------- Helpers ----------
  function groupInfo(nome) {
    return D.grupos[nome] || { kcal: 0, cor: "#888", corFundo: "#f5f5f5", icone: "•", nota: "" };
  }

  function parseGrams(str) {
    if (!str) return null;
    const m = str.match(/^([\d]+(?:[.,]\d+)?)\s*(g|ml)\b/i);
    if (!m) return null;
    return { n: parseFloat(m[1].replace(",", ".")), unit: m[2].toLowerCase() };
  }

  function fmtNum(n) {
    const rounded = Math.round(n * 10) / 10;
    if (Math.abs(rounded - Math.round(rounded)) < 0.05) return String(Math.round(rounded));
    return rounded.toFixed(1).replace(".", ",");
  }

  function scaledMeasure(gramas, qty) {
    if (!gramas) return null;
    const p = parseGrams(gramas);
    if (!p) return null;
    return fmtNum(p.n * qty) + " " + p.unit;
  }

  function portionLabel(qty) {
    return qty === 1 ? "1 porcao" : qty + " porcoes";
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ---------- Render: Meu dia ----------
  const mealsEl = $("#meals");

  function renderMeals() {
    mealsEl.innerHTML = "";
    D.plano.refeicoes.forEach((ref) => {
      const card = document.createElement("article");
      card.className = "meal-card";

      const itemsHtml = ref.itens
        .map((it) => {
          const g = groupInfo(it.grupo);
          const totalKcal = g.kcal * it.porcoes;
          return `
            <button class="meal-item" type="button" data-grupo="${escapeHtml(it.grupo)}" data-qty="${it.porcoes}" style="--gcor:${g.cor};--gcor-fundo:${g.corFundo}">
              <span class="meal-item-left">
                <span class="meal-dot" aria-hidden="true"></span>
                <span class="meal-item-name">${escapeHtml(it.grupo)}</span>
              </span>
              <span class="meal-item-right">
                <span class="meal-qty">${portionLabel(it.porcoes)}</span>
                <span class="meal-kcal">${totalKcal} kcal</span>
                <svg class="meal-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
              </span>
            </button>`;
        })
        .join("");

      card.innerHTML = `
        <div class="meal-head">
          <div class="meal-title">
            <span class="meal-icon" aria-hidden="true">${ref.icone}</span>
            <div>
              <h3>${escapeHtml(ref.nome)}</h3>
              <p class="meal-sub">${ref.itens.length} grupos</p>
            </div>
          </div>
          <span class="meal-total">${ref.kcal} kcal</span>
        </div>
        <div class="meal-items">${itemsHtml}</div>
      `;
      mealsEl.appendChild(card);
    });

    $$(".meal-item", mealsEl).forEach((btn) => {
      btn.addEventListener("click", () => openModal(btn.dataset.grupo, Number(btn.dataset.qty)));
    });
  }

  // ---------- Modal ----------
  const modal = $("#modal");
  const modalList = $("#modal-list");
  const modalSearch = $("#busca-modal");
  let modalGroup = null;
  let modalQty = 1;

  function openModal(grupoNome, qty) {
    modalGroup = grupoNome;
    modalQty = qty || 1;
    modalSearch.value = "";
    renderModal();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  $("#modal-close").addEventListener("click", closeModal);
  $("#modal-backdrop").addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
  });

  function renderModal() {
    const g = groupInfo(modalGroup);
    const foods = D.alimentos[modalGroup] || [];
    const q = modalQty;
    const totalKcal = g.kcal * q;

    $("#modal-eyebrow").textContent = q === 1 ? "1 porcao equivale a" : q + " porcoes equivalem a";
    $("#modal-title").textContent = modalGroup;
    $("#modal-sub").textContent = g.nota;

    // Quantity banner
    const qtyEl = $("#modal-qty");
    const examples = foods.filter((f) => f.gramas && parseGrams(f.gramas)).slice(0, 2);
    const exampleText = examples
      .map((f) => {
        const scaled = scaledMeasure(f.gramas, q);
        return scaled ? `${escapeHtml(f.nome)}: <strong>${scaled}</strong>` : null;
      })
      .filter(Boolean)
      .join(" · ");

    qtyEl.innerHTML = `
      <div class="qty-pill">
        <span class="qty-pill-label">Sua meta</span>
        <span class="qty-pill-value">${portionLabel(q)} <span class="qty-pill-dot">·</span> ${totalKcal} kcal</span>
      </div>
      <div class="qty-math">
        <span>1 porcao = ${g.kcal} kcal</span>
        ${q > 1 ? `<span class="qty-math-mul">× ${q} = <strong>${totalKcal} kcal</strong></span>` : ""}
      </div>
      ${exampleText ? `<p class="qty-example">Ex.: ${exampleText}</p>` : ""}
    `;
    qtyEl.style.setProperty("--gcor", g.cor);
    qtyEl.style.setProperty("--gcor-fundo", g.corFundo);

    renderModalList();
  }

  function renderModalList() {
    const foods = D.alimentos[modalGroup] || [];
    const q = modalQty;
    const term = norm(modalSearch.value.trim());
    const filtered = term ? foods.filter((f) => norm(f.nome).includes(term) || norm(f.medida).includes(term) || norm(f.gramas).includes(term)) : foods;

    if (filtered.length === 0) {
      modalList.innerHTML = `<div class="empty-list">Nenhum alimento encontrado para "${escapeHtml(modalSearch.value)}".</div>`;
      return;
    }

    modalList.innerHTML = filtered
      .map((f) => {
        const scaled = scaledMeasure(f.gramas, q);
        const showScaled = q > 1 && scaled && scaled !== f.gramas;
        const gramsHtml = f.gramas
          ? `<span class="food-grams">${escapeHtml(showScaled ? scaled : f.gramas)}${showScaled ? `<span class="food-grams-base"> (${escapeHtml(f.gramas)}/porcao)</span>` : ""}</span>`
          : `<span class="food-grams food-grams-muted">medida caseira</span>`;
        return `
          <div class="food-row">
            <div class="food-main">
              <span class="food-name">${escapeHtml(f.nome)}</span>
              <span class="food-measure">${escapeHtml(f.medida)}</span>
            </div>
            <div class="food-right">${gramsHtml}</div>
          </div>`;
      })
      .join("");
  }

  modalSearch.addEventListener("input", renderModalList);

  // ---------- Alimentos tab ----------
  let activeGroup = "Carboidratos";
  const chipsGrupos = $("#chips-grupos");
  const groupBanner = $("#group-banner");
  const foodList = $("#food-list");
  const buscaAlimento = $("#busca-alimento");

  function renderGroupChips() {
    const names = Object.keys(D.grupos);
    chipsGrupos.innerHTML = names
      .map((n) => {
        const g = D.grupos[n];
        const active = n === activeGroup;
        return `<button type="button" class="chip ${active ? "is-active" : ""}" data-group="${escapeHtml(n)}" style="--chip-cor:${g.cor};--chip-fundo:${g.corFundo}">
          <span class="chip-dot" aria-hidden="true"></span>${escapeHtml(n)}
        </button>`;
      })
      .join("");
    $$(".chip", chipsGrupos).forEach((btn) => {
      btn.addEventListener("click", () => {
        activeGroup = btn.dataset.group;
        renderGroupChips();
        renderFoodList();
      });
    });
  }

  function renderFoodList() {
    const g = groupInfo(activeGroup);
    const foods = D.alimentos[activeGroup] || [];
    const term = norm(buscaAlimento.value.trim());
    const filtered = term ? foods.filter((f) => norm(f.nome).includes(term) || norm(f.medida).includes(term) || norm(f.gramas).includes(term)) : foods;

    groupBanner.innerHTML = `
      <div class="group-banner-inner" style="--gcor:${g.cor};--gcor-fundo:${g.corFundo}">
        <div class="group-banner-icon" aria-hidden="true">${g.icone}</div>
        <div class="group-banner-text">
          <p class="group-banner-kicker">1 porcao de ${escapeHtml(activeGroup)}</p>
          <p class="group-banner-value">= ${g.kcal} kcal <span class="group-banner-sep">·</span> <span class="group-banner-hint">veja a medida em gramas abaixo</span></p>
        </div>
        <div class="group-banner-count">${filtered.length} opcoes</div>
      </div>`;

    if (filtered.length === 0) {
      foodList.innerHTML = `<div class="empty-list">Nenhum alimento encontrado.</div>`;
      return;
    }

    foodList.innerHTML = filtered
      .map((f) => {
        const gramsHtml = f.gramas
          ? `<span class="food-grams">${escapeHtml(f.gramas)}</span>`
          : `<span class="food-grams food-grams-muted">—</span>`;
        return `
          <div class="food-row">
            <div class="food-main">
              <span class="food-name">${escapeHtml(f.nome)}</span>
              <span class="food-measure">${escapeHtml(f.medida)}</span>
            </div>
            <div class="food-right">${gramsHtml}</div>
          </div>`;
      })
      .join("");
  }

  buscaAlimento.addEventListener("input", renderFoodList);

  // ---------- Pratos prontos ----------
  let activePronto = "Todos";
  const chipsProntos = $("#chips-prontos");
  const prontosList = $("#prontos-list");
  const buscaPronto = $("#busca-pronto");

  function renderProntoChips() {
    const cats = ["Todos", ...Array.from(new Set(D.pratosProntos.map((p) => p.categoria)))];
    chipsProntos.innerHTML = cats
      .map((c) => `<button type="button" class="chip ${c === activePronto ? "is-active" : ""}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
      .join("");
    $$(".chip", chipsProntos).forEach((btn) => {
      btn.addEventListener("click", () => {
        activePronto = btn.dataset.cat;
        renderProntoChips();
        renderProntos();
      });
    });
  }

  function renderProntos() {
    const term = norm(buscaPronto.value.trim());
    let list = D.pratosProntos.slice();
    if (activePronto !== "Todos") list = list.filter((p) => p.categoria === activePronto);
    if (term) list = list.filter((p) => norm(p.nome).includes(term) || norm(p.categoria).includes(term));
    list.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

    if (list.length === 0) {
      prontosList.innerHTML = `<div class="empty-list">Nenhum prato encontrado.</div>`;
      return;
    }
    prontosList.innerHTML = list
      .map(
        (p) => `
        <div class="pronto-row">
          <div class="food-main">
            <span class="food-name">${escapeHtml(p.nome)}</span>
            <span class="food-measure">${escapeHtml(p.medida)} <span class="pronto-cat">· ${escapeHtml(p.categoria)}</span></span>
          </div>
          <div class="food-right"><span class="kcal-badge">${fmtNum(p.kcal)} kcal</span></div>
        </div>`
      )
      .join("");
  }

  buscaPronto.addEventListener("input", renderProntos);

  // ---------- Trocas ----------
  function renderTrocas() {
    const grid = $("#swap-grid");
    grid.innerHTML = D.substituicoes
      .map(
        (s) => `
        <div class="swap-card">
          <div class="swap-side">
            <span class="swap-label">Se o plano pede</span>
            <p class="swap-value">${escapeHtml(s.de)}</p>
          </div>
          <div class="swap-arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 16l-4-4 4-4"/><path d="M3 12h18"/><path d="m17 8 4 4-4 4"/></svg>
          </div>
          <div class="swap-side">
            <span class="swap-label">Voce pode trocar por</span>
            <p class="swap-value">${escapeHtml(s.para)}</p>
          </div>
          <div class="swap-kcal">${s.kcal} kcal</div>
        </div>`
      )
      .join("");

    $("#free-list").innerHTML = D.livres.map((t) => `<li>${escapeHtml(t)}</li>`).join("");
  }

  // ---------- Init ----------
  renderMeals();
  renderGroupChips();
  renderFoodList();
  renderProntoChips();
  renderProntos();
  renderTrocas();
})();
