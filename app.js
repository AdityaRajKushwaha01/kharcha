const $ = id => document.getElementById(id);

const STORAGE = "kharcha-v2";

let data;

try {
  data = JSON.parse(localStorage.getItem(STORAGE));
} catch {
  data = null;
}

data ||= {
  setup: false,
  income: null,
  expenses: []
};

let page = "home";

let recorder = null;

let voiceTimer = null;

let pendingExpenses = [];

let toastTimer;

const icons = {
  food: "restaurant",
  groceries: "shopping_cart",
  transport: "directions_car",
  fuel: "local_gas_station",
  shopping: "shopping_bag",
  clothing: "checkroom",
  electronics: "devices",
  electricity: "bolt",
  water: "water_drop",
  gas: "gas_meter",
  mobile: "smartphone",
  internet: "wifi",
  rent: "apartment",
  health: "medical_services",
  medicine: "medication",
  education: "school",
  fitness: "fitness_center",
  entertainment: "movie",
  travel: "flight",
  subscriptions: "subscriptions",
  insurance: "shield",
  emi: "account_balance",
  personal: "spa",
  family: "family_restroom",
  gifts: "redeem",
  donations: "volunteer_activism",
  pets: "pets",
  maintenance: "build",
  business: "business_center",
  agriculture: "agriculture",
  household: "house",
  other: "category"
};

function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]
  );
}

function icon(name) {
  return `
    <span class="material-symbols-rounded">
      ${name}
    </span>
  `;
}

function today(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");
}

function uid() {
  return crypto.randomUUID();
}

function total(list) {
  return list.reduce(
    (sum, item) => sum + item.amount,
    0
  );
}

function save() {
  try {
    localStorage.setItem(
      STORAGE,
      JSON.stringify(data)
    );

    return true;
  } catch {
    alert(t("invalid"));
    return false;
  }
}

function toast(message) {
  clearTimeout(toastTimer);

  $("toast").textContent = message;
  $("toast").style.display = "block";

  toastTimer = setTimeout(() => {
    $("toast").style.display = "none";
  }, 3000);
}

function modal(title, content) {
  $("modal").innerHTML = `
    <div class="row">
      <h2>${esc(title)}</h2>

      <button class="iconButton"
        onclick="$('modal').close()">
        ${icon("close")}
      </button>
    </div>

    ${content}
  `;

  if (!$("modal").open) {
    $("modal").showModal();
  }
}

function field(key, id, type, value = "") {
  return `
    <label>${esc(t(key))}</label>

    <input
      id="${id}"
      type="${type}"
      value="${esc(value)}"
      ${type === "number" ? 'step="0.01"' : ""}
    >
  `;
}

function options(values, selected) {
  return values.map(value => `
    <option
      value="${esc(value)}"
      ${selected === value ? "selected" : ""}
    >
      ${esc(translatedPayment(value))}
    </option>
  `).join("");
}

function showLanguages() {
  $("settingsButton").hidden = true;
  $("navigation").hidden = true;

  $("app").innerHTML = `
    <div class="card">

      <h2>Choose your language</h2>

      <p class="muted">
        अपनी भाषा चुनें
      </p>

      <input id="languageSearch"
        placeholder="Search language">

      <div id="languageList"></div>

      <p id="languageStatus"></p>

    </div>
  `;

  function displayLanguages(search = "") {
    const results = LANGUAGES.filter(row =>
      row.join(" ").toLowerCase()
        .includes(search.toLowerCase())
    );

    $("languageList").innerHTML =
      results.map(([code, native, english]) => `
        <button class="language"
          onclick="chooseLanguage('${code}')">

          <span>${esc(native)}</span>

          <small>${esc(english)}</small>

        </button>
      `).join("");
  }

  displayLanguages();

  $("languageSearch").oninput = event => {
    displayLanguages(event.target.value);
  };
}

async function chooseLanguage(code) {
  const status = $("languageStatus");

  status.textContent = "…";

  document.querySelectorAll(".language")
    .forEach(button => button.disabled = true);

  try {
    await loadLanguage(code);

    await translateExistingExpenses();

    if (data.setup) {
      render();
    } else {
      incomeSetup();
    }

  } catch (error) {
    status.textContent = t("languageError");

    document.querySelectorAll(".language")
      .forEach(button => button.disabled = false);
  }
}

async function translateExistingExpenses() {
  const missing = data.expenses.filter(e =>
    !e.translations?.[currentLanguage] &&
    e.language !== currentLanguage
  );

  for (let i = 0; i < missing.length; i += 25) {
    const group = missing.slice(i, i + 25);

    const source = {};

    group.forEach((e, index) => {
      source["item" + index] = e.description;
    });

    const result = await requestJSON("/translate", {
      language: currentLanguage,
      source
    });

    group.forEach((e, index) => {
      e.translations ||= {};

      e.translations[currentLanguage] =
        result["item" + index];
    });
  }

  save();
}

function incomeSetup() {
  $("navigation").hidden = true;
  $("settingsButton").hidden = true;

  $("app").innerHTML = `
    <div class="card">

      <h2>${esc(t("incomeQuestion"))}</h2>

      <p class="muted">
        ${esc(t("incomeDescription"))}
      </p>

      <input
        id="incomeInput"
        type="number"
        min="0"
        placeholder="${esc(t("optional"))}"
        value="${data.income ?? ""}"
      >

      <button class="full"
        onclick="saveIncome(false)">

        ${esc(t("continue"))}

      </button>

      <br><br>

      <button class="full secondary"
        onclick="saveIncome(true)">

        ${esc(t("skip"))}

      </button>

    </div>
  `;
}

function saveIncome(skip) {
  const value = $("incomeInput").value.trim();

  const income = Number(value);

  if (
    !skip && value &&
    (!Number.isFinite(income) || income <= 0)
  ) {
    toast(t("invalid"));
    return;
  }

  data.income =
    skip || !value ? null : income;

  data.setup = true;

  save();
  render();
}

function navigate(next) {
  page = next;
  render();
  window.scrollTo(0, 0);
}

function displayDescription(expense) {
  return expense.translations?.[currentLanguage]
    || expense.description;
}

function transactionHTML(e) {
  return `
    <div class="entry">

      <div class="categoryIcon">
        ${icon(icons[e.category] || "category")}
      </div>

      <div class="entryInfo">

        <strong>
          ${esc(displayDescription(e))}
        </strong>

        <small>
          ${esc(t(e.category))}
          · ${esc(e.date)}
        </small>

        <small>
          ${esc(translatedPayment(e.payment))}
          ${e.time ? " · " + esc(e.time) : ""}
        </small>

        ${e.merchant
          ? `<small>${esc(e.merchant)}</small>`
          : ""
        }

      </div>

      <div class="amount">
        −${formatMoney(e.amount)}
      </div>

      <button class="iconButton"
        onclick="expenseForm('${e.id}')">

        ${icon("edit")}

      </button>

    </div>
  `;
}

function render() {
  $("settingsButton").hidden = false;
  $("navigation").hidden = false;

  const month = today().slice(0, 7);

  const list = data.expenses.filter(
    e => e.date.startsWith(month)
  );

  const spent = total(list);

  const todaySpent = total(
    list.filter(e => e.date === today())
  );

  const sorted = [...data.expenses].sort(
    (a, b) => b.date.localeCompare(a.date)
  );

  if (page === "home") {
    $("app").innerHTML = `
      <div class="card">

        <small>
          ${esc(t("monthlyExpenses"))}
        </small>

        <div class="balance">
          ${formatMoney(spent)}
        </div>

        ${data.income ? `
          <div class="progress">

            <div style="width:${
              Math.min(
                100,
                spent / data.income * 100
              )
            }%"></div>

          </div>

          <div class="row">

            <small>${esc(t("remaining"))}</small>

            <strong>
              ${formatMoney(data.income - spent)}
            </strong>

          </div>
        ` : ""}

        <p class="row">

          <small>${esc(t("today"))}</small>

          <strong>${formatMoney(todaySpent)}</strong>

        </p>

      </div>

      <div class="voiceBox">

        <img src="/vaaani.svg"
          width="31"
          alt="Vaani">

        <input
          id="voiceText"
          placeholder="${esc(t("speak"))}"
          onkeydown="
            if(event.key === 'Enter') {
              processCommand();
            }
          "
        >

        <button class="iconButton"
          onclick="processCommand()">

          ${icon("arrow_upward")}

        </button>

        <button id="mic"
          class="mic"
          onclick="recordVoice()">

          ${icon("mic")}

        </button>

      </div>

      <p class="muted" id="voiceStatus"></p>

      <button class="full"
        onclick="expenseForm()">

        ${icon("add")}
        ${esc(t("addExpense"))}

      </button>

      <br><br>

      <div class="card">

        <h3>${esc(t("categories"))}</h3>

        <div class="categoryGrid">

          ${CATEGORY_IDS.map(id => `
            <button class="category"
              onclick="expenseForm(null,'${id}')">

              <div class="categoryIcon">

                ${icon(icons[id] || "category")}

              </div>

              ${esc(t(id))}

            </button>
          `).join("")}

        </div>

      </div>

      <div class="card">

        <h3>${esc(t("recent"))}</h3>

        ${
          sorted.slice(0, 8)
            .map(transactionHTML).join("")
          || esc(t("noExpenses"))
        }

      </div>
    `;

  } else if (page === "history") {
    $("app").innerHTML = `
      <div class="card">

        <h2>${esc(t("history"))}</h2>

        ${
          sorted.map(transactionHTML).join("")
          || esc(t("noExpenses"))
        }

      </div>
    `;

  } else {
    $("app").innerHTML = `
      <div class="card">

        <h2>${esc(t("settings"))}</h2>

        <button class="full secondary"
          onclick="showLanguages()">

          ${esc(t("language"))}

        </button>

        <br><br>

        <button class="full secondary"
          onclick="incomeSetup()">

          ${esc(t("monthlyIncome"))}

        </button>

      </div>
    `;
  }

  const navItems = [
    ["home", "home"],
    ["history", "receipt_long"],
    ["settings", "settings"]
  ];

  $("navigation").innerHTML = navItems.map(
    ([id, symbol]) => `
      <button
        class="${page === id ? "active" : ""}"
        onclick="navigate('${id}')">

        ${icon(symbol)}

        ${esc(t(id))}

      </button>
    `
  ).join("");
}

function expenseForm(id = null, category = "other") {
  const e = data.expenses.find(
    item => item.id === id
  );

  modal(
    t(e ? "editExpense" : "addExpense"),

    `
      ${field(
        "description",
        "expenseDescription",
        "text",
        e ? displayDescription(e) : ""
      )}

      ${field(
        "amount",
        "expenseAmount",
        "number",
        e?.amount
      )}

      <label>${esc(t("category"))}</label>

      <select id="expenseCategory">

        ${options(
          CATEGORY_IDS,
          e?.category || category
        )}

      </select>

      <label>${esc(t("payment"))}</label>

      <select id="expensePayment">

        ${options(
          PAYMENT_IDS,
          e?.payment || "unspecified"
        )}

      </select>

      ${field(
        "date",
        "expenseDate",
        "date",
        e?.date || today()
      )}

      ${field(
        "time",
        "expenseTime",
        "time",
        e?.time
      )}

      <button class="full"
        onclick="saveExpense('${id || ""}')">

        ${esc(t("save"))}

      </button>

      ${e ? `
        <br><br>

        <button class="full danger"
          onclick="deleteExpense('${id}')">

          ${esc(t("delete"))}

        </button>
      ` : ""}
    `
  );
}

function saveExpense(id) {
  const description =
    $("expenseDescription").value.trim();

  const amount =
    Number($("expenseAmount").value);

  const date =
    $("expenseDate").value;

  if (
    !description ||
    !Number.isFinite(amount) ||
    amount < 0.01 ||
    !date ||
    date > today()
  ) {
    alert(t("invalid"));
    return;
  }

  const old = data.expenses.find(e => e.id === id);

  const expense = {
    ...old,

    id: id || uid(),

    description,

    language: currentLanguage,

    translations: {
      [currentLanguage]: description
    },

    amount: Math.round(amount * 100) / 100,

    date,

    time: $("expenseTime").value || null,

    payment: $("expensePayment").value,

    category: $("expenseCategory").value
  };

  data.expenses = data.expenses.filter(
    e => e.id !== id
  );

  data.expenses.unshift(expense);

  $("modal").close();

  if (save()) {
    toast(t("saved"));
  }

  render();
}

function deleteExpense(id) {
  if (!confirm(t("deleteConfirm"))) {
    return;
  }

  data.expenses = data.expenses.filter(
    e => e.id !== id
  );

  $("modal").close();

  save();
  render();
}

async function recordVoice() {
  if (recorder?.state === "recording") {
    recorder.stop();
    return;
  }

  const status = $("voiceStatus");
  const button = $("mic");

  let stream;

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    const formats = [
      "audio/webm;codecs=opus",
      "audio/mp4",
      "audio/webm"
    ];

    const mimeType = formats.find(
      type => MediaRecorder.isTypeSupported(type)
    );

    recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType } : {}
    );

    const active = recorder;

    const chunks = [];

    active.ondataavailable = event => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    active.onstop = async () => {
      clearTimeout(voiceTimer);

      stream.getTracks().forEach(
        track => track.stop()
      );

      button.classList.remove("recording");

      button.innerHTML = icon("mic");

      button.disabled = true;

      status.textContent = t("processing");

      try {
        const audio = new Blob(chunks, {
          type: active.mimeType
        });

        const response = await fetch("/speech", {
          method: "POST",
          headers: {
            "Content-Type": audio.type
          },
          body: audio
        });

        if (!response.ok) {
          throw new Error("Speech failed");
        }

        const result = await response.json();

        if (!result.text?.trim()) {
          throw new Error("No speech");
        }

        if ($("voiceText")) {
          $("voiceText").value = result.text;

          await processCommand();
        }

      } catch {
        status.textContent = t("aiError");
      } finally {
        button.disabled = false;
        recorder = null;
      }
    };

    active.start();

    status.textContent = t("listening");

    button.classList.add("recording");

    button.innerHTML = icon("stop");

    voiceTimer = setTimeout(() => {
      if (active.state === "recording") {
        active.stop();
      }
    }, 30000);

  } catch {
    stream?.getTracks().forEach(
      track => track.stop()
    );

    status.textContent = t("microphoneError");
  }
}

async function processCommand() {
  const input = $("voiceText");

  if (!input?.value.trim()) {
    return;
  }

  const status = $("voiceStatus");

  status.textContent = t("processing");

  try {
    const result = await requestJSON("/command", {
      text: input.value.trim(),
      language: currentLanguage,
      today: today()
    });

    if (!result.expenses?.length) {
      status.textContent =
        result.message || t("invalid");

      return;
    }

    pendingExpenses = result.expenses;

    status.textContent = "";

    modal(
      t("review"),

      `
        ${pendingExpenses.map(e => `
          <div class="entry">

            <div class="entryInfo">

              <strong>
                ${esc(e.description)}
              </strong>

              <small>
                ${esc(t(e.category))}
              </small>

              <small>
                ${esc(e.date)}
                ${e.time ? " · " + esc(e.time) : ""}
              </small>

              <small>
                ${esc(translatedPayment(e.payment))}
              </small>

              ${e.merchant
                ? `<small>${esc(e.merchant)}</small>`
                : ""
              }

            </div>

            <b>${formatMoney(e.amount)}</b>

          </div>
        `).join("")}

        <br>

        <button class="full"
          onclick="confirmVoiceExpenses()">

          ${esc(t("confirm"))}

        </button>

        <br><br>

        <button class="full secondary"
          onclick="$('modal').close()">

          ${esc(t("cancel"))}

        </button>
      `
    );

  } catch {
    status.textContent = t("aiError");
  }
}

function confirmVoiceExpenses() {
  if (!pendingExpenses.length) {
    return;
  }

  if (pendingExpenses.some(e =>
    e.date > today() ||
    !Number.isFinite(e.amount) ||
    e.amount < 0.01
  )) {
    alert(t("invalid"));
    return;
  }

  for (const expense of pendingExpenses) {
    data.expenses.unshift({
      ...expense,

      amount:
        Math.round(expense.amount * 100) / 100,

      id: uid(),

      language: currentLanguage,

      translations: {
        [currentLanguage]: expense.description
      }
    });
  }

  pendingExpenses = [];

  $("modal").close();

  if (save()) {
    toast(t("saved"));
  }

  render();
}

$("settingsButton").onclick = () => {
  navigate("settings");
};

async function initialize() {
  const savedLanguage =
    localStorage.getItem("kharcha-language");

  if (!savedLanguage) {
    showLanguages();
    return;
  }

  try {
    await loadLanguage(savedLanguage);

    await translateExistingExpenses();

    if (data.setup) {
      render();
    } else {
      incomeSetup();
    }

  } catch {
    showLanguages();
  }
}

initialize();
