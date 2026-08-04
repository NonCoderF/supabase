# Analyze Market Web Package

This package renders a browser UI for the `analyze-market` Edge Function.

It does not change the JSON API by itself. To serve the UI from
`analyze-market`, import the package in `../index.ts` and add a GET branch:

```ts
import {
  shouldServeWeb,
  webResponse,
} from "./web/mod.ts";

// Inside serve(...)
if (shouldServeWeb(req)) {
  return webResponse(corsHeaders, {
    apiPath: ".",
  });
}
```

Then open:

```text
/functions/v1/analyze-market?view=web
```

The form submits the same POST body shape used by the API:

```json
{
  "symbol": "RELIANCE",
  "exchange": "NSE",
  "capital": 10000,
  "tradingStyle": "INTRADAY",
  "maximumHoldingMinutes": 5,
  "riskProfile": "CONTROLLED",
  "objective": "BEST_RISK_ADJUSTED_OPPORTUNITY",
  "newsCount": 5
}
```
