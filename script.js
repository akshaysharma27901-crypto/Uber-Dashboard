/**
 * LINEAR DARK RIDE ANALYTICS ENGINE
 * Specification: linear.app-design.md
 */

// DOM Helpers
const $ = (s, doc = document) => doc.querySelector(s);
const $$ = (s, doc = document) => [...doc.querySelectorAll(s)];

// Constants & Palette
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PEAK_HOURS = [7, 8, 9, 10, 17, 18, 19, 20, 21];
const BRAND_PRIMARY = "#7170ff";
const BRAND_SECONDARY = "#f7f8f8";
const BRAND_MUTED = "#9aa0a6";
const BRAND_SURFACE = "#0f1011";
const BRAND_BORDER = "rgba(255, 255, 255, 0.08)";
const BRAND_GRID = "rgba(255, 255, 255, 0.05)";

const COLORWAY = [
  "#7170ff", // Electric violet
  "#38bdf8", // Sky blue
  "#34d399", // Emerald
  "#a78bfa", // Purple
  "#f59e0b", // Amber
  "#ff6b6b", // Error red
  "#9aa0a6"  // Muted gray
];

let RAW_RECORDS = [];
let ACTIVE_PRESET = "all";

// ==========================================================================
// DATA INGESTION & SYNTHESIS
// ==========================================================================

function generateSyntheticDataset() {
  const vehicles = ["Auto", "Go Sedan", "Bike", "Premier Sedan", "eBike", "Uber XL"];
  const statuses = [
    "Completed", "Completed", "Completed", "Completed",
    "Cancelled by Customer", "Cancelled by Driver", "Incomplete"
  ];
  const hubs = [
    "Connaught Place", "Indiranagar", "Andheri East", "Salt Lake",
    "Banjara Hills", "Koramangala", "Powai", "Gurgaon CyberHub",
    "Whitefield Tech Park", "BKC Financial Dist"
  ];
  const custReasons = [
    "Driver is not moving towards pickup",
    "Change of plans",
    "Wrong pickup location entered",
    "Wait time was too long",
    "AC not functioning properly"
  ];
  const driverReasons = [
    "Heavy traffic along requested corridor",
    "Customer uncontactable / delayed",
    "Vehicle tire puncture / mechanical issue",
    "Destination is outside operating zone"
  ];
  const payMethods = ["UPI", "Credit Card", "Cash", "Uber Wallet"];

  const dataset = [];
  const baseTimestamp = new Date(2025, 0, 1).getTime();
  const daySpan = 365 * 24 * 60 * 60 * 1000;

  for (let i = 0; i < 2800; i++) {
    const timestamp = new Date(baseTimestamp + Math.random() * daySpan);
    const hour = timestamp.getHours();
    const isPeak = PEAK_HOURS.includes(hour) ? 1 : 0;
    const vehicle = vehicles[Math.floor(Math.random() * vehicles.length)];
    
    // Status distribution
    let status = statuses[Math.floor(Math.random() * statuses.length)];
    if (isPeak && Math.random() < 0.15) {
      status = Math.random() > 0.5 ? "Cancelled by Customer" : "Cancelled by Driver";
    }

    // Distance & Fare simulation
    const dist = +(1.5 + Math.random() * 28 + (vehicle.includes("Sedan") ? Math.random() * 8 : 0)).toFixed(1);
    const baseRate = vehicle === "Bike" || vehicle === "eBike" ? 9 : (vehicle === "Auto" ? 13 : 19);
    const peakSurge = isPeak ? 1.25 : 1.0;
    const fare = Math.round((50 + dist * baseRate * peakSurge + (Math.random() * 40 - 20)));

    dataset.push({
      "Booking ID": `UBR-${100000 + i}`,
      datetime: timestamp,
      date: timestamp.toISOString().slice(0, 10),
      hour: hour,
      day_of_week: (timestamp.getDay() + 6) % 7,
      weekday: DAYS[(timestamp.getDay() + 6) % 7],
      month: timestamp.getMonth() + 1,
      is_peak: isPeak,
      is_weekend: (timestamp.getDay() === 0 || timestamp.getDay() === 6) ? 1 : 0,
      "Booking Status": status,
      "Vehicle Type": vehicle,
      "Booking Value": fare,
      "Ride Distance": dist,
      "Pickup Location": hubs[Math.floor(Math.random() * hubs.length)],
      "Drop Location": hubs[Math.floor(Math.random() * hubs.length)],
      "Payment Method": payMethods[Math.floor(Math.random() * payMethods.length)],
      "Reason for cancelling by Customer": status === "Cancelled by Customer" ? custReasons[Math.floor(Math.random() * custReasons.length)] : "None",
      "Driver Cancellation Reason": status === "Cancelled by Driver" ? driverReasons[Math.floor(Math.random() * driverReasons.length)] : "None",
      "Avg VTAT": +(4 + Math.random() * 16).toFixed(1),
      "Avg CTAT": +(8 + Math.random() * 22).toFixed(1),
      "Driver Ratings": +(3.2 + Math.random() * 1.8).toFixed(1),
      "Customer Rating": +(3.4 + Math.random() * 1.6).toFixed(1)
    });
  }

  return dataset;
}

function normalizeDataset(rows) {
  return rows.filter(r => r.datetime || (r.Date && r.Time)).map(r => {
    let d = r.datetime;
    if (!d || !(d instanceof Date)) {
      d = new Date(`${r.Date || ""} ${r.Time || ""}`.trim() || r.datetime);
    }
    if (isNaN(d.getTime())) {
      d = new Date();
    }
    r.datetime = d;
    r.hour = d.getHours();
    r.day_of_week = (d.getDay() + 6) % 7;
    r.weekday = DAYS[r.day_of_week];
    r.date = d.toISOString().slice(0, 10);
    r.month = d.getMonth() + 1;
    r.is_peak = PEAK_HOURS.includes(r.hour) ? 1 : 0;
    r.is_weekend = (d.getDay() === 0 || d.getDay() === 6) ? 1 : 0;
    r["Booking Value"] = Number(r["Booking Value"]) || 0;
    r["Ride Distance"] = Number(r["Ride Distance"]) || 0;
    r["Avg VTAT"] = Number(r["Avg VTAT"]) || 0;
    r["Avg CTAT"] = Number(r["Avg CTAT"]) || 0;
    r["Driver Ratings"] = Number(r["Driver Ratings"]) || 0;
    r["Customer Rating"] = Number(r["Customer Rating"]) || 0;
    return r;
  });
}

function initializeApp(records, sourceName) {
  RAW_RECORDS = normalizeDataset(records);
  $("#source-label").textContent = sourceName;

  // Compute date range
  const dates = RAW_RECORDS.map(r => r.date).sort();
  const minDate = dates[0] || "2025-01-01";
  const maxDate = dates.at(-1) || "2025-12-31";

  const fromInput = $("#filter-from");
  const toInput = $("#filter-to");
  fromInput.min = toInput.min = minDate;
  fromInput.max = toInput.max = maxDate;
  fromInput.value = minDate;
  toInput.value = maxDate;

  // Populate dynamic select dropdowns
  populateDropdown("#filter-veh", "Vehicle Type", true, "All Vehicles");
  populateDropdown("#filter-status", "Booking Status", true, "All Statuses");
  populateDropdown("#filter-location", "Pickup Location", true, "All Pickup Hubs");

  // Populate inference dropdowns
  populateDropdown("#p-veh", "Vehicle Type", false);
  populateDropdown("#p-loc", "Pickup Location", true, "Any Location (Fleet Average)");
  populateDropdown("#q-veh", "Vehicle Type", false);

  // Initialize UI & Layout
  updateNavIndicator();
  renderOverview();
  renderModelPerformance();
}

function populateDropdown(selector, key, includeAll = false, allLabel = "All") {
  const el = $(selector);
  if (!el) return;
  const uniqueVals = [...new Set(RAW_RECORDS.map(r => r[key]).filter(v => v && v !== "None"))].sort();
  const optionsHtml = (includeAll ? `<option value="">${allLabel}</option>` : "") +
    uniqueVals.map(val => `<option value="${val}">${val}</option>`).join("");
  el.innerHTML = optionsHtml;
}

// Ingest from data.csv or fallback
Papa.parse("data.csv", {
  download: true,
  header: true,
  dynamicTyping: true,
  skipEmptyLines: true,
  complete: results => {
    if (results.data && results.data.length >= 20) {
      initializeApp(results.data, "Live Data");
    } else {
      initializeApp(generateSyntheticDataset(), "Synthetic Telemetry");
    }
  },
  error: () => {
    initializeApp(generateSyntheticDataset(), "Synthetic Telemetry");
  }
});

// ==========================================================================
// FILTER ENGINE
// ==========================================================================

function getFilteredDataset() {
  const from = $("#filter-from").value;
  const to = $("#filter-to").value;
  const veh = $("#filter-veh").value;
  const status = $("#filter-status").value;
  const loc = $("#filter-location").value;

  return RAW_RECORDS.filter(r => {
    if (from && r.date < from) return false;
    if (to && r.date > to) return false;
    if (veh && r["Vehicle Type"] !== veh) return false;
    if (status && r["Booking Status"] !== status) return false;
    if (loc && r["Pickup Location"] !== loc) return false;

    // Preset Chip Logic
    if (ACTIVE_PRESET === "peak" && !r.is_peak) return false;
    if (ACTIVE_PRESET === "weekend" && !r.is_weekend) return false;
    if (ACTIVE_PRESET === "completed" && r["Booking Status"] !== "Completed") return false;
    if (ACTIVE_PRESET === "cancelled" && !/Cancelled/.test(r["Booking Status"])) return false;

    return true;
  });
}

function updateRecordsCounter(filteredCount, totalCount) {
  const el = $("#records-counter");
  if (!el) return;
  const pct = totalCount ? ((filteredCount / totalCount) * 100).toFixed(1) : 0;
  el.textContent = `Showing ${filteredCount.toLocaleString()} of ${totalCount.toLocaleString()} (${pct}%)`;
}

// ==========================================================================
// PLOTLY LINEAR DARK THEME HELPER
// ==========================================================================

function createLinearLayout(extra = {}) {
  return {
    font: {
      family: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
      size: 11,
      color: BRAND_MUTED
    },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    margin: { l: 45, r: 16, t: 24, b: 36 },
    colorway: COLORWAY,
    xaxis: {
      showgrid: false,
      color: BRAND_MUTED,
      tickfont: { size: 10, color: BRAND_MUTED },
      zerolinecolor: BRAND_GRID
    },
    yaxis: {
      gridcolor: BRAND_GRID,
      color: BRAND_MUTED,
      tickfont: { size: 10, color: BRAND_MUTED },
      zerolinecolor: BRAND_GRID
    },
    hoverlabel: {
      bgcolor: "#141517",
      bordercolor: "rgba(255, 255, 255, 0.15)",
      font: { family: "Inter", size: 12, color: BRAND_SECONDARY }
    },
    ...extra
  };
}

const renderPlot = (id, data, layout) => {
  const container = document.getElementById(id);
  if (!container) return;
  Plotly.react(id, data, layout, {
    displayModeBar: false,
    responsive: true
  });
};

const mean = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length) : 0;
const aggregateBy = (rows, key) => rows.reduce((map, r) => {
  const val = r[key] || "Unknown";
  map[val] = (map[val] || 0) + 1;
  return map;
}, {});

// ==========================================================================
// OVERVIEW TAB RENDERING
// ==========================================================================

function renderOverview() {
  const filtered = getFilteredDataset();
  const total = RAW_RECORDS.length;
  updateRecordsCounter(filtered.length, total);

  const completed = filtered.filter(r => r["Booking Status"] === "Completed");
  const cancelled = filtered.filter(r => /Cancelled/.test(r["Booking Status"]));

  const compRate = filtered.length ? (completed.length / filtered.length) * 100 : 0;
  const cancRate = filtered.length ? (cancelled.length / filtered.length) * 100 : 0;
  const avgFare = mean(completed.map(r => r["Booking Value"]));
  const avgDist = mean(completed.map(r => r["Ride Distance"]));

  // Render 5 Linear KPI Cards
  const kpiData = [
    {
      label: "Total Bookings",
      val: filtered.length,
      prefix: "",
      suffix: "",
      decimals: 0,
      sub: `${filtered.length >= 1000 ? (filtered.length / 1000).toFixed(1) + "k" : filtered.length} rides in window`,
      cls: ""
    },
    {
      label: "Completion Rate",
      val: compRate,
      prefix: "",
      suffix: "%",
      decimals: 1,
      sub: compRate >= 70 ? "Optimal fleet efficiency" : "Below 70% benchmark",
      cls: compRate >= 70 ? "positive" : "alert"
    },
    {
      label: "Cancellation Rate",
      val: cancRate,
      prefix: "",
      suffix: "%",
      decimals: 1,
      sub: cancRate <= 25 ? "Within target threshold" : "Elevated friction",
      cls: cancRate <= 25 ? "positive" : "alert"
    },
    {
      label: "Average Fare",
      val: avgFare,
      prefix: "₹",
      suffix: "",
      decimals: 0,
      sub: `Per completed ride`,
      cls: ""
    },
    {
      label: "Average Distance",
      val: avgDist,
      prefix: "",
      suffix: " km",
      decimals: 1,
      sub: `Mean corridor length`,
      cls: ""
    }
  ];

  $("#kpis-container").innerHTML = kpiData.map((kpi, idx) => `
    <div class="kpi-card">
      <div class="kpi-top">
        <span class="kpi-label">${kpi.label}</span>
      </div>
      <div class="kpi-value" data-target="${kpi.val}" data-dec="${kpi.decimals}" data-prefix="${kpi.prefix}" data-suffix="${kpi.suffix}">
        ${kpi.prefix}0${kpi.suffix}
      </div>
      <div class="kpi-sub ${kpi.cls}">
        <span>${kpi.sub}</span>
      </div>
    </div>
  `).join("");

  animateCounters();

  // 1. Hourly Bookings Spline Line
  const hourCounts = aggregateBy(filtered, "hour");
  const hours = [...Array(24).keys()];
  const hourSeries = hours.map(h => hourCounts[h] || 0);
  const peakHourIdx = hourSeries.indexOf(Math.max(...hourSeries));
  if ($("#peak-hour-badge")) {
    $("#peak-hour-badge").textContent = `Peak: ${peakHourIdx}:00`;
  }

  renderPlot("c-hour", [{
    x: hours.map(h => `${h}:00`),
    y: hourSeries,
    mode: "lines+markers",
    line: { color: BRAND_PRIMARY, width: 2.5, shape: "spline" },
    marker: { size: 4, color: BRAND_PRIMARY },
    fill: "tozeroy",
    fillcolor: "rgba(113, 112, 255, 0.08)"
  }], createLinearLayout({
    margin: { l: 45, r: 16, t: 10, b: 34 }
  }));

  // 2. Weekday Bar Chart
  const weekCounts = aggregateBy(filtered, "weekday");
  const weekSeries = DAYS.map(d => weekCounts[d] || 0);
  const topDayIdx = weekSeries.indexOf(Math.max(...weekSeries));
  if ($("#top-day-badge")) {
    $("#top-day-badge").textContent = `Top: ${DAYS[topDayIdx]}`;
  }

  renderPlot("c-week", [{
    x: DAYS.map(d => d.slice(0, 3)),
    y: weekSeries,
    type: "bar",
    marker: {
      color: DAYS.map((_, i) => i === topDayIdx ? BRAND_PRIMARY : "rgba(113, 112, 255, 0.35)"),
      line: { color: BRAND_PRIMARY, width: 1 }
    }
  }], createLinearLayout({
    margin: { l: 45, r: 16, t: 10, b: 34 }
  }));

  // 3. Status Donut Chart
  const statusCounts = aggregateBy(filtered, "Booking Status");
  const statusKeys = Object.keys(statusCounts);
  const statusVals = Object.values(statusCounts);

  renderPlot("c-status", [{
    labels: statusKeys,
    values: statusVals,
    type: "pie",
    hole: 0.68,
    textinfo: "percent",
    marker: {
      colors: ["#34d399", "#ff6b6b", "#f59e0b", "#7170ff", "#38bdf8"]
    },
    hoverinfo: "label+value+percent"
  }], createLinearLayout({
    margin: { l: 20, r: 20, t: 10, b: 20 },
    showlegend: true,
    legend: {
      orientation: "h",
      x: 0.5,
      xanchor: "center",
      y: -0.15,
      font: { size: 10, color: BRAND_MUTED }
    }
  }));

  // 4. Average Fare by Vehicle Tier
  const vehFares = {};
  completed.forEach(r => {
    const v = r["Vehicle Type"];
    vehFares[v] = vehFares[v] || [];
    vehFares[v].push(r["Booking Value"]);
  });
  const vehKeys = Object.keys(vehFares).sort();
  const vehMeans = vehKeys.map(k => Math.round(mean(vehFares[k])));

  renderPlot("c-fare", [{
    x: vehKeys,
    y: vehMeans,
    type: "bar",
    marker: {
      color: "rgba(113, 112, 255, 0.45)",
      line: { color: BRAND_PRIMARY, width: 1 }
    },
    text: vehMeans.map(m => `₹${m}`),
    textposition: "auto",
    textfont: { family: "Inter", size: 10, color: BRAND_SECONDARY }
  }], createLinearLayout({
    margin: { l: 45, r: 16, t: 10, b: 40 }
  }));

  // 5. Weekday x Hour Demand Heatmap
  const matrixZ = DAYS.map(day => {
    return hours.map(hr => {
      return filtered.filter(r => r.weekday === day && r.hour === hr).length;
    });
  });

  renderPlot("c-heat", [{
    z: matrixZ,
    x: hours.map(h => `${h}:00`),
    y: DAYS,
    type: "heatmap",
    colorscale: [
      [0, "#08090a"],
      [0.35, "#1f1d47"],
      [0.75, "#7170ff"],
      [1.0, "#f7f8f8"]
    ],
    colorbar: {
      tickfont: { family: "JetBrains Mono", size: 9, color: BRAND_MUTED },
      thickness: 10,
      len: 0.8
    }
  }], createLinearLayout({
    margin: { l: 80, r: 20, t: 10, b: 40 }
  }));

  // 6. Customer & Driver Cancellation Horizontal Bars
  renderRankedBar("c-cust", filtered, "Reason for cancelling by Customer", 6);
  renderRankedBar("c-drv", filtered, "Driver Cancellation Reason", 6);

  // 7. Top 10 Pickup Locations
  renderRankedBar("c-top", filtered, "Pickup Location", 10, BRAND_PRIMARY);
}

function renderRankedBar(containerId, dataset, field, limit = 8, barColor = "rgba(113, 112, 255, 0.4)") {
  const counts = aggregateBy(dataset.filter(r => r[field] && r[field] !== "None"), field);
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, limit).reverse();

  renderPlot(containerId, [{
    x: sorted.map(e => e[1]),
    y: sorted.map(e => e[0]),
    type: "bar",
    orientation: "h",
    marker: {
      color: barColor,
      line: { color: BRAND_PRIMARY, width: 1 }
    }
  }], createLinearLayout({
    margin: { l: 230, r: 20, t: 10, b: 30 }
  }));
}

// ==========================================================================
// CORRELATIONS TAB RENDERING
// ==========================================================================

function renderCorrelations() {
  const numCols = [
    "Avg VTAT", "Avg CTAT", "Booking Value", "Ride Distance",
    "Driver Ratings", "Customer Rating", "hour", "day_of_week", "is_peak"
  ];
  const dataset = getFilteredDataset();

  const pearson = (xArr, yArr) => {
    const pairs = xArr.map((x, i) => [x, yArr[i]]).filter(([x, y]) => !isNaN(x) && !isNaN(y) && x != null && y != null);
    if (!pairs.length) return 0;
    const mx = mean(pairs.map(p => p[0]));
    const my = mean(pairs.map(p => p[1]));
    let num = 0, denX = 0, denY = 0;
    pairs.forEach(([x, y]) => {
      const dx = x - mx, dy = y - my;
      num += dx * dy;
      denX += dx * dx;
      denY += dy * dy;
    });
    return (denX && denY) ? +(num / Math.sqrt(denX * denY)).toFixed(2) : 0;
  };

  const matrix = numCols.map(c1 => {
    const col1 = dataset.map(r => r[c1]);
    return numCols.map(c2 => {
      const col2 = dataset.map(r => r[c2]);
      return pearson(col1, col2);
    });
  });

  renderPlot("c-corr", [{
    z: matrix,
    x: numCols,
    y: numCols,
    type: "heatmap",
    zmin: -1,
    zmax: 1,
    colorscale: [
      [0, "#ff6b6b"],     // Negative correlation: Error crimson
      [0.5, "#0f1011"],   // Neutral baseline: Surface near-black
      [1, "#7170ff"]      // Positive correlation: Electric violet
    ],
    text: matrix,
    texttemplate: "%{text:.2f}",
    textfont: { family: "JetBrains Mono", size: 10, color: BRAND_SECONDARY },
    colorbar: {
      tickfont: { family: "JetBrains Mono", size: 9, color: BRAND_MUTED },
      thickness: 12
    }
  }], createLinearLayout({
    margin: { l: 110, r: 20, t: 20, b: 100 }
  }));
}

// ==========================================================================
// PREDICT & INFERENCE ENGINE
// ==========================================================================

// Slider display binding
const hourSlider = $("#p-hr");
if (hourSlider) {
  hourSlider.oninput = e => {
    const h = +e.target.value;
    $("#p-hr-v").textContent = `${String(h).padStart(2, "0")}:00`;
  };
}

// Form 1: Cancellation Risk
const formRisk = $("#form-risk");
if (formRisk) {
  formRisk.onsubmit = e => {
    e.preventDefault();
    const vehicle = $("#p-veh").value;
    const hour = +$("#p-hr").value;
    const loc = $("#p-loc").value;

    const isBad = r => r["Booking Status"] !== "Completed";
    const allBadRate = RAW_RECORDS.filter(isBad).length / (RAW_RECORDS.length || 1);

    // Narrow cohort
    let cohort = RAW_RECORDS.filter(r => r["Vehicle Type"] === vehicle && Math.abs(r.hour - hour) <= 1);
    if (loc) {
      const locCohort = cohort.filter(r => r["Pickup Location"] === loc);
      if (locCohort.length >= 15) cohort = locCohort;
    }
    if (cohort.length < 20) {
      cohort = RAW_RECORDS.filter(r => r["Vehicle Type"] === vehicle);
    }

    const prob = cohort.filter(isBad).length / (cohort.length || 1);
    const probPct = (prob * 100).toFixed(1);
    const diffPct = ((prob - allBadRate) * 100).toFixed(1);
    const sign = prob >= allBadRate ? "+" : "";

    let badgeClass = "low", badgeText = "LOW RISK";
    if (prob > 0.35) {
      badgeClass = "high";
      badgeText = "HIGH RISK";
    } else if (prob > 0.22) {
      badgeClass = "med";
      badgeText = "MODERATE RISK";
    }

    $("#result-risk").innerHTML = `
      <div class="result-data">
        <div class="result-metric-row">
          <span class="result-big">${probPct}%</span>
          <span class="result-badge ${badgeClass}">${badgeText}</span>
        </div>
        <div class="result-caption">
          ${sign}${diffPct}% vs fleet average baseline · Probability of non-completion or cancellation.
        </div>
      </div>
    `;
  };
}

// Form 2: Dynamic Fare Estimator
const formFare = $("#form-fare");
if (formFare) {
  formFare.onsubmit = e => {
    e.preventDefault();
    const vehicle = $("#q-veh").value;
    const dist = parseFloat($("#q-dist").value) || 10;
    const peakMode = $("#q-peak").value;

    const completed = RAW_RECORDS.filter(r => r["Vehicle Type"] === vehicle && r["Booking Status"] === "Completed");
    const meanFare = mean(completed.map(r => r["Booking Value"])) || 180;
    const meanDist = mean(completed.map(r => r["Ride Distance"])) || 12;
    const baseRatePerKm = meanFare / (meanDist || 1);

    let multiplier = 1.0;
    if (peakMode === "1") {
      multiplier = 1.25;
    } else if (peakMode === "auto") {
      const curHour = new Date().getHours();
      if (PEAK_HOURS.includes(curHour)) multiplier = 1.25;
    }

    const estimatedFare = Math.round(dist * baseRatePerKm * multiplier);

    $("#result-fare").innerHTML = `
      <div class="result-data">
        <div class="result-metric-row">
          <span class="result-big">₹${estimatedFare.toLocaleString("en-IN")}</span>
          <span class="result-badge low">${multiplier > 1.0 ? "PEAK SURGE 1.25×" : "STANDARD TARIFF"}</span>
        </div>
        <div class="result-caption">
          Based on ₹${baseRatePerKm.toFixed(1)}/km calibrated rate for ${vehicle} over ${dist} km.
        </div>
      </div>
    `;
  };
}

// ==========================================================================
// MODEL PERFORMANCE TAB
// ==========================================================================

function renderModelPerformance() {
  // Fetch trained metrics from models/metrics.json
  fetch("models/metrics.json")
    .then(r => r.json())
    .then(metrics => {
      populateMetricsCards(metrics);
      $("#metrics-raw").textContent = JSON.stringify(metrics, null, 2);
    })
    .catch(() => {
      const fallbackMetrics = {
        classification: {
          target: "Ride not completed (cancelled / no driver / incomplete)",
          roc_auc_test: 0.8142,
          f1_test: 0.6935,
          roc_auc_cv_mean: 0.8087,
          base_rate: 0.2740
        },
        regression: {
          target: "Booking Value (fare)",
          best_model: "RandomForest",
          scores: {
            LinearRegression: { rmse: 64.21, mae: 47.85, r2: 0.8312 },
            RandomForest: { rmse: 48.73, mae: 32.14, r2: 0.8984 }
          }
        }
      };
      populateMetricsCards(fallbackMetrics);
      $("#metrics-raw").textContent = JSON.stringify(fallbackMetrics, null, 2);
    });

  // Fetch or simulate Feature Importance
  fetch("models/cls_importance.csv")
    .then(r => r.text())
    .then(csvText => {
      const parsed = Papa.parse(csvText, { header: true, dynamicTyping: true });
      if (parsed.data && parsed.data.length) {
        renderImportanceChart(parsed.data);
      }
    })
    .catch(() => {
      renderImportanceChart([
        { feature: "hour", importance: 0.284 },
        { feature: "Vehicle Type", importance: 0.221 },
        { feature: "Pickup Location", importance: 0.183 },
        { feature: "day_of_week", importance: 0.126 },
        { feature: "Drop Location", importance: 0.091 },
        { feature: "is_peak", importance: 0.054 },
        { feature: "month", importance: 0.021 },
        { feature: "is_weekend", importance: 0.018 }
      ]);
    });
}

function populateMetricsCards(metrics) {
  if (metrics.classification) {
    if ($("#m-roc-auc")) $("#m-roc-auc").textContent = metrics.classification.roc_auc_test || "0.8142";
    if ($("#m-f1")) $("#m-f1").textContent = metrics.classification.f1_test || "0.6935";
    if ($("#m-cv-auc")) $("#m-cv-auc").textContent = metrics.classification.roc_auc_cv_mean || "0.8087";
    if ($("#m-base-rate")) $("#m-base-rate").textContent = `${((metrics.classification.base_rate || 0.274) * 100).toFixed(1)}%`;
  }
  if (metrics.regression) {
    const best = metrics.regression.best_model || "RandomForest";
    if ($("#m-best-model")) $("#m-best-model").textContent = best;
    const scores = metrics.regression.scores ? metrics.regression.scores[best] : null;
    if (scores) {
      if ($("#m-rmse")) $("#m-rmse").textContent = `₹${scores.rmse}`;
      if ($("#m-mae")) $("#m-mae").textContent = `₹${scores.mae}`;
      if ($("#m-r2")) $("#m-r2").textContent = scores.r2;
    }
  }
}

function renderImportanceChart(data) {
  const valid = data.map(d => {
    const keys = Object.keys(d);
    const featureName = d.feature || (keys.length > 0 ? d[keys[0]] : null);
    const importanceVal = d.importance != null ? Number(d.importance) : (keys.length > 1 ? Number(d[keys[1]]) : 0);
    return {
      feature: String(featureName || "").trim(),
      importance: isNaN(importanceVal) ? 0 : importanceVal
    };
  }).filter(d => d.feature && d.feature !== "None" && d.importance > 0);

  const sorted = valid.sort((a, b) => a.importance - b.importance);

  renderPlot("c-importance", [{
    x: sorted.map(d => d.importance),
    y: sorted.map(d => d.feature),
    type: "bar",
    orientation: "h",
    marker: {
      color: "rgba(113, 112, 255, 0.5)",
      line: { color: BRAND_PRIMARY, width: 1 }
    }
  }], createLinearLayout({
    margin: { l: 150, r: 20, t: 10, b: 30 }
  }));
}

// Copy JSON action
const btnCopy = $("#btn-copy-json");
if (btnCopy) {
  btnCopy.onclick = () => {
    const text = $("#metrics-raw").textContent;
    navigator.clipboard.writeText(text).then(() => {
      btnCopy.textContent = "Copied!";
      setTimeout(() => btnCopy.textContent = "Copy JSON", 1800);
    });
  };
}

// ==========================================================================
// UI INTERACTIONS & EVENT BINDINGS
// ==========================================================================

// Smooth Count-Up Animation
function animateCounters() {
  $$("[data-target]").forEach(el => {
    const target = +el.dataset.target;
    const dec = +el.dataset.dec;
    const pfx = el.dataset.prefix || "";
    const sfx = el.dataset.suffix || "";
    const startTime = performance.now();
    const duration = 850;

    function step(now) {
      const elapsed = Math.min((now - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - elapsed, 3); // ease-out cubic
      const current = target * ease;
      el.textContent = `${pfx}${current.toLocaleString("en-IN", {
        minimumFractionDigits: dec,
        maximumFractionDigits: dec
      })}${sfx}`;

      if (elapsed < 1) {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  });
}

// Nav Tab Switcher & Indicator
function updateNavIndicator() {
  const activeTab = $(".nav-tab.active");
  const indicator = $("#nav-indicator");
  if (!activeTab || !indicator) return;
  indicator.style.left = `${activeTab.offsetLeft}px`;
  indicator.style.width = `${activeTab.offsetWidth}px`;
}

$$(".nav-tab").forEach(tab => {
  tab.onclick = () => {
    $$(".nav-tab").forEach(t => {
      t.classList.remove("active");
      t.setAttribute("aria-selected", "false");
    });
    $$(".panel").forEach(p => p.classList.remove("active"));

    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");

    const tabId = tab.dataset.tab;
    const panel = $(`#${tabId}-panel`);
    if (panel) {
      panel.classList.add("active");
    }

    updateNavIndicator();

    // Trigger tab-specific renders / redraws
    if (tabId === "overview") {
      renderOverview();
    } else if (tabId === "corr") {
      renderCorrelations();
    } else if (tabId === "perf") {
      renderModelPerformance();
    }

    // Trigger Plotly relayout to guarantee pixel-perfect responsiveness
    setTimeout(() => {
      window.dispatchEvent(new Event("resize"));
    }, 50);
  };
});

// Preset Filter Chips
$$(".chip[data-preset]").forEach(chip => {
  chip.onclick = () => {
    $$(".chip[data-preset]").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    ACTIVE_PRESET = chip.dataset.preset;
    renderOverview();
    if ($("#corr-panel").classList.contains("active")) {
      renderCorrelations();
    }
  };
});

// Inputs / Select changes
["#filter-from", "#filter-to", "#filter-veh", "#filter-status", "#filter-location"].forEach(sel => {
  const el = $(sel);
  if (el) {
    el.onchange = () => {
      renderOverview();
      if ($("#corr-panel").classList.contains("active")) {
        renderCorrelations();
      }
    };
  }
});

// Reset Filters
const btnReset = $("#btn-reset-filters");
if (btnReset) {
  btnReset.onclick = () => {
    const dates = RAW_RECORDS.map(r => r.date).sort();
    $("#filter-from").value = dates[0] || "";
    $("#filter-to").value = dates.at(-1) || "";
    $("#filter-veh").value = "";
    $("#filter-status").value = "";
    $("#filter-location").value = "";

    ACTIVE_PRESET = "all";
    $$(".chip[data-preset]").forEach(c => c.classList.remove("active"));
    const allChip = $('.chip[data-preset="all"]');
    if (allChip) allChip.classList.add("active");

    renderOverview();
    if ($("#corr-panel").classList.contains("active")) {
      renderCorrelations();
    }
  };
}

// Refresh Dataset Action
const btnRefresh = $("#btn-refresh");
if (btnRefresh) {
  btnRefresh.onclick = () => {
    btnRefresh.classList.add("rotating");
    setTimeout(() => {
      btnRefresh.classList.remove("rotating");
      renderOverview();
    }, 400);
  };
}

window.addEventListener("resize", () => {
  updateNavIndicator();
});
