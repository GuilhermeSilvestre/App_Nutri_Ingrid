(() => {
  const D = window.DADOS;
  const $ = (selector) => document.querySelector(selector);
  const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
  const norm = (value = "") => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const escape = (value) => String(value).replace(/[&<>"]/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
  })[char]);
  const groupNames = { Feijoes: "Feijões", Laticinios: "Laticínios", Acucares: "Açúcares" };
  const groupLabel = (group) => groupNames[group] ?? group;
  const portions = (quantity) => `${number.format(quantity)} ${quantity === 1 ? "porção" : "porções"}`;
  const allFoods = Object.entries(D.alimentos).flatMap(([group, foods]) => foods.map((food) => ({ food, group })));
  const weightKeys = new Map([
    ...allFoods.map(({ food, group }) => [food, `alimento:${group}:${food.nome}`]),
    ...D.pratosProntos.map((food) => [food, `prato:${food.nome}`])
  ]);
  const foodsByWeightKey = new Map([...weightKeys].map(([food, key]) => [key, food]));
  const arrow = '<svg class="meal-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';

  function labeledAmount(amount, unit, quantity, prefix = "") {
    return `${prefix}${number.format(Number(amount.replace(",", ".")) * quantity)} ${unit.toLowerCase()}`;
  }

  function measure(food, quantity = 1) {
    const recorded = weights[weightKeys.get(food)];
    if (Number.isFinite(recorded) && recorded > 0) {
      return { text: `${number.format(recorded * quantity)} g`, detail: "peso registrado", weight: true };
    }
    const grams = food.gramas?.match(/^([\d.,]+)\s*g$/i)
      ?? (D.pratosProntos.includes(food) ? food.medida.match(/([\d.,]+)\s*g\b/i) : null);
    if (grams) return { text: labeledAmount(grams[1], "g", quantity, food.referencia ? "≈ " : ""), weight: true };
    const ingredient = food.gramas?.match(/^feito c\/ ([\d.,]+)\s*g$/i);
    const volume = `${food.gramas ?? ""} ${food.medida}`.match(/([\d.,]+)\s*ml\b/i);
    if (ingredient) return { text: labeledAmount(ingredient[1], "g", quantity), detail: "de fruta", weight: false };
    if (volume) return { text: labeledAmount(volume[1], "ml", quantity), detail: "volume", weight: false };
    return { text: "Peso não informado", weight: false };
  }

  function matches(food, query, quantity = 1) {
    return query.split(/\s+/).every((word) =>
      norm(`${food.nome} ${food.medida} ${measure(food, quantity).text}`).includes(word)
    );
  }

  function foodAmount(food, quantity) {
    const value = measure(food, quantity);
    const detail = value.detail ? `<span class="food-grams-base">${value.detail}</span>` : "";
    return `<span class="food-grams${value.weight || value.detail ? "" : " food-grams-muted"}">${value.text}</span>${detail}`;
  }

  function foodInfo(food, quantity, context) {
    const reference = food.referencia
      ? `<a class="food-source" href="${escape(food.referencia)}" target="_blank" rel="noopener noreferrer">Fonte da estimativa</a>` : "";
    const value = measure(food, quantity);
    const useHousehold = !value.weight || quantity === 1;
    const household = useHousehold && !/^porcao$/i.test(food.medida)
      ? `<span class="food-measure">${escape(food.medida)}${quantity === 1 ? "" : " por porção"}</span>` : "";
    return `${household}${reference}${weightForm(food, value, context)}`;
  }

  function weightForm(food, value, context) {
    if (value.weight && value.detail !== "peso registrado") return "";
    const key = weightKeys.get(food);
    const label = value.weight ? "Editar peso registrado" : "Registrar peso em gramas";
    return `<details class="weight-entry">
      <summary>${label}</summary>
      <form data-weight-key="${escape(key)}" data-context="${context}">
        <label>Peso de uma porção em gramas
          <input name="weight" type="number" min="0.01" max="99999" step="0.01" inputmode="decimal"
            placeholder="g" value="${weights[key] ?? ""}" required>
        </label>
        <small>A medida da lista é ${escape(food.medida)}.</small>
        <button type="submit">Salvar peso</button>
      </form>
    </details>`;
  }

  $("#hero-nome").textContent = D.plano.paciente.split(" ")[0];
  $("#pill-total").textContent = `${number.format(D.plano.totalKcal)} kcal/dia`;

  const tabs = [...document.querySelectorAll(".tab")];
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (tab.getAttribute("aria-pressed") === "true") return;
      tabs.forEach((button) => button.setAttribute("aria-pressed", String(button === tab)));
      document.querySelectorAll(".panel").forEach((panel) =>
        panel.classList.toggle("is-active", panel.id === `panel-${tab.dataset.tab}`)
      );
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  });

  const storageKey = "nutri-ingrid-alimentos";
  const weightStorageKey = "nutri-ingrid-pesos";
  let selections = {};
  let weights = {};
  try {
    selections = JSON.parse(localStorage.getItem(storageKey)) ?? {};
    weights = JSON.parse(localStorage.getItem(weightStorageKey)) ?? {};
  } catch {
    // A consulta também funciona quando o navegador bloqueia o armazenamento.
  }

  const mealNav = $("#meal-nav");
  const meals = $("#meals");
  let activeMeal = D.plano.refeicoes[0];

  function selectionKey(group) {
    return `${activeMeal.id}:${group}`;
  }

  function selectedFood(item) {
    const options = D.alimentos[item.grupo];
    const selection = selections[selectionKey(item.grupo)];
    return options.find((food) => food.nome === selection && measure(food).weight)
      ?? options.find((food) => food.nome === item.sugestao)
      ?? options.find((food) => measure(food).weight);
  }

  function renderMeal() {
    mealNav.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.meal === activeMeal.id));
    });
    meals.innerHTML = `
      <article class="meal-card" aria-labelledby="meal-title">
        <div class="meal-head">
          <div class="meal-title">
            <span class="meal-icon" aria-hidden="true">${activeMeal.icone}</span>
            <div><h3 id="meal-title">${activeMeal.nome}</h3><p class="meal-sub">Quantidade para pesar</p></div>
          </div>
          <span class="meal-total">${activeMeal.kcal} kcal</span>
        </div>
        <div class="meal-items">
          ${activeMeal.itens.map((item, index) => {
            const group = D.grupos[item.grupo];
            const food = selectedFood(item);
            return `<button type="button" class="meal-item" data-item="${index}" aria-haspopup="dialog"
              style="--gcor:${group.cor};--gcor-fundo:${group.corFundo}">
              <span class="meal-item-left">
                <span class="meal-dot" aria-hidden="true"></span>
                <span class="meal-item-text"><span class="meal-group">${groupLabel(item.grupo)}</span>
                <span class="meal-item-name">${escape(food?.nome ?? "Ver opções")}</span></span>
              </span>
              <span class="meal-item-right">
                ${food ? `<strong class="meal-qty">${measure(food, item.porcoes).text}</strong>` : ""}
                ${arrow}
              </span>
            </button>`;
          }).join("")}
        </div>
      </article>`;
  }

  mealNav.innerHTML = D.plano.refeicoes.map((meal) => `
    <button type="button" data-meal="${meal.id}" aria-controls="meals">
      <span aria-hidden="true">${meal.icone}</span><span>${meal.nomeCurto ?? meal.nome}</span>
    </button>`).join("");
  mealNav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-meal]");
    if (!button || button.dataset.meal === activeMeal.id) return;
    activeMeal = D.plano.refeicoes.find((meal) => meal.id === button.dataset.meal);
    renderMeal();
  });

  const modal = $("#modal");
  const modalSearch = $("#busca-modal");
  const modalList = $("#modal-list");
  let modalItemIndex;

  function renderModalList() {
    const item = activeMeal.itens[modalItemIndex];
    const query = norm(modalSearch.value.trim());
    const current = selectedFood(item);
    const foods = D.alimentos[item.grupo]
      .filter((food) => matches(food, query, item.porcoes))
      .sort((a, b) => Number(b === current) - Number(a === current)
        || Number(measure(b).weight) - Number(measure(a).weight)
        || a.nome.localeCompare(b.nome, "pt-BR"));
    modalList.innerHTML = foods.map((food) => {
      const option = D.alimentos[item.grupo].indexOf(food);
      const weight = measure(food).weight;
      const content = `<span class="food-main"><span class="food-name">${escape(food.nome)}</span>
        ${food === current ? '<span class="food-measure">Na refeição</span>' : ""}</span>
        <span class="food-right">${foodAmount(food, item.porcoes)}${weight ? arrow : ""}</span>`;
      const row = weight
        ? `<button type="button" class="food-choice" data-option="${option}" aria-pressed="${food === current}">${content}</button>`
        : `<div class="food-choice">${content}</div>`;
      return `<div class="food-row option-row">${row}<div class="option-detail">${foodInfo(food, item.porcoes, "meal")}</div></div>`;
    }).join("") || '<p class="empty-list">Nenhum alimento encontrado.</p>';
    modalList.scrollTop = 0;
  }

  meals.addEventListener("click", (event) => {
    const button = event.target.closest("[data-item]");
    if (!button) return;
    modalItemIndex = Number(button.dataset.item);
    const item = activeMeal.itens[modalItemIndex];
    $("#modal-eyebrow").textContent = activeMeal.nome;
    $("#modal-title").textContent = groupLabel(item.grupo);
    $("#modal-sub").textContent = `Cada opção em gramas cobre ${portions(item.porcoes)} do grupo nesta refeição.`;
    $("#modal-status").textContent = "";
    modalSearch.value = "";
    renderModalList();
    modal.showModal();
  });
  $("#modal-close").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener("close", () => meals.querySelector(`[data-item="${modalItemIndex}"]`)?.focus());
  modalSearch.addEventListener("input", renderModalList);
  modalList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-option]");
    if (!button) return;
    const item = activeMeal.itens[modalItemIndex];
    const food = D.alimentos[item.grupo][Number(button.dataset.option)];
    selections[selectionKey(item.grupo)] = food.nome;
    try {
      localStorage.setItem(storageKey, JSON.stringify(selections));
    } catch {
      // A escolha continua disponível enquanto o app estiver aberto.
    }
    modal.close();
    renderMeal();
    $("#meal-status").textContent = `${food.nome}, ${measure(food, item.porcoes).text}, em ${activeMeal.nome}.`;
  });

  const foodSearch = $("#busca-alimento");
  const groupChips = $("#chips-grupos");
  let activeGroup = "";

  function chip(label, value, active) {
    return `<button class="chip" type="button" data-filter="${escape(value)}" aria-pressed="${active}">${escape(label)}</button>`;
  }

  function updateChips(list, value) {
    list.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.filter === value));
    });
  }

  function renderFoods() {
    const query = norm(foodSearch.value.trim());
    const foods = allFoods.filter(({ food, group }) =>
      (!activeGroup || group === activeGroup) && matches(food, query)
    ).sort((a, b) => a.food.nome.localeCompare(b.food.nome, "pt-BR"));
    $("#food-count").textContent = `${foods.length} ${foods.length === 1 ? "alimento" : "alimentos"}`;
    $("#food-list").innerHTML = foods.map(({ food, group }) => `
      <div class="food-row">
        <div class="food-main"><span class="food-name">${escape(food.nome)}</span>
          <span class="food-measure">${groupLabel(group)} · ${D.grupos[group].kcal} kcal por porção</span>
          ${foodInfo(food, 1, "food")}
        </div>
        <div class="food-right">${foodAmount(food, 1)}</div>
      </div>`).join("") || '<p class="empty-list">Nenhum alimento encontrado.</p>';
  }

  groupChips.innerHTML = chip("Todos", "", true)
    + Object.keys(D.grupos).map((group) => chip(groupLabel(group), group, false)).join("");
  groupChips.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    activeGroup = button.dataset.filter;
    updateChips(groupChips, activeGroup);
    renderFoods();
  });
  foodSearch.addEventListener("input", () => {
    if (foodSearch.value.trim()) {
      activeGroup = "";
      updateChips(groupChips, activeGroup);
    }
    renderFoods();
  });

  const dishSearch = $("#busca-pronto");
  const dishChips = $("#chips-prontos");
  let activeCategory = "";
  function renderDishes() {
    const query = norm(dishSearch.value.trim());
    const dishes = D.pratosProntos.filter((food) =>
      (!activeCategory || food.categoria === activeCategory) && matches(food, query)
    ).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    $("#prontos-list").innerHTML = dishes.map((food) => `<div class="pronto-row">
        <div class="food-main"><span class="food-name">${escape(food.nome)}</span>
          ${foodInfo(food, 1, "dish")}</div>
        <div class="food-right">${foodAmount(food, 1)}<span class="food-grams-base">${number.format(food.kcal)} kcal</span></div>
      </div>`).join("") || '<p class="empty-list">Nenhum prato encontrado.</p>';
  }
  dishChips.innerHTML = chip("Todos", "", true)
    + [...new Set(D.pratosProntos.map((dish) => dish.categoria))].map((category) => chip(category, category, false)).join("");
  dishChips.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    activeCategory = button.dataset.filter;
    updateChips(dishChips, activeCategory);
    renderDishes();
  });
  dishSearch.addEventListener("input", () => {
    if (dishSearch.value.trim()) {
      activeCategory = "";
      updateChips(dishChips, activeCategory);
    }
    renderDishes();
  });

  document.addEventListener("submit", (event) => {
    const form = event.target;
    const key = form.dataset.weightKey;
    if (!foodsByWeightKey.has(key)) return;
    event.preventDefault();
    const weight = form.elements.weight.valueAsNumber;
    if (!Number.isFinite(weight) || weight <= 0) return;
    weights[key] = weight;
    try {
      localStorage.setItem(weightStorageKey, JSON.stringify(weights));
    } catch {
      // O peso segue disponível durante a consulta atual.
    }
    if (form.dataset.context === "meal") {
      renderModalList();
      const item = activeMeal.itens[modalItemIndex];
      const index = D.alimentos[item.grupo].indexOf(foodsByWeightKey.get(key));
      modalList.querySelector(`[data-option="${index}"]`)?.focus();
    }
    renderMeal();
    renderFoods();
    renderDishes();
    if (form.dataset.context !== "meal") {
      const list = form.dataset.context === "food" ? $("#food-list") : $("#prontos-list");
      const updated = [...list.querySelectorAll("[data-weight-key]")].find((entry) => entry.dataset.weightKey === key);
      updated?.closest("details").querySelector("summary").focus();
    }
    const status = form.dataset.context === "meal" ? $("#modal-status") : $("#weight-status");
    status.textContent = `Peso registrado para ${foodsByWeightKey.get(key).nome}.`;
  });

  $("#swap-grid").innerHTML = D.substituicoes.map((swap) => {
    const example = swap.exemplo?.map((item) => {
      const food = D.alimentos[item.grupo].find((entry) => entry.nome === item.nome);
      return `<strong>${measure(food, item.porcoes).text}</strong> de ${escape(food.nome.toLocaleLowerCase("pt-BR"))}`;
    });
    return `<div class="swap-card">
      <p class="swap-value">${escape(swap.de)}</p><span class="swap-arrow" aria-hidden="true">⇄</span>
      <p class="swap-value">${escape(swap.para)}</p>
      ${example ? `<p class="swap-example">${example.join(" equivalem a ")}</p>` : ""}
    </div>`;
  }).join("");
  $("#free-list").innerHTML = D.livres.map((item) => `<li>${escape(item)}</li>`).join("");

  renderMeal();
  renderFoods();
  renderDishes();
})();
