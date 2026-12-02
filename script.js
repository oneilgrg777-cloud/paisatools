"use strict";

function calculateLoan(amount, annualRate, months) {
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(annualRate) || annualRate < 0 || !Number.isSafeInteger(months) || months <= 0) {
    throw new Error("Enter a loan amount greater than zero, a non-negative interest rate, and a whole number of months greater than zero.");
  }
  const rate = annualRate / 1200;
  // This form avoids overflowing the compound growth factor on long loans.
  const emi = rate === 0 ? amount / months : amount * rate / -Math.expm1(-months * Math.log1p(rate));
  const total = emi * months;
  const interest = Math.max(0, total - amount);
  if (![emi, total, interest].every(Number.isFinite)) throw new Error("These values are too large to calculate. Please enter smaller values.");
  return { emi, interest, total };
}

// Remaining balance after payments, without evaluating large compound powers.
function loanBalance(amount, annualRate, months, paid) {
  if (paid <= 0) return amount;
  if (paid >= months) return 0;
  const rate = annualRate / 1200;
  if (rate === 0) return amount * (months - paid) / months;
  const log = Math.log1p(rate);
  return amount * (-Math.expm1(-(months - paid) * log)) / (-Math.expm1(-months * log));
}

function calculateSip(amount, annualRate, years) {
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(annualRate) || annualRate < 0 || !Number.isSafeInteger(years) || years <= 0 || !Number.isSafeInteger(years * 12)) {
    throw new Error("Enter a monthly investment greater than zero, a non-negative return, and a whole number of years greater than zero.");
  }
  const months = years * 12;
  const rate = annualRate / 1200;
  const invested = amount * months;
  const future = rate === 0 ? invested : amount * Math.expm1(months * Math.log1p(rate)) / rate;
  const returns = Math.max(0, future - invested);
  if (![invested, future, returns].every(Number.isFinite)) throw new Error("These values are too large to calculate. Please enter smaller values.");
  return { invested, returns, future };
}

function calculateFixedDeposit(amount, annualRate, years, frequency) {
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(annualRate) || annualRate < 0 || !Number.isFinite(years) || years <= 0 || ![1, 2, 4, 12].includes(frequency)) {
    throw new Error("Enter a deposit greater than zero, a non-negative interest rate, a duration greater than zero, and a valid compounding frequency.");
  }
  const growth = Math.expm1(years * frequency * Math.log1p(annualRate / (100 * frequency)));
  const interest = amount * growth;
  const maturity = amount + interest;
  if (![interest, maturity].every(Number.isFinite)) throw new Error("These values are too large to calculate. Please enter smaller values.");
  return { interest, maturity };
}

function calculateSavings(initial, monthly, annualRate, years) {
  if (!Number.isFinite(initial) || initial < 0 || !Number.isFinite(monthly) || monthly < 0 || !Number.isFinite(annualRate) || annualRate < 0 || !Number.isSafeInteger(years) || years <= 0 || !Number.isSafeInteger(years * 12)) {
    throw new Error("Enter non-negative savings and interest values, and a whole number of years greater than zero.");
  }
  const months = years * 12;
  const rate = annualRate / 1200;
  const contributions = initial + monthly * months;
  let interest = 0;
  if (rate !== 0 && (initial !== 0 || monthly !== 0)) {
    const growth = Math.expm1(months * Math.log1p(rate));
    const finalValue = initial * (1 + growth) + monthly * (growth / rate);
    interest = Math.max(0, finalValue - contributions);
  }
  const finalAmount = contributions + interest;
  if (![contributions, interest, finalAmount].every(Number.isFinite)) throw new Error("These values are too large to calculate. Please enter smaller values.");
  return { contributions, interest, finalAmount };
}

function calculateCompound(principal, annualRate, years, frequency) {
  if (!Number.isFinite(principal) || principal <= 0 || !Number.isFinite(annualRate) || annualRate < 0 || !Number.isInteger(years) || years < 1 || years > 100 || ![1, 2, 4, 12].includes(frequency)) {
    throw new Error("Enter a principal greater than zero, a non-negative rate, a whole number of years from 1 to 100, and a valid frequency.");
  }
  const growth = [];
  for (let year = 1; year <= years; year++) {
    const interest = principal * Math.expm1(year * frequency * Math.log1p(annualRate / (100 * frequency)));
    const value = principal + interest;
    if (!Number.isFinite(interest) || !Number.isFinite(value)) throw new Error("These values are too large to calculate. Please enter smaller values.");
    growth.push({ year, interest, value });
  }
  const last = growth[growth.length - 1];
  return { interest: last.interest, finalValue: last.value, growth };
}

function calculateShare(buy, sell, quantity, buyBroker, sellBroker, buySebon, sellSebon, dp, taxRate) {
  const percentages = [buyBroker, sellBroker, buySebon, sellSebon, taxRate];
  if (!Number.isFinite(buy) || buy <= 0 || !Number.isFinite(sell) || sell < 0 || !Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isFinite(dp) || dp < 0 || percentages.some(value => !Number.isFinite(value) || value < 0 || value > 100) || sellBroker + sellSebon >= 100) {
    throw new Error("Enter a positive buy price and whole share count, non-negative prices and charges, rates from 0 to 100%, and combined selling fees below 100%.");
  }
  const grossBuy = buy * quantity, grossSell = sell * quantity;
  const buyCommission = grossBuy * buyBroker / 100, buyFee = grossBuy * buySebon / 100;
  const sellCommission = grossSell * sellBroker / 100, sellFee = grossSell * sellSebon / 100;
  const buyTotal = grossBuy + buyCommission + buyFee;
  const beforeTax = grossSell - sellCommission - sellFee - dp;
  const tax = Math.max(0, beforeTax - buyTotal) * taxRate / 100;
  const netSell = beforeTax - tax, profit = netSell - buyTotal;
  const returnPercent = profit / buyTotal * 100;
  const breakEven = (buyTotal + dp) / (quantity * (1 - (sellBroker + sellSebon) / 100));
  const result = { grossBuy, grossSell, buyCommission, buyFee, sellCommission, sellFee, buyTotal, dp, tax, netSell, profit, returnPercent, breakEven };
  if (!Object.values(result).every(Number.isFinite)) throw new Error("These values are too large to calculate. Please enter smaller values.");
  return result;
}

function calculateBudget(income, expenses) {
  if (!Number.isFinite(income) || income < 0 || !Array.isArray(expenses) || expenses.length !== 9 || expenses.some(value => !Number.isFinite(value) || value < 0)) {
    throw new Error("Enter a non-negative amount for income and every expense. Use zero where needed.");
  }
  const totalExpenses = expenses.reduce((sum, value) => sum + value, 0);
  const balance = income - totalExpenses;
  const annual = balance * 12;
  const savingsRate = income === 0 ? null : balance / income * 100;
  const needs = income * 0.5, wants = income * 0.3, goal = income * 0.2;
  if (![totalExpenses, balance, annual, needs, wants, goal].every(Number.isFinite) || (savingsRate !== null && !Number.isFinite(savingsRate))) throw new Error("These values are too large to calculate. Please enter smaller values.");
  return { totalExpenses, balance, annual, savingsRate, needs, wants, goal };
}

if (typeof document !== "undefined") {
  const form = document.getElementById("emi-form");
  const error = document.getElementById("error");
  const outputs = ["emi", "principal", "interest", "total"];
  const format = value => `\u0930\u0941 ${new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)}`;
  const clearResults = () => outputs.forEach(id => { document.getElementById(id).textContent = format(0); });
  const chart = document.getElementById("emi-chart");
  const chartLabel = document.getElementById("emi-chart-label");
  const chartKey = document.getElementById("emi-chart-key");
  let loanDetails = null;
  const pages = { monthly: 0, yearly: 0 };
  const clearDetails = () => {
    loanDetails = null; chart.style.removeProperty("--principal-share");
    chart.setAttribute("aria-label", "Calculate to see the principal and interest shares");
    chartLabel.textContent = "Calculate to see breakdown"; chartKey.textContent = "Your repayment shares will appear here.";
    ["monthly", "yearly"].forEach(kind => {
      const body = document.getElementById("emi-" + kind); body.replaceChildren();
      const row = body.insertRow(), cell = row.insertCell(); cell.colSpan = 5;
      cell.textContent = "Calculate to see your " + (kind === "monthly" ? "monthly schedule." : "yearly breakdown.");
      document.getElementById("emi-" + kind + "-more").hidden = true; pages[kind] = 0;
    });
  };
  const appendRows = kind => {
    const { amount, rate, months, result } = loanDetails;
    const yearly = kind === "yearly", count = yearly ? Math.ceil(months / 12) : months;
    const body = document.getElementById("emi-" + kind), end = Math.min(count, pages[kind] + (yearly ? 20 : 120));
    const fragment = document.createDocumentFragment();
    for (let i = pages[kind]; i < end; i++) {
      const start = yearly ? i * 12 : i, finish = yearly ? Math.min(months, (i + 1) * 12) : i + 1;
      const opening = loanBalance(amount, rate, months, start), balance = loanBalance(amount, rate, months, finish);
      const principal = Math.max(0, opening - balance), payment = result.emi * (finish - start);
      const interest = Math.max(0, payment - principal), row = document.createElement("tr");
      [i + 1, format(principal), format(interest), format(payment), format(balance)].forEach(value => {
        const cell = document.createElement("td"); cell.textContent = value; row.append(cell);
      });
      fragment.append(row);
    }
    body.append(fragment); pages[kind] = end; document.getElementById("emi-" + kind + "-more").hidden = end >= count;
  };
  ["monthly", "yearly"].forEach(kind => document.getElementById("emi-" + kind + "-more").addEventListener("click", () => appendRows(kind)));
  const showDetails = (amount, rate, months, result) => {
    clearDetails(); loanDetails = { amount, rate, months, result };
    const share = amount / result.total * 100;
    chart.style.setProperty("--principal-share", share + "%"); chartLabel.textContent = share.toFixed(1) + "% principal";
    chartKey.textContent = "Principal: " + format(amount) + " (" + share.toFixed(1) + "%) | Interest: " + format(result.interest) + " (" + (100 - share).toFixed(1) + "%)";
    chart.setAttribute("aria-label", chartKey.textContent);
    ["monthly", "yearly"].forEach(kind => { document.getElementById("emi-" + kind).replaceChildren(); appendRows(kind); });
  };
  const durationUnit = document.getElementById("duration-unit");
  const duration = document.getElementById("duration");
  // Duration ranges are always expressed in whole months, regardless of the displayed unit.
  const sliderPairs = ["amount", "rate", "duration"].map(id => [document.getElementById(id), document.getElementById(id + "-slider")]);
  const syncSlider = (field, slider) => {
    if (field.value === "") return;
    let value = Number(field.value);
    if (field === duration && durationUnit.value === "years") value *= 12;
    if (!Number.isFinite(value) || value < Number(slider.min)) return;
    const step = Number(slider.step);
    const nearest = Math.round((value - Number(slider.min)) / step) * step + Number(slider.min);
    if (nearest > Number(slider.max)) slider.max = nearest;
    slider.value = nearest;
  };
  sliderPairs.forEach(([field, slider]) => {
    field.addEventListener("input", () => syncSlider(field, slider));
    slider.addEventListener("input", () => {
      const value = Number(slider.value);
      field.value = field === duration && durationUnit.value === "years"
        ? Number((value / 12).toFixed(10)) : value;
    });
  });
  let previousUnit = durationUnit.value;
  durationUnit.addEventListener("change", () => {
    if (duration.value !== "") {
      const value = Number(duration.value);
      if (Number.isFinite(value)) {
        const converted = previousUnit === "months" ? value / 12 : value * 12;
        duration.value = previousUnit === "years" && Math.abs(converted - Math.round(converted)) < 1e-8
          ? Math.round(converted) : Number(converted.toFixed(10));
      }
    }
    previousUnit = durationUnit.value;
    duration.min = previousUnit === "years" ? 0 : 1;
    syncSlider(duration, document.getElementById("duration-slider"));
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const fields = ["amount", "rate", "duration"].map(id => document.getElementById(id));
    try {
      if (fields.some(field => field.value.trim() === "" || !field.validity.valid)) throw new Error("Enter a loan amount greater than zero, a non-negative interest rate, and a whole number of months greater than zero.");
      const [amount, rate, durationValue] = fields.map(field => Number(field.value));
      const rawMonths = durationValue * (durationUnit.value === "years" ? 12 : 1);
      const months = Math.abs(rawMonths - Math.round(rawMonths)) < 1e-8 ? Math.round(rawMonths) : rawMonths;
      const result = calculateLoan(amount, rate, months);
      document.getElementById("emi").textContent = format(result.emi);
      document.getElementById("principal").textContent = format(amount);
      document.getElementById("interest").textContent = format(result.interest);
      document.getElementById("total").textContent = format(result.total);
      showDetails(amount, rate, months, result);
      error.textContent = "";
    } catch (err) {
      clearResults(); clearDetails();
      error.textContent = err.message;
    }
  });
  form.addEventListener("reset", () => {
    error.textContent = ""; clearResults(); clearDetails();
    setTimeout(() => {
      previousUnit = "months"; duration.min = 1;
      const slider = document.getElementById("duration-slider");
      slider.min = 1; slider.max = 360; slider.step = 1;
      sliderPairs.forEach(([field, range]) => { range.value = range.min; });
    }, 0);
  });
  const sipForm = document.getElementById("sip-form");
  const sipError = document.getElementById("sip-error");
  const sipOutputs = ["sip-future", "sip-invested", "sip-returns"];
  const clearSip = () => sipOutputs.forEach(id => { document.getElementById(id).textContent = format(0); });
  sipForm.addEventListener("submit", event => {
    event.preventDefault();
    const fields = ["sip-amount", "sip-rate", "sip-years"].map(id => document.getElementById(id));
    try {
      if (fields.some(field => field.value.trim() === "" || !field.validity.valid)) throw new Error("Enter a monthly investment greater than zero, a non-negative return, and a whole number of years greater than zero.");
      const result = calculateSip(...fields.map(field => Number(field.value)));
      document.getElementById("sip-future").textContent = format(result.future);
      document.getElementById("sip-invested").textContent = format(result.invested);
      document.getElementById("sip-returns").textContent = format(result.returns);
      sipError.textContent = "";
    } catch (err) {
      clearSip();
      sipError.textContent = err.message;
    }
  });
  sipForm.addEventListener("reset", () => { sipError.textContent = ""; clearSip(); });
  const fdForm = document.getElementById("fd-form");
  const fdError = document.getElementById("fd-error");
  const clearFd = () => ["fd-maturity", "fd-principal", "fd-interest"].forEach(id => { document.getElementById(id).textContent = format(0); });
  fdForm.addEventListener("submit", event => {
    event.preventDefault();
    const fields = ["fd-amount", "fd-rate", "fd-years", "fd-frequency"].map(id => document.getElementById(id));
    try {
      if (fields.some(field => field.value.trim() === "" || !field.validity.valid)) throw new Error("Enter a deposit greater than zero, a non-negative interest rate, a duration greater than zero, and a valid compounding frequency.");
      const [amount, rate, years, frequency] = fields.map(field => Number(field.value));
      const result = calculateFixedDeposit(amount, rate, years, frequency);
      document.getElementById("fd-principal").textContent = format(amount);
      document.getElementById("fd-interest").textContent = format(result.interest);
      document.getElementById("fd-maturity").textContent = format(result.maturity);
      fdError.textContent = "";
    } catch (err) {
      clearFd();
      fdError.textContent = err.message;
    }
  });
  fdForm.addEventListener("reset", () => { fdError.textContent = ""; clearFd(); });
  const savingsForm = document.getElementById("savings-form");
  const savingsError = document.getElementById("savings-error");
  const clearSavings = () => ["savings-final", "savings-contributions", "savings-interest"].forEach(id => { document.getElementById(id).textContent = format(0); });
  savingsForm.addEventListener("submit", event => {
    event.preventDefault();
    const fields = ["savings-initial", "savings-monthly", "savings-rate", "savings-years"].map(id => document.getElementById(id));
    try {
      if (fields.some(field => field.value.trim() === "" || !field.validity.valid)) throw new Error("Enter non-negative savings and interest values, and a whole number of years greater than zero.");
      const result = calculateSavings(...fields.map(field => Number(field.value)));
      document.getElementById("savings-final").textContent = format(result.finalAmount);
      document.getElementById("savings-contributions").textContent = format(result.contributions);
      document.getElementById("savings-interest").textContent = format(result.interest);
      savingsError.textContent = "";
    } catch (err) {
      clearSavings();
      savingsError.textContent = err.message;
    }
  });
  savingsForm.addEventListener("reset", () => { savingsError.textContent = ""; clearSavings(); });
  const compoundForm = document.getElementById("compound-form");
  const compoundError = document.getElementById("compound-error");
  const growthBody = document.getElementById("compound-growth");
  const clearCompound = () => {
    ["compound-final", "compound-original", "compound-interest"].forEach(id => { document.getElementById(id).textContent = format(0); });
    growthBody.replaceChildren();
    const row = growthBody.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 3;
    cell.textContent = "Calculate to see your annual breakdown.";
  };
  compoundForm.addEventListener("submit", event => {
    event.preventDefault();
    const fields = ["compound-principal", "compound-rate", "compound-years", "compound-frequency"].map(id => document.getElementById(id));
    try {
      if (fields.some(field => field.value.trim() === "" || !field.validity.valid)) throw new Error("Enter a principal greater than zero, a non-negative rate, a whole number of years from 1 to 100, and a valid frequency.");
      const [principal, rate, years, frequency] = fields.map(field => Number(field.value));
      const result = calculateCompound(principal, rate, years, frequency);
      document.getElementById("compound-final").textContent = format(result.finalValue);
      document.getElementById("compound-original").textContent = format(principal);
      document.getElementById("compound-interest").textContent = format(result.interest);
      growthBody.replaceChildren();
      result.growth.forEach(item => {
        const row = growthBody.insertRow();
        [item.year, format(item.interest), format(item.value)].forEach(value => { row.insertCell().textContent = value; });
      });
      compoundError.textContent = "";
    } catch (err) {
      clearCompound();
      compoundError.textContent = err.message;
    }
  });
  compoundForm.addEventListener("reset", () => { compoundError.textContent = ""; clearCompound(); });
  const shareForm = document.getElementById("share-form");
  const shareError = document.getElementById("share-error");
  const shareMap = { "share-gross-buy": "grossBuy", "share-gross-sell": "grossSell", "share-buy-commission": "buyCommission", "share-buy-fee": "buyFee", "share-sell-commission": "sellCommission", "share-sell-fee": "sellFee", "share-buy-total": "buyTotal", "share-dp-result": "dp", "share-tax-result": "tax", "share-net-sell": "netSell", "share-profit": "profit", "share-break-even": "breakEven" };
  const clearShare = () => { Object.keys(shareMap).forEach(id => { document.getElementById(id).textContent = format(0); }); document.getElementById("share-return").textContent = "0.00%"; };
  shareForm.addEventListener("submit", event => {
    event.preventDefault();
    const fields = ["share-buy", "share-sell", "share-quantity", "share-buy-broker", "share-sell-broker", "share-sebon-buy", "share-sebon-sell", "share-dp", "share-tax"].map(id => document.getElementById(id));
    try {
      if (fields.some(field => field.value.trim() === "" || !field.validity.valid)) throw new Error("Complete every field with valid values; enter zero when a charge does not apply.");
      const result = calculateShare(...fields.map(field => Number(field.value)));
      Object.entries(shareMap).forEach(([id, key]) => { document.getElementById(id).textContent = format(result[key]); });
      document.getElementById("share-return").textContent = result.returnPercent.toFixed(2) + "%";
      shareError.textContent = "";
    } catch (err) {
      clearShare();
      shareError.textContent = err.message;
    }
  });
  shareForm.addEventListener("reset", () => { shareError.textContent = ""; clearShare(); });
  const budgetForm = document.getElementById("budget-form");
  const budgetError = document.getElementById("budget-error");
  const budgetChart = document.getElementById("budget-chart");
  const budgetCategories = [["housing", "Housing"], ["food", "Food"], ["transportation", "Transportation"], ["healthcare", "Healthcare"], ["education", "Education"], ["family", "Family expenses"], ["entertainment", "Entertainment"], ["loans", "Loan payments"], ["other", "Other expenses"]];
  const clearBudget = () => {
    ["budget-balance", "budget-expenses", "budget-annual"].forEach(id => { document.getElementById(id).textContent = format(0); });
    ["budget-rate", "budget-needs", "budget-wants", "budget-goal"].forEach(id => { document.getElementById(id).textContent = "\u2014"; });
    budgetChart.replaceChildren();
    const message = document.createElement("p"); message.textContent = "Calculate to see your expense breakdown."; budgetChart.append(message);
  };
  budgetForm.addEventListener("submit", event => {
    event.preventDefault();
    const fields = [document.getElementById("budget-income"), ...budgetCategories.map(([id]) => document.getElementById("budget-" + id))];
    try {
      if (fields.some(field => field.value.trim() === "" || !field.validity.valid)) throw new Error("Enter a non-negative amount for income and every expense. Use zero where needed.");
      const [income, ...expenses] = fields.map(field => Number(field.value));
      const result = calculateBudget(income, expenses);
      document.getElementById("budget-balance").textContent = format(result.balance);
      document.getElementById("budget-expenses").textContent = format(result.totalExpenses);
      document.getElementById("budget-annual").textContent = format(result.annual);
      document.getElementById("budget-rate").textContent = result.savingsRate === null ? "Not available (zero income)" : result.savingsRate.toFixed(2) + "%";
      document.getElementById("budget-needs").textContent = format(result.needs);
      document.getElementById("budget-wants").textContent = format(result.wants);
      document.getElementById("budget-goal").textContent = format(result.goal);
      budgetChart.replaceChildren();
      budgetCategories.forEach(([, label], i) => {
        const percent = result.totalExpenses === 0 ? 0 : expenses[i] / result.totalExpenses * 100;
        const row = document.createElement("div"); row.className = "budget-chart-row";
        const name = document.createElement("span"); name.textContent = label;
        const track = document.createElement("div"); track.className = "budget-bar-track"; track.setAttribute("aria-hidden", "true");
        const bar = document.createElement("div"); bar.className = "budget-bar"; bar.style.width = percent + "%"; track.append(bar);
        const value = document.createElement("span"); value.className = "budget-chart-value"; value.textContent = format(expenses[i]) + " (" + percent.toFixed(1) + "%)";
        row.append(name, track, value); budgetChart.append(row);
      });
      budgetError.textContent = "";
    } catch (err) {
      clearBudget(); budgetError.textContent = err.message;
    }
  });
  budgetForm.addEventListener("reset", () => { budgetError.textContent = ""; clearBudget(); });
}
if (typeof module !== "undefined") module.exports = { calculateLoan, loanBalance, calculateSip, calculateFixedDeposit, calculateSavings, calculateCompound, calculateShare, calculateBudget };

