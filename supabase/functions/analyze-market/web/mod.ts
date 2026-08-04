export interface AnalyzeMarketWebOptions {
  title?: string;
  apiPath?: string;
}

export function shouldServeWeb(req: Request): boolean {
  if (req.method !== "GET") return false;

  const url = new URL(req.url);
  return url.searchParams.get("view") === "web";
}

export function webResponse(
  corsHeaders: Record<string, string>,
  options: AnalyzeMarketWebOptions = {},
): Response {
  return new Response(renderAnalyzeMarketWeb(options), {
    status: 200,
    headers: {
      ...corsHeaders,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export function renderAnalyzeMarketWeb(
  options: AnalyzeMarketWebOptions = {},
): string {
  const title = escapeHtml(options.title ?? "Analyze Market");
  const apiPath = escapeHtml(options.apiPath ?? ".");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f5f7fa;
      --panel: #ffffff;
      --ink: #182230;
      --muted: #657386;
      --line: #d9e1eb;
      --field: #fbfcfe;
      --accent: #096b72;
      --buy: #127047;
      --wait: #886100;
      --avoid: #a43b3b;
      --shadow: 0 16px 38px rgba(23, 36, 52, 0.12);
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      min-height: 100vh;
      background: var(--bg);
      color: var(--ink);
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      letter-spacing: 0;
    }

    main {
      width: min(1160px, calc(100% - 32px));
      margin: 0 auto;
      padding: 26px 0;
    }

    header {
      display: flex;
      justify-content: space-between;
      gap: 18px;
      align-items: end;
      margin-bottom: 18px;
    }

    h1 {
      margin: 0 0 6px;
      font-size: clamp(28px, 4vw, 42px);
      line-height: 1.05;
      letter-spacing: 0;
    }

    h2 {
      margin: 0 0 10px;
      font-size: 16px;
      letter-spacing: 0;
    }

    .muted {
      color: var(--muted);
      font-size: 14px;
      line-height: 1.5;
    }

    .layout {
      display: grid;
      grid-template-columns: 360px minmax(0, 1fr);
      gap: 18px;
      align-items: start;
    }

    form, .panel {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      box-shadow: var(--shadow);
    }

    form {
      padding: 18px;
      display: grid;
      gap: 13px;
      position: sticky;
      top: 18px;
    }

    label {
      display: grid;
      gap: 6px;
      color: var(--muted);
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
    }

    input, select {
      width: 100%;
      min-height: 42px;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--field);
      color: var(--ink);
      font: inherit;
      padding: 10px 11px;
    }

    button {
      min-height: 44px;
      border: 0;
      border-radius: 6px;
      background: var(--accent);
      color: #fff;
      font: inherit;
      font-weight: 850;
      cursor: pointer;
    }

    button:disabled {
      opacity: 0.65;
      cursor: wait;
    }

    .panel {
      padding: 18px;
    }

    .empty {
      min-height: 420px;
      display: grid;
      place-items: center;
      text-align: center;
      color: var(--muted);
      padding: 30px;
    }

    .report {
      display: grid;
      gap: 14px;
    }

    .topline {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      justify-content: space-between;
    }

    .symbol {
      font-size: 30px;
      font-weight: 900;
      line-height: 1.1;
    }

    .badge {
      display: inline-grid;
      place-items: center;
      min-height: 30px;
      padding: 0 11px;
      border-radius: 999px;
      background: var(--wait);
      color: #fff;
      font-size: 12px;
      font-weight: 900;
    }

    .badge.buy { background: var(--buy); }
    .badge.avoid { background: var(--avoid); }

    .metrics {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
    }

    .metric {
      min-height: 78px;
      padding: 12px;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: #f0f4f8;
    }

    .metric span {
      display: block;
      color: var(--muted);
      font-size: 12px;
      font-weight: 800;
      margin-bottom: 8px;
    }

    .metric strong {
      display: block;
      font-size: 19px;
      line-height: 1.15;
      overflow-wrap: anywhere;
    }

    .cols {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }

    ul {
      margin: 0;
      padding-left: 18px;
      color: var(--muted);
      line-height: 1.55;
    }

    pre {
      overflow: auto;
      max-height: 360px;
      margin: 0;
      padding: 13px;
      border-radius: 8px;
      background: #101820;
      color: #d7e4ee;
      font-size: 12px;
    }

    .error {
      border-color: #efb3b3;
      background: #fff7f7;
      color: #8f2020;
    }

    @media (max-width: 880px) {
      main { width: min(100% - 20px, 660px); padding: 16px 0; }
      header { display: block; }
      .layout, .cols, .metrics { grid-template-columns: 1fr; }
      form { position: static; }
    }
  </style>
</head>
<body>
  <main>
    <header>
      <div>
        <h1>${title}</h1>
        <div class="muted">Submit analysis input and review the generated capital decision report.</div>
      </div>
      <div class="muted" id="status">Ready</div>
    </header>

    <div class="layout">
      <form id="form">
        <label>Symbol
          <input name="symbol" value="RELIANCE" autocomplete="off" required />
        </label>
        <label>Exchange
          <select name="exchange">
            <option>NSE</option>
            <option>BSE</option>
            <option>NASDAQ</option>
            <option>NYSE</option>
            <option>YAHOO</option>
          </select>
        </label>
        <label>Capital
          <input name="capital" type="number" min="1000" max="1000000" step="100" value="10000" required />
        </label>
        <label>Trading Style
          <select name="tradingStyle">
            <option>INTRADAY</option>
            <option>SCALP</option>
            <option>SWING</option>
            <option>POSITIONAL</option>
          </select>
        </label>
        <label>Maximum Holding Minutes
          <input name="maximumHoldingMinutes" type="number" min="1" max="525600" step="1" value="5" required />
        </label>
        <label>Risk Profile
          <select name="riskProfile">
            <option>CONTROLLED</option>
            <option>CONSERVATIVE</option>
            <option>AGGRESSIVE</option>
          </select>
        </label>
        <label>News Count
          <input name="newsCount" type="number" min="0" max="20" step="1" value="5" required />
        </label>
        <button id="submit" type="submit">Analyze</button>
      </form>

      <section class="panel" id="report">
        <div class="empty">Run an analysis to generate the report.</div>
      </section>
    </div>
  </main>

  <script>
    const apiPath = "${apiPath}";
    const form = document.getElementById("form");
    const report = document.getElementById("report");
    const statusEl = document.getElementById("status");
    const submit = document.getElementById("submit");

    const valueText = (value) => value === null || value === undefined || value === "" ? "N/A" : String(value);
    const escapeText = (value) => valueText(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
    const money = (value) => Number.isFinite(Number(value))
      ? Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })
      : "N/A";
    const percent = (value) => Number.isFinite(Number(value)) ? Number(value).toFixed(2) + "%" : "N/A";
    const list = (items, map) => Array.isArray(items) && items.length
      ? "<ul>" + items.map((item) => "<li>" + escapeText(map ? map(item) : item) + "</li>").join("") + "</ul>"
      : "<div class='muted'>None reported.</div>";

    function render(payload) {
      const data = payload.data || {};
      const analysis = data.analysis || {};
      const capital = analysis.capitalDecision || {};
      const timing = analysis.tradeTiming || {};
      const market = data.market || {};
      const quote = market.quote || {};
      const signals = market.derivedSignals || {};
      const decision = capital.decision || "WAIT";
      const badge = decision === "BUY" ? "buy" : decision === "AVOID" ? "avoid" : "";

      report.className = "panel report";
      report.innerHTML =
        "<div class='topline'>" +
          "<div><div class='symbol'>" + escapeText(analysis.symbol || data.request?.symbol) + "</div>" +
          "<div class='muted'>" + escapeText(analysis.outlook) + " outlook, " +
          escapeText(analysis.confidence) + " confidence, " + escapeText(analysis.horizon) + " horizon</div></div>" +
          "<div class='badge " + badge + "'>" + escapeText(decision) + "</div>" +
        "</div>" +
        "<div class='metrics'>" +
          "<div class='metric'><span>Latest Price</span><strong>" + money(signals.latestPrice ?? quote.price) + "</strong></div>" +
          "<div class='metric'><span>Allocation</span><strong>" + money(capital.allocationAmount) + "</strong></div>" +
          "<div class='metric'><span>Quantity</span><strong>" + escapeText(capital.quantity) + "</strong></div>" +
          "<div class='metric'><span>Reward/Risk</span><strong>" + escapeText(capital.rewardRiskRatio) + "</strong></div>" +
        "</div>" +
        "<section class='panel'><h2>Summary</h2><div class='muted'>" + escapeText(analysis.summary) + "</div></section>" +
        "<div class='cols'>" +
          "<section class='panel'><h2>Capital Decision</h2><div class='metrics'>" +
            "<div class='metric'><span>Entry</span><strong>" + money(capital.entryPrice) + "</strong></div>" +
            "<div class='metric'><span>Stop</span><strong>" + money(capital.stopLoss) + "</strong></div>" +
            "<div class='metric'><span>Target</span><strong>" + money(capital.targetPrice) + "</strong></div>" +
            "<div class='metric'><span>Cash Left</span><strong>" + money(capital.cashRemaining) + "</strong></div>" +
          "</div><p class='muted'>" + escapeText(capital.decisionReason) + "</p>" +
          list(capital.rejectionReasons) + "</section>" +
          "<section class='panel'><h2>Trade Timing</h2><div class='metrics'>" +
            "<div class='metric'><span>Decision</span><strong>" + escapeText(timing.timingDecision) + "</strong></div>" +
            "<div class='metric'><span>Max Minutes</span><strong>" + escapeText(timing.recommendedMaximumMinutes) + "</strong></div>" +
          "</div><p class='muted'>" + escapeText(timing.reasoning) + "</p><p class='muted'>" +
          escapeText(timing.entryTrigger) + "</p></section>" +
        "</div>" +
        "<div class='cols'>" +
          "<section class='panel'><h2>Supporting Factors</h2>" +
          list(analysis.supportingFactors, (item) => item.factor + ': ' + item.evidence) + "</section>" +
          "<section class='panel'><h2>Opposing Factors</h2>" +
          list(analysis.opposingFactors, (item) => item.factor + ': ' + item.evidence) + "</section>" +
        "</div>" +
        "<div class='cols'>" +
          "<section class='panel'><h2>Risks</h2>" + list(analysis.risks) + "</section>" +
          "<section class='panel'><h2>Signals</h2><ul>" +
            "<li>Short momentum: " + escapeText(signals.shortMomentum) + "</li>" +
            "<li>Latest return: " + percent(signals.latestReturnPercent) + "</li>" +
            "<li>3 candle return: " + percent(signals.return3CandlesPercent) + "</li>" +
            "<li>5 candle return: " + percent(signals.return5CandlesPercent) + "</li>" +
            "<li>Volume ratio 20: " + escapeText(signals.volumeRatio20) + "</li>" +
          "</ul></section>" +
        "</div>" +
        "<section class='panel'><h2>Raw JSON</h2><pre>" +
        escapeText(JSON.stringify(payload, null, 2)) + "</pre></section>";
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      submit.disabled = true;
      statusEl.textContent = "Analyzing...";
      report.className = "panel";
      report.innerHTML = "<div class='empty'>Fetching market data and generating analysis...</div>";

      const formData = new FormData(form);
      const body = {
        symbol: formData.get("symbol"),
        exchange: formData.get("exchange"),
        capital: Number(formData.get("capital")),
        tradingStyle: formData.get("tradingStyle"),
        maximumHoldingMinutes: Number(formData.get("maximumHoldingMinutes")),
        riskProfile: formData.get("riskProfile"),
        objective: "BEST_RISK_ADJUSTED_OPPORTUNITY",
        newsCount: Number(formData.get("newsCount")),
      };

      try {
        const response = await fetch(apiPath, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const payload = await response.json();
        if (!response.ok || payload.success !== true) throw payload;
        render(payload);
        statusEl.textContent = "Report generated";
      } catch (error) {
        report.className = "panel error";
        report.innerHTML = "<h2>Request Failed</h2><pre>" +
          escapeText(JSON.stringify(error, null, 2)) + "</pre>";
        statusEl.textContent = "Failed";
      } finally {
        submit.disabled = false;
      }
    });
  </script>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[char] ?? char)
  );
}
