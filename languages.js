const LANGUAGES = [
  ["en", "English", "English"],
  ["bho", "भोजपुरी", "Bhojpuri"],
  ["as", "অসমীয়া", "Assamese"],
  ["bn", "বাংলা", "Bengali"],
  ["brx", "बड़ो", "Bodo"],
  ["doi", "डोगरी", "Dogri"],
  ["gu", "ગુજરાતી", "Gujarati"],
  ["hi", "हिन्दी", "Hindi"],
  ["kn", "ಕನ್ನಡ", "Kannada"],
  ["ks", "کٲشُر", "Kashmiri"],
  ["kok", "कोंकणी", "Konkani"],
  ["mai", "मैथिली", "Maithili"],
  ["ml", "മലയാളം", "Malayalam"],
  ["mni", "ꯃꯤꯇꯩꯂꯣꯟ", "Manipuri"],
  ["mr", "मराठी", "Marathi"],
  ["ne", "नेपाली", "Nepali"],
  ["or", "ଓଡ଼ିଆ", "Odia"],
  ["pa", "ਪੰਜਾਬੀ", "Punjabi"],
  ["sa", "संस्कृतम्", "Sanskrit"],
  ["sat", "ᱥᱟᱱᱛᱟᱲᱤ", "Santali"],
  ["sd", "سنڌي", "Sindhi"],
  ["ta", "தமிழ்", "Tamil"],
  ["te", "తెలుగు", "Telugu"],
  ["ur", "اردو", "Urdu"]
];

const ENGLISH = {
  continue: "Continue",
  incomeQuestion: "What is your monthly income?",
  incomeDescription: "This is optional. You can skip it.",
  optional: "Optional · You can skip",
  skip: "Skip for now",
  save: "Save",
  cancel: "Cancel",
  delete: "Delete",
  edit: "Edit",
  close: "Close",
  confirm: "Confirm",
  home: "Home",
  history: "History",
  settings: "Settings",
  language: "Language",
  expenses: "Expenses",
  income: "Income",
  monthlyIncome: "Monthly income",
  monthlyExpenses: "Monthly expenses",
  remaining: "Remaining balance",
  today: "Today",
  week: "This week",
  month: "This month",
  amount: "Amount",
  date: "Date",
  time: "Time",
  description: "Description",
  category: "Category",
  categories: "Categories",
  payment: "Payment method",
  addExpense: "Add expense",
  editExpense: "Edit expense",
  recent: "Recent transactions",
  noExpenses: "No expenses recorded yet",
  speak: "Speak to Vaani or type here",
  listening: "Vaani is listening",
  processing: "Understanding your command",
  stop: "Stop recording",
  saved: "Saved successfully",
  invalid: "Please enter valid details",
  microphoneError: "Microphone unavailable or permission denied",
  aiError: "AI service unavailable. Please try again",
  deleteConfirm: "Do you want to delete this record?",
  languageError: "Translation is unavailable. Please try again.",
  review: "Review the detected expenses",
  retry: "Try again",
  food: "Food and dining",
  groceries: "Groceries",
  transport: "Transport",
  fuel: "Fuel",
  shopping: "Shopping",
  clothing: "Clothing",
  electronics: "Electronics",
  electricity: "Electricity",
  water: "Water",
  gas: "Gas",
  mobile: "Mobile recharge",
  internet: "Internet",
  rent: "Rent",
  health: "Healthcare",
  medicine: "Medicine",
  education: "Education",
  fitness: "Fitness",
  entertainment: "Entertainment",
  travel: "Travel",
  subscriptions: "Subscriptions",
  insurance: "Insurance",
  emi: "Loan instalment",
  personal: "Personal care",
  family: "Family",
  gifts: "Gifts",
  donations: "Donations",
  pets: "Pets",
  maintenance: "Maintenance",
  business: "Business",
  agriculture: "Agriculture",
  household: "Household",
  other: "Other",
  cash: "Cash",
  card: "Credit card",
  debit: "Debit card",
  bank: "Bank transfer",
  wallet: "Wallet",
  unspecified: "Not specified",

  lend: "Lend money",
  borrow: "Borrow money",
  ledger: "Money owed",
  receivable: "Money to receive",
  payable: "Money to pay",
  interest: "Interest",
  principal: "Principal amount",
  outstanding: "Outstanding amount",
  repayment: "Repayment",
  dailyInterest: "Daily interest",
  monthlyInterest: "Monthly interest",
  dailyAccount: "Daily account",
  quantity: "Quantity",
  rate: "Rate",
  unit: "Unit",
  completed: "Completed",
  pending: "Pending",
  skipped: "Skipped",
  advance: "Advance payment",
  bills: "Bills",
  roomRent: "Room rent",
  tenantName: "Tenant name",
  roomNumber: "Room number",
  propertyName: "Property name",
  monthlyRent: "Monthly rent",
  deposit: "Security deposit",
  documents: "Documents",
  upload: "Add documents",
  notes: "Notes",
  meterReading: "Meter reading",
  electricityBill: "Electricity bill",
  dueDate: "Payment due date",
  reminder: "Reminder",
  paid: "Paid",
  unpaid: "Unpaid",
  analytics: "Spending analysis",
  savings: "Savings",
  report: "Report"
};

const CATEGORY_IDS = [
  "food", "groceries", "transport", "fuel",
  "shopping", "clothing", "electronics",
  "electricity", "water", "gas", "mobile",
  "internet", "rent", "health", "medicine",
  "education", "fitness", "entertainment",
  "travel", "subscriptions", "insurance",
  "emi", "personal", "family", "gifts",
  "donations", "pets", "maintenance",
  "business", "agriculture", "household",
  "other"
];

const PAYMENT_IDS = [
  "unspecified", "cash", "UPI",
  "Google Pay", "PhonePe", "Paytm",
  "BHIM", "Amazon Pay", "card",
  "debit", "bank", "wallet", "other"
];

let currentLanguage =
  localStorage.getItem("kharcha-language") || "en";

let dictionary = { ...ENGLISH };

function t(key) {
  return dictionary[key] ?? key;
}

async function requestJSON(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Request failed");
  }

  return result;
}

async function loadLanguage(code) {
  if (!LANGUAGES.some(row => row[0] === code)) {
    throw new Error("Unsupported language");
  }

  const cacheKey = "kharcha-translation-v2-" + code;

  let translations = {};

  if (code === "en") {
    translations = { ...ENGLISH };
  } else {
    const cached = localStorage.getItem(cacheKey);

    if (cached) {
      try {
        translations = JSON.parse(cached);
      } catch {
        translations = {};
      }
    }

    const missing = Object.keys(ENGLISH).filter(
      key => !translations[key]
    );

    for (let i = 0; i < missing.length; i += 35) {
      const keys = missing.slice(i, i + 35);

      const source = Object.fromEntries(
        keys.map(key => [key, ENGLISH[key]])
      );

      const result = await requestJSON("/translate", {
        language: code,
        source
      });

      for (const key of keys) {
        if (
          typeof result[key] !== "string" ||
          !result[key].trim()
        ) {
          throw new Error("Incomplete translation");
        }

        translations[key] = result[key];
      }

      localStorage.setItem(
        cacheKey,
        JSON.stringify(translations)
      );
    }
  }

  dictionary = translations;
  currentLanguage = code;

  localStorage.setItem("kharcha-language", code);

  document.documentElement.lang = code;

  document.documentElement.dir =
    ["ur", "ks", "sd"].includes(code)
      ? "rtl"
      : "ltr";
}

function formatMoney(amount) {
  try {
    return new Intl.NumberFormat(
      currentLanguage + "-IN",
      {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
      }
    ).format(amount);
  } catch {
    return "₹" + Number(amount).toFixed(2);
  }
}

function translatedPayment(id) {
  return dictionary[id] || id;
}
