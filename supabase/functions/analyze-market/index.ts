import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const OPENAI_MODEL = Deno.env.get("OPENAI_MODEL") ?? "gpt-5-mini";
const MARKET_FUNCTION_URL =
  Deno.env.get("MARKET_FUNCTION_URL") ??
    "https://jmyqvrvrguhfujgombqe.supabase.co/functions/v1/market";
const MARKET_FUNCTION_ANON_KEY = Deno.env.get("MARKET_FUNCTION_ANON_KEY");

const MINIMUM_CAPITAL = 1_000;
const MAXIMUM_CAPITAL = 1_000_000;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

type Exchange = "NSE" | "BSE" | "NASDAQ" | "NYSE" | "YAHOO";
type TradingStyle = "SCALP" | "INTRADAY" | "SWING" | "POSITIONAL";
type RiskProfile = "CONSERVATIVE" | "CONTROLLED" | "AGGRESSIVE";
type TradingObjective = "BEST_RISK_ADJUSTED_OPPORTUNITY";
type Outlook = "BULLISH" | "NEUTRAL" | "BEARISH";
type AnalysisHorizon = "INTRADAY" | "SHORT_TERM" | "MEDIUM_TERM";
type CapitalAction = "BUY" | "WAIT" | "NO_TRADE" | "AVOID";
type TimingDecision = "ENTER_NOW" | "WAIT_FOR_TRIGGER" | "NO_VALID_SETUP";
type DataQuality = "HIGH" | "MEDIUM" | "LOW";
type ShortMomentum = "POSITIVE" | "NEGATIVE" | "MIXED" | "INSUFFICIENT_DATA";

interface AnalyzeMarketInput {
  symbol?: unknown;
  exchange?: unknown;
  capital?: unknown;
  tradingStyle?: unknown;
  maximumHoldingMinutes?: unknown;
  riskProfile?: unknown;
  objective?: unknown;
  newsCount?: unknown;
}

interface NormalizedRequest {
  symbol: string;
  exchange: Exchange;
  capital: number;
  tradingStyle: TradingStyle;
  maximumHoldingMinutes: number;
  riskProfile: RiskProfile;
  objective: TradingObjective;
  newsCount: number;
  interval: string;
  range: string;
}

interface MarketResponse {
  success?: boolean;
  data?: {
    request?: Record<string, unknown>;
    company?: Record<string, unknown>;
    quote?: Record<string, unknown>;
    candles?: unknown[];
    corporateActions?: Record<string, unknown>;
    news?: unknown[];
  };
  metadata?: Record<string, unknown>;
  error?: unknown;
}

interface CompactCandle {
  timestamp: string | null;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  adjustedClose: number | null;
  volume: number | null;
}

interface CompactNews {
  title: string;
  publisher: string | null;
  publishedAt: string | null;
  relatedTickers: string[];
  url: string | null;
}

interface DerivedSignals {
  candleCount: number;
  latestPrice: number | null;
  previousPrice: number | null;
  latestReturnPercent: number | null;
  return3CandlesPercent: number | null;
  return5CandlesPercent: number | null;
  averageVolume5: number | null;
  averageVolume20: number | null;
  latestVolume: number | null;
  volumeRatio20: number | null;
  averageRangePercent5: number | null;
  averageRangePercent20: number | null;
  consecutiveGreenCandles: number;
  consecutiveRedCandles: number;
  recentHigh20: number | null;
  recentLow20: number | null;
  distanceFromRecentHighPercent: number | null;
  distanceFromRecentLowPercent: number | null;
  shortMomentum: ShortMomentum;
}

interface EvidencePayload {
  generatedAt: string;
  request: {
    symbol: string;
    exchange: Exchange;
    capital: number;
    tradingStyle: TradingStyle;
    maximumHoldingMinutes: number;
    riskProfile: RiskProfile;
    objective: TradingObjective;
    interval: string;
    range: string;
  };
  company: Record<string, unknown> | null;
  quote: Record<string, unknown> | null;
  recentCandles: CompactCandle[];
  recentNews: CompactNews[];
  derivedSignals: DerivedSignals;
  corporateActions: Record<string, unknown> | null;
  metadata: {
    source: unknown;
    candleCount: number;
    newsCount: number;
    warnings: unknown[];
  };
}

interface AnalysisFactor {
  factor: string;
  evidence: string;
  importance: number;
}

interface CapitalDecision {
  availableCapital: number;
  decision: CapitalAction;
  allocationAmount: number;
  allocationPercent: number;
  cashRemaining: number;
  quantity: number;
  entryPrice: number | null;
  stopLoss: number | null;
  targetPrice: number | null;
  maximumPlannedLoss: number;
  expectedProfitAtTarget: number;
  rewardRiskRatio: number | null;
  decisionReason: string;
  rejectionReasons: string[];
}

interface TradeTiming {
  requestedMaximumMinutes: number;
  recommendedMinimumMinutes: number | null;
  recommendedMaximumMinutes: number | null;
  compatibleWithRequest: boolean;
  timingDecision: TimingDecision;
  entryTrigger: string | null;
  timeExitRule: string;
  reasoning: string;
}

interface MarketAnalysis {
  symbol: string;
  outlook: Outlook;
  confidence: number;
  horizon: AnalysisHorizon;
  summary: string;
  supportingFactors: AnalysisFactor[];
  opposingFactors: AnalysisFactor[];
  risks: string[];
  invalidationConditions: string[];
  capitalDecision: CapitalDecision;
  tradeTiming: TradeTiming;
  dataQuality: DataQuality;
  disclaimer: string;
}

interface RiskProfileConfig {
  maximumLossPercent: number;
  minimumConfidence: number;
  minimumRewardRiskRatio: number;
  maximumAllocationPercent: number;
}

const riskProfiles: Record<RiskProfile, RiskProfileConfig> = {
  CONSERVATIVE: {
    maximumLossPercent: 0.5,
    minimumConfidence: 75,
    minimumRewardRiskRatio: 2.5,
    maximumAllocationPercent: 50,
  },
  CONTROLLED: {
    maximumLossPercent: 1,
    minimumConfidence: 68,
    minimumRewardRiskRatio: 2,
    maximumAllocationPercent: 70,
  },
  AGGRESSIVE: {
    maximumLossPercent: 1.5,
    minimumConfidence: 62,
    minimumRewardRiskRatio: 1.75,
    maximumAllocationPercent: 80,
  },
};

class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function errorResponse(error: ApiError): Response {
  return jsonResponse(
    {
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.details ?? null,
      },
      timestamp: new Date().toISOString(),
    },
    error.status,
  );
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function finiteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function round(value: number, decimals = 4): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function average(values: number[]): number | null {
  return values.length === 0
    ? null
    : values.reduce((total, value) => total + value, 0) / values.length;
}

function percentageChange(current: number | null, previous: number | null) {
  if (current === null || previous === null || previous === 0) return null;
  return round(((current - previous) / previous) * 100);
}

function normalizeSymbol(value: unknown): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new ApiError(400, "SYMBOL_REQUIRED", "A stock symbol is required.");
  }

  const symbol = value.trim().toUpperCase().replace(/[^A-Z0-9.^=_-]/g, "");
  if (symbol.length < 1 || symbol.length > 30) {
    throw new ApiError(400, "INVALID_SYMBOL", "The supplied stock symbol is invalid.");
  }

  return symbol;
}

function normalizeExchange(value: unknown): Exchange {
  const exchange = typeof value === "string" ? value.trim().toUpperCase() : "NSE";
  const supported: Exchange[] = ["NSE", "BSE", "NASDAQ", "NYSE", "YAHOO"];
  if (!supported.includes(exchange as Exchange)) {
    throw new ApiError(400, "INVALID_EXCHANGE", `Supported exchanges: ${supported.join(", ")}.`);
  }
  return exchange as Exchange;
}

function normalizeCapital(value: unknown): number {
  const capital = Number(value ?? 10_000);
  if (
    !Number.isFinite(capital) ||
    capital < MINIMUM_CAPITAL ||
    capital > MAXIMUM_CAPITAL
  ) {
    throw new ApiError(
      400,
      "INVALID_CAPITAL",
      `Capital must be between ${MINIMUM_CAPITAL} and ${MAXIMUM_CAPITAL}.`,
    );
  }
  return round(capital, 2);
}

function normalizeTradingStyle(value: unknown): TradingStyle {
  const tradingStyle = typeof value === "string"
    ? value.trim().toUpperCase()
    : "INTRADAY";
  const supported: TradingStyle[] = ["SCALP", "INTRADAY", "SWING", "POSITIONAL"];
  if (!supported.includes(tradingStyle as TradingStyle)) {
    throw new ApiError(
      400,
      "INVALID_TRADING_STYLE",
      `Supported trading styles: ${supported.join(", ")}.`,
    );
  }
  return tradingStyle as TradingStyle;
}

function normalizeMaximumHoldingMinutes(value: unknown): number {
  const maximumHoldingMinutes = Number(value ?? 5);
  if (
    !Number.isInteger(maximumHoldingMinutes) ||
    maximumHoldingMinutes < 1 ||
    maximumHoldingMinutes > 525_600
  ) {
    throw new ApiError(
      400,
      "INVALID_MAXIMUM_HOLDING",
      "maximumHoldingMinutes must be a positive integer no greater than 525600.",
    );
  }
  return maximumHoldingMinutes;
}

function normalizeRiskProfile(value: unknown): RiskProfile {
  const riskProfile = typeof value === "string"
    ? value.trim().toUpperCase()
    : "CONTROLLED";
  const supported: RiskProfile[] = ["CONSERVATIVE", "CONTROLLED", "AGGRESSIVE"];
  if (!supported.includes(riskProfile as RiskProfile)) {
    throw new ApiError(
      400,
      "INVALID_RISK_PROFILE",
      `Supported risk profiles: ${supported.join(", ")}.`,
    );
  }
  return riskProfile as RiskProfile;
}

function normalizeNewsCount(value: unknown): number {
  if (value === undefined || value === null || value === "") return 5;

  const newsCount = Number(value);
  if (!Number.isInteger(newsCount) || newsCount < 0 || newsCount > 20) {
    throw new ApiError(400, "INVALID_NEWS_COUNT", "newsCount must be an integer from 0 to 20.");
  }
  return newsCount;
}

function chooseMarketGranularity(
  tradingStyle: TradingStyle,
  maximumHoldingMinutes: number,
): { interval: string; range: string } {
  if (tradingStyle === "SCALP" || maximumHoldingMinutes <= 5) {
    return { interval: "1m", range: "1d" };
  }
  if (maximumHoldingMinutes <= 30) return { interval: "2m", range: "1d" };
  if (maximumHoldingMinutes <= 240) return { interval: "5m", range: "5d" };
  if (tradingStyle === "INTRADAY") return { interval: "15m", range: "1mo" };
  if (tradingStyle === "SWING") return { interval: "1d", range: "6mo" };
  return { interval: "1d", range: "1y" };
}

async function parseRequest(req: Request): Promise<NormalizedRequest> {
  let input: AnalyzeMarketInput = {};

  if (req.method === "GET") {
    const url = new URL(req.url);
    input = {
      symbol: url.searchParams.get("symbol"),
      exchange: url.searchParams.get("exchange"),
      capital: url.searchParams.get("capital"),
      tradingStyle: url.searchParams.get("tradingStyle"),
      maximumHoldingMinutes: url.searchParams.get("maximumHoldingMinutes"),
      riskProfile: url.searchParams.get("riskProfile"),
      objective: url.searchParams.get("objective"),
      newsCount: url.searchParams.get("newsCount"),
    };
  } else {
    try {
      input = await req.json();
    } catch {
      throw new ApiError(400, "INVALID_JSON", "Request body must contain valid JSON.");
    }
  }

  const tradingStyle = normalizeTradingStyle(input.tradingStyle);
  const maximumHoldingMinutes = normalizeMaximumHoldingMinutes(
    input.maximumHoldingMinutes,
  );
  const granularity = chooseMarketGranularity(tradingStyle, maximumHoldingMinutes);

  return {
    symbol: normalizeSymbol(input.symbol),
    exchange: normalizeExchange(input.exchange),
    capital: normalizeCapital(input.capital),
    tradingStyle,
    maximumHoldingMinutes,
    riskProfile: normalizeRiskProfile(input.riskProfile),
    objective: "BEST_RISK_ADJUSTED_OPPORTUNITY",
    newsCount: normalizeNewsCount(input.newsCount),
    interval: granularity.interval,
    range: granularity.range,
  };
}

async function fetchMarketData(input: NormalizedRequest): Promise<MarketResponse> {
  const url = new URL(MARKET_FUNCTION_URL);
  url.searchParams.set("symbol", input.symbol);
  url.searchParams.set("exchange", input.exchange);
  url.searchParams.set("range", input.range);
  url.searchParams.set("interval", input.interval);
  url.searchParams.set("newsCount", String(input.newsCount));
  url.searchParams.set("persist", "false");

  const headers: Record<string, string> = { Accept: "application/json" };
  if (MARKET_FUNCTION_ANON_KEY) {
    headers.apikey = MARKET_FUNCTION_ANON_KEY;
    headers.Authorization = `Bearer ${MARKET_FUNCTION_ANON_KEY}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25_000);

  try {
    const response = await fetch(url.toString(), {
      method: "GET",
      headers,
      signal: controller.signal,
    });
    const responseText = await response.text();
    let payload: unknown;

    try {
      payload = JSON.parse(responseText);
    } catch {
      throw new ApiError(502, "INVALID_MARKET_JSON", "The market function returned invalid JSON.", {
        status: response.status,
        preview: responseText.slice(0, 300),
      });
    }

    if (!response.ok) {
      throw new ApiError(
        response.status === 429 ? 429 : 502,
        response.status === 429 ? "MARKET_RATE_LIMITED" : "MARKET_FUNCTION_FAILED",
        "The market-data function returned an error.",
        payload,
      );
    }

    const marketPayload = payload as MarketResponse;
    if (marketPayload.success !== true || !marketPayload.data) {
      throw new ApiError(
        502,
        "UNSUCCESSFUL_MARKET_PAYLOAD",
        "The market function did not return usable market data.",
        marketPayload.error ?? marketPayload,
      );
    }

    return marketPayload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError(504, "MARKET_TIMEOUT", "The market-data function timed out.");
    }
    throw new ApiError(502, "MARKET_NETWORK_ERROR", "Unable to reach the market-data function.", {
      reason: error instanceof Error ? error.message : String(error),
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

function normalizeCandle(value: unknown): CompactCandle | null {
  const candle = asRecord(value);
  if (!candle) return null;

  return {
    timestamp: stringValue(candle.timestamp) ??
      stringValue(candle.datetime) ??
      stringValue(candle.candleTime),
    open: finiteNumber(candle.open),
    high: finiteNumber(candle.high),
    low: finiteNumber(candle.low),
    close: finiteNumber(candle.close),
    adjustedClose: finiteNumber(candle.adjustedClose) ??
      finiteNumber(candle.adjusted_close) ??
      finiteNumber(candle.close),
    volume: finiteNumber(candle.volume),
  };
}

function normalizeNewsItem(value: unknown): CompactNews | null {
  const item = asRecord(value);
  if (!item) return null;

  const title = stringValue(item.title);
  if (!title) return null;

  const relatedTickers = Array.isArray(item.relatedTickers)
    ? item.relatedTickers.filter((ticker): ticker is string => typeof ticker === "string")
    : Array.isArray(item.related_tickers)
    ? item.related_tickers.filter((ticker): ticker is string => typeof ticker === "string")
    : [];

  return {
    title,
    publisher: stringValue(item.publisher),
    publishedAt: stringValue(item.publishedAt) ?? stringValue(item.published_at),
    relatedTickers,
    url: stringValue(item.url) ?? stringValue(item.link),
  };
}

function deriveSignals(candles: CompactCandle[]): DerivedSignals {
  const usableCandles = candles.filter(
    (candle): candle is CompactCandle & { close: number } => candle.close !== null,
  );

  if (usableCandles.length === 0) {
    return {
      candleCount: 0,
      latestPrice: null,
      previousPrice: null,
      latestReturnPercent: null,
      return3CandlesPercent: null,
      return5CandlesPercent: null,
      averageVolume5: null,
      averageVolume20: null,
      latestVolume: null,
      volumeRatio20: null,
      averageRangePercent5: null,
      averageRangePercent20: null,
      consecutiveGreenCandles: 0,
      consecutiveRedCandles: 0,
      recentHigh20: null,
      recentLow20: null,
      distanceFromRecentHighPercent: null,
      distanceFromRecentLowPercent: null,
      shortMomentum: "INSUFFICIENT_DATA",
    };
  }

  const latest = usableCandles[usableCandles.length - 1];
  const previous = usableCandles.length > 1 ? usableCandles[usableCandles.length - 2] : null;
  const candle3 = usableCandles.length > 3 ? usableCandles[usableCandles.length - 4] : null;
  const candle5 = usableCandles.length > 5 ? usableCandles[usableCandles.length - 6] : null;
  const last5 = usableCandles.slice(-5);
  const last20 = usableCandles.slice(-20);
  const volume5 = last5.map((candle) => candle.volume).filter((volume): volume is number => volume !== null);
  const volume20 = last20.map((candle) => candle.volume).filter((volume): volume is number => volume !== null);
  const averageVolume5 = average(volume5);
  const averageVolume20 = average(volume20);
  const latestVolume = latest.volume;
  const volumeRatio20 =
    latestVolume !== null && averageVolume20 !== null && averageVolume20 > 0
      ? round(latestVolume / averageVolume20)
      : null;

  const rangePercentages = (source: CompactCandle[]) =>
    source
      .map((candle) =>
        candle.high === null || candle.low === null || candle.close === null || candle.close === 0
          ? null
          : ((candle.high - candle.low) / candle.close) * 100
      )
      .filter((value): value is number => value !== null);

  const averageRangePercent5 = average(rangePercentages(last5));
  const averageRangePercent20 = average(rangePercentages(last20));

  let consecutiveGreenCandles = 0;
  let consecutiveRedCandles = 0;
  for (let index = usableCandles.length - 1; index >= 0; index--) {
    const candle = usableCandles[index];
    if (candle.open === null || candle.close === null) break;
    if (candle.close > candle.open && consecutiveRedCandles === 0) {
      consecutiveGreenCandles++;
      continue;
    }
    if (candle.close < candle.open && consecutiveGreenCandles === 0) {
      consecutiveRedCandles++;
      continue;
    }
    break;
  }

  const highs20 = last20.map((candle) => candle.high).filter((value): value is number => value !== null);
  const lows20 = last20.map((candle) => candle.low).filter((value): value is number => value !== null);
  const recentHigh20 = highs20.length > 0 ? Math.max(...highs20) : null;
  const recentLow20 = lows20.length > 0 ? Math.min(...lows20) : null;
  const distanceFromRecentHighPercent =
    recentHigh20 !== null && latest.close !== 0
      ? round(((recentHigh20 - latest.close) / latest.close) * 100)
      : null;
  const distanceFromRecentLowPercent =
    recentLow20 !== null && recentLow20 !== 0
      ? round(((latest.close - recentLow20) / recentLow20) * 100)
      : null;
  const latestReturnPercent = percentageChange(latest.close, previous?.close ?? null);
  const return3CandlesPercent = percentageChange(latest.close, candle3?.close ?? null);
  const return5CandlesPercent = percentageChange(latest.close, candle5?.close ?? null);

  let shortMomentum: ShortMomentum = "MIXED";
  const momentumValues = [latestReturnPercent, return3CandlesPercent, return5CandlesPercent]
    .filter((value): value is number => value !== null);
  if (momentumValues.length === 0) shortMomentum = "INSUFFICIENT_DATA";
  else if (momentumValues.every((value) => value > 0)) shortMomentum = "POSITIVE";
  else if (momentumValues.every((value) => value < 0)) shortMomentum = "NEGATIVE";

  return {
    candleCount: usableCandles.length,
    latestPrice: latest.close,
    previousPrice: previous?.close ?? null,
    latestReturnPercent,
    return3CandlesPercent,
    return5CandlesPercent,
    averageVolume5: averageVolume5 !== null ? round(averageVolume5) : null,
    averageVolume20: averageVolume20 !== null ? round(averageVolume20) : null,
    latestVolume,
    volumeRatio20,
    averageRangePercent5: averageRangePercent5 !== null ? round(averageRangePercent5) : null,
    averageRangePercent20: averageRangePercent20 !== null ? round(averageRangePercent20) : null,
    consecutiveGreenCandles,
    consecutiveRedCandles,
    recentHigh20,
    recentLow20,
    distanceFromRecentHighPercent,
    distanceFromRecentLowPercent,
    shortMomentum,
  };
}

function compactEvidence(
  marketPayload: MarketResponse,
  request: NormalizedRequest,
): EvidencePayload {
  const data = marketPayload.data ?? {};
  const allCandles = Array.isArray(data.candles) ? data.candles : [];
  const maximumCandles = request.interval === "1m" ? 120 : 80;
  const recentCandles = allCandles
    .slice(-maximumCandles)
    .map(normalizeCandle)
    .filter((candle): candle is CompactCandle => candle !== null);
  const allNews = Array.isArray(data.news) ? data.news : [];
  const recentNews = allNews
    .slice(0, request.newsCount)
    .map(normalizeNewsItem)
    .filter((article): article is CompactNews => article !== null);
  const metadata = marketPayload.metadata ?? {};

  return {
    generatedAt: new Date().toISOString(),
    request: {
      symbol: request.symbol,
      exchange: request.exchange,
      capital: request.capital,
      tradingStyle: request.tradingStyle,
      maximumHoldingMinutes: request.maximumHoldingMinutes,
      riskProfile: request.riskProfile,
      objective: request.objective,
      interval: request.interval,
      range: request.range,
    },
    company: asRecord(data.company),
    quote: asRecord(data.quote),
    recentCandles,
    recentNews,
    derivedSignals: deriveSignals(recentCandles),
    corporateActions: asRecord(data.corporateActions),
    metadata: {
      source: metadata.source ?? "Yahoo Finance",
      candleCount: recentCandles.length,
      newsCount: recentNews.length,
      warnings: Array.isArray(metadata.warnings) ? metadata.warnings : [],
    },
  };
}

const factorSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    factor: { type: "string" },
    evidence: { type: "string" },
    importance: { type: "number", minimum: 0, maximum: 1 },
  },
  required: ["factor", "evidence", "importance"],
} as const;

function buildAnalysisSchema(request: NormalizedRequest) {
  const profile = riskProfiles[request.riskProfile];
  const maximumAllocationAmount = request.capital *
    (profile.maximumAllocationPercent / 100);
  const minimumCashReserve = request.capital - maximumAllocationAmount;
  const absoluteMaximumLoss = request.capital * 0.02;

  return {
    type: "object",
    additionalProperties: false,
    properties: {
      symbol: { type: "string" },
      outlook: { type: "string", enum: ["BULLISH", "NEUTRAL", "BEARISH"] },
      confidence: { type: "integer", minimum: 0, maximum: 100 },
      horizon: { type: "string", enum: ["INTRADAY", "SHORT_TERM", "MEDIUM_TERM"] },
      summary: { type: "string" },
      supportingFactors: { type: "array", maxItems: 6, items: factorSchema },
      opposingFactors: { type: "array", maxItems: 6, items: factorSchema },
      risks: { type: "array", maxItems: 8, items: { type: "string" } },
      invalidationConditions: { type: "array", maxItems: 6, items: { type: "string" } },
      capitalDecision: {
        type: "object",
        additionalProperties: false,
        properties: {
          availableCapital: { type: "number", const: request.capital },
          decision: { type: "string", enum: ["BUY", "WAIT", "NO_TRADE", "AVOID"] },
          allocationAmount: { type: "number", minimum: 0, maximum: maximumAllocationAmount },
          allocationPercent: { type: "number", minimum: 0, maximum: profile.maximumAllocationPercent },
          cashRemaining: { type: "number", minimum: minimumCashReserve, maximum: request.capital },
          quantity: { type: "integer", minimum: 0 },
          entryPrice: { type: ["number", "null"] },
          stopLoss: { type: ["number", "null"] },
          targetPrice: { type: ["number", "null"] },
          maximumPlannedLoss: { type: "number", minimum: 0, maximum: absoluteMaximumLoss },
          expectedProfitAtTarget: { type: "number", minimum: 0 },
          rewardRiskRatio: { type: ["number", "null"] },
          decisionReason: { type: "string" },
          rejectionReasons: { type: "array", maxItems: 8, items: { type: "string" } },
        },
        required: [
          "availableCapital",
          "decision",
          "allocationAmount",
          "allocationPercent",
          "cashRemaining",
          "quantity",
          "entryPrice",
          "stopLoss",
          "targetPrice",
          "maximumPlannedLoss",
          "expectedProfitAtTarget",
          "rewardRiskRatio",
          "decisionReason",
          "rejectionReasons",
        ],
      },
      tradeTiming: {
        type: "object",
        additionalProperties: false,
        properties: {
          requestedMaximumMinutes: { type: "integer", const: request.maximumHoldingMinutes },
          recommendedMinimumMinutes: { type: ["integer", "null"] },
          recommendedMaximumMinutes: { type: ["integer", "null"] },
          compatibleWithRequest: { type: "boolean" },
          timingDecision: { type: "string", enum: ["ENTER_NOW", "WAIT_FOR_TRIGGER", "NO_VALID_SETUP"] },
          entryTrigger: { type: ["string", "null"] },
          timeExitRule: { type: "string" },
          reasoning: { type: "string" },
        },
        required: [
          "requestedMaximumMinutes",
          "recommendedMinimumMinutes",
          "recommendedMaximumMinutes",
          "compatibleWithRequest",
          "timingDecision",
          "entryTrigger",
          "timeExitRule",
          "reasoning",
        ],
      },
      dataQuality: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] },
      disclaimer: { type: "string" },
    },
    required: [
      "symbol",
      "outlook",
      "confidence",
      "horizon",
      "summary",
      "supportingFactors",
      "opposingFactors",
      "risks",
      "invalidationConditions",
      "capitalDecision",
      "tradeTiming",
      "dataQuality",
      "disclaimer",
    ],
  } as const;
}

const systemPrompt = `
You are an evidence-driven stock-market research and capital-decision assistant.

You receive a market quote, recent candles, derived short-term price and volume
signals, recent news, corporate actions, fixed capital, trading style, maximum
holding duration, and risk profile.

Determine whether a valid risk-adjusted cash-equity trade exists. Never invent
prices, volume, news, technical indicators, company events, analyst targets, or
support/resistance levels that cannot be inferred from supplied evidence.

Allowed capital decisions: BUY, WAIT, NO_TRADE, AVOID. Interpret AVOID as
bearish or unsuitable for entry. Do not recommend short selling.

Rules:
- Cash equities only.
- No leverage, margin, derivatives, futures, options, or short selling.
- Whole shares only.
- Never allocate more than the supplied profile limit.
- Never exceed the supplied maximum planned-loss limit.
- Never force a trade.
- WAIT or NO_TRADE is a successful result.
- Optimize for the best risk-adjusted opportunity, not maximum theoretical profit.
- Do not guarantee profit.

For very short requests such as five minutes, prioritize recent one-minute
candles, immediate returns, three-candle and five-candle momentum, candle
direction consistency, volatility, volume relative to recent average, and
distance from recent highs and lows. Do not rely primarily on medium-term news.
Reject the trade when evidence is weak or conflicting. Never recommend holding
longer than the requested maximum.

For BUY: outlook must be BULLISH, confidence must meet the selected profile
threshold, entry/stop/target must be supplied, stop must be below entry, target
above entry, quantity positive, allocation/cash/loss/profit/reward-risk math
must be internally consistent, and recommendedMaximumMinutes must not exceed the
request.

For WAIT, NO_TRADE, or AVOID: quantity, allocation, planned loss, and expected
profit must be zero; cashRemaining must equal all capital; holding minutes
should be null; timingDecision should be WAIT_FOR_TRIGGER or NO_VALID_SETUP.

Return only JSON matching the required schema.
`.trim();

async function callOpenAI(
  evidence: EvidencePayload,
  request: NormalizedRequest,
): Promise<MarketAnalysis> {
  if (!OPENAI_API_KEY) {
    throw new ApiError(500, "OPENAI_KEY_MISSING", "OPENAI_API_KEY is not configured.");
  }

  const profile = riskProfiles[request.riskProfile];
  const preferredMaximumLoss = request.capital * (profile.maximumLossPercent / 100);
  const absoluteMaximumLoss = request.capital * 0.02;
  const schema = buildAnalysisSchema(request);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45_000);

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: OPENAI_MODEL,
        store: false,
        reasoning: { effort: "low" },
        input: [
          {
            role: "system",
            content: [{ type: "input_text", text: systemPrompt }],
          },
          {
            role: "user",
            content: [{
              type: "input_text",
              text: JSON.stringify({
                task:
                  "Determine whether a strong risk-adjusted trade exists within the supplied capital and maximum holding period.",
                userRequest: {
                  symbol: request.symbol,
                  exchange: request.exchange,
                  capital: request.capital,
                  tradingStyle: request.tradingStyle,
                  maximumHoldingMinutes: request.maximumHoldingMinutes,
                  riskProfile: request.riskProfile,
                  objective: request.objective,
                  marketInterval: request.interval,
                  marketRange: request.range,
                },
                riskPolicy: {
                  maximumLossPercent: profile.maximumLossPercent,
                  preferredMaximumPlannedLoss: preferredMaximumLoss,
                  absoluteMaximumPlannedLoss: absoluteMaximumLoss,
                  minimumConfidence: profile.minimumConfidence,
                  minimumRewardRiskRatio: profile.minimumRewardRiskRatio,
                  maximumAllocationPercent: profile.maximumAllocationPercent,
                  leverageAllowed: false,
                  marginAllowed: false,
                  derivativesAllowed: false,
                  shortSellingAllowed: false,
                  wholeSharesOnly: true,
                },
                evidence,
              }),
            }],
          },
        ],
        text: {
          verbosity: "low",
          format: {
            type: "json_schema",
            name: "market_analysis_decision",
            strict: true,
            schema,
          },
        },
      }),
    });

    const responseText = await response.text();
    let payload: unknown;
    try {
      payload = JSON.parse(responseText);
    } catch {
      throw new ApiError(502, "INVALID_OPENAI_JSON", "OpenAI returned invalid JSON.", {
        status: response.status,
        preview: responseText.slice(0, 500),
      });
    }

    if (!response.ok) {
      const root = asRecord(payload);
      const nestedError = asRecord(root?.error);
      throw new ApiError(
        response.status === 429 ? 429 : 502,
        response.status === 429 ? "OPENAI_RATE_LIMITED" : "OPENAI_REQUEST_FAILED",
        stringValue(nestedError?.message) ?? `OpenAI returned HTTP ${response.status}.`,
        {
          status: response.status,
          type: nestedError?.type ?? null,
          code: nestedError?.code ?? null,
        },
      );
    }

    const outputText = extractOutputText(payload);
    if (!outputText) {
      throw new ApiError(
        502,
        "EMPTY_OPENAI_RESPONSE",
        "OpenAI returned no structured analysis.",
        summarizeOpenAIResponse(payload),
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(outputText);
    } catch {
      throw new ApiError(502, "MALFORMED_ANALYSIS_JSON", "OpenAI returned malformed analysis JSON.", {
        preview: outputText.slice(0, 500),
      });
    }

    const analysis = parsed as MarketAnalysis;
    validateAnalysis(analysis, request);
    return analysis;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError(504, "OPENAI_TIMEOUT", "OpenAI analysis timed out.");
    }
    throw new ApiError(502, "OPENAI_NETWORK_ERROR", "Unable to reach OpenAI.", {
      reason: error instanceof Error ? error.message : String(error),
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

function extractOutputText(payload: unknown): string | null {
  const root = asRecord(payload);
  if (!root) return null;

  if (typeof root.output_text === "string" && root.output_text.trim() !== "") {
    return root.output_text.trim();
  }

  if (!Array.isArray(root.output)) return null;

  for (const outputItem of root.output) {
    const outputRecord = asRecord(outputItem);
    if (!outputRecord || !Array.isArray(outputRecord.content)) continue;

    for (const contentItem of outputRecord.content) {
      const contentRecord = asRecord(contentItem);
      if (!contentRecord) continue;
      if (typeof contentRecord.text === "string" && contentRecord.text.trim() !== "") {
        return contentRecord.text.trim();
      }
    }
  }

  return null;
}

function summarizeOpenAIResponse(payload: unknown): Record<string, unknown> {
  const root = asRecord(payload);
  if (!root) return { responseType: typeof payload };

  return {
    id: root.id ?? null,
    status: root.status ?? null,
    incompleteDetails: root.incomplete_details ?? null,
    outputTypes: Array.isArray(root.output)
      ? root.output.map((item) => asRecord(item)?.type ?? null)
      : [],
  };
}

function validateAnalysis(analysis: MarketAnalysis, request: NormalizedRequest): void {
  if (!analysis || typeof analysis !== "object") {
    throw new ApiError(502, "INVALID_ANALYSIS", "OpenAI returned an invalid analysis.");
  }
  if (!["BULLISH", "NEUTRAL", "BEARISH"].includes(analysis.outlook)) {
    throw new ApiError(502, "INVALID_OUTLOOK", "OpenAI returned an invalid outlook.");
  }
  if (!Number.isInteger(analysis.confidence) || analysis.confidence < 0 || analysis.confidence > 100) {
    throw new ApiError(502, "INVALID_CONFIDENCE", "OpenAI returned an invalid confidence score.");
  }
  validateCapitalDecision(analysis, request);
  validateTradeTiming(analysis, request);
}

function validateCapitalDecision(
  analysis: MarketAnalysis,
  request: NormalizedRequest,
): void {
  const decision = analysis.capitalDecision;
  const profile = riskProfiles[request.riskProfile];
  const maximumAllocation = request.capital * (profile.maximumAllocationPercent / 100);
  const absoluteMaximumLoss = request.capital * 0.02;
  const tolerance = Math.max(2, request.capital * 0.0005);

  if (Math.abs(decision.availableCapital - request.capital) > 0.01) {
    throw new ApiError(502, "CAPITAL_CHANGED", "OpenAI changed the available capital.");
  }
  if (decision.allocationAmount < -tolerance || decision.allocationAmount > maximumAllocation + tolerance) {
    throw new ApiError(502, "ALLOCATION_LIMIT_EXCEEDED", "OpenAI exceeded the maximum allocation limit.", {
      maximumAllocation,
      received: decision.allocationAmount,
    });
  }
  if (decision.maximumPlannedLoss > absoluteMaximumLoss + tolerance) {
    throw new ApiError(502, "RISK_LIMIT_EXCEEDED", "OpenAI exceeded the absolute planned-loss limit.", {
      maximumLoss: absoluteMaximumLoss,
      received: decision.maximumPlannedLoss,
    });
  }
  if (Math.abs(request.capital - decision.allocationAmount - decision.cashRemaining) > tolerance) {
    throw new ApiError(502, "INVALID_CASH_ARITHMETIC", "The capital decision contains inconsistent cash arithmetic.");
  }
  if (Math.abs((decision.allocationAmount / request.capital) * 100 - decision.allocationPercent) > 0.25) {
    throw new ApiError(502, "INVALID_ALLOCATION_PERCENT", "The allocation percentage is inconsistent.");
  }

  if (decision.decision === "BUY") {
    validateBuyDecision(analysis, request, tolerance);
  } else {
    validateNonBuyDecision(decision, request, tolerance);
  }
}

function validateBuyDecision(
  analysis: MarketAnalysis,
  request: NormalizedRequest,
  tolerance: number,
): void {
  const decision = analysis.capitalDecision;
  const profile = riskProfiles[request.riskProfile];

  if (analysis.outlook !== "BULLISH") {
    throw new ApiError(502, "BUY_OUTLOOK_INVALID", "A BUY decision requires a BULLISH outlook.");
  }
  if (analysis.confidence < profile.minimumConfidence) {
    throw new ApiError(502, "BUY_CONFIDENCE_TOO_LOW", "The BUY confidence is below the selected risk-profile requirement.", {
      required: profile.minimumConfidence,
      received: analysis.confidence,
    });
  }
  if (decision.entryPrice === null || decision.stopLoss === null || decision.targetPrice === null) {
    throw new ApiError(502, "INCOMPLETE_BUY_DECISION", "A BUY decision requires entry, stop-loss and target prices.");
  }
  if (!Number.isInteger(decision.quantity) || decision.quantity < 1) {
    throw new ApiError(502, "INVALID_BUY_QUANTITY", "A BUY decision requires a positive whole-share quantity.");
  }
  if (decision.entryPrice <= 0 || decision.stopLoss <= 0 || decision.targetPrice <= 0) {
    throw new ApiError(502, "INVALID_BUY_PRICES", "BUY prices must be positive.");
  }
  if (decision.stopLoss >= decision.entryPrice) {
    throw new ApiError(502, "INVALID_STOP_LOSS", "Stop loss must be below entry price.");
  }
  if (decision.targetPrice <= decision.entryPrice) {
    throw new ApiError(502, "INVALID_TARGET_PRICE", "Target price must be above entry price.");
  }

  const expectedAllocation = decision.quantity * decision.entryPrice;
  if (Math.abs(expectedAllocation - decision.allocationAmount) > tolerance) {
    throw new ApiError(502, "INVALID_POSITION_ARITHMETIC", "Quantity multiplied by entry price does not match allocation.");
  }

  const expectedLoss = decision.quantity * (decision.entryPrice - decision.stopLoss);
  if (Math.abs(expectedLoss - decision.maximumPlannedLoss) > Math.max(tolerance, expectedLoss * 0.05)) {
    throw new ApiError(502, "INVALID_LOSS_ARITHMETIC", "The maximum planned-loss calculation is inconsistent.");
  }

  const expectedProfit = decision.quantity * (decision.targetPrice - decision.entryPrice);
  if (Math.abs(expectedProfit - decision.expectedProfitAtTarget) > Math.max(tolerance, expectedProfit * 0.05)) {
    throw new ApiError(502, "INVALID_PROFIT_ARITHMETIC", "The expected target-profit calculation is inconsistent.");
  }
  if (expectedLoss <= 0 || decision.rewardRiskRatio === null) {
    throw new ApiError(502, "INVALID_REWARD_RISK", "A BUY decision requires a valid reward-to-risk ratio.");
  }
  if (Math.abs(expectedProfit / expectedLoss - decision.rewardRiskRatio) > 0.15) {
    throw new ApiError(502, "INVALID_REWARD_RISK_ARITHMETIC", "The reward-to-risk calculation is inconsistent.");
  }
  if (decision.rewardRiskRatio < profile.minimumRewardRiskRatio) {
    throw new ApiError(502, "REWARD_RISK_TOO_LOW", "The BUY decision does not meet the selected profile reward-to-risk requirement.", {
      required: profile.minimumRewardRiskRatio,
      received: decision.rewardRiskRatio,
    });
  }
}

function validateNonBuyDecision(
  decision: CapitalDecision,
  request: NormalizedRequest,
  tolerance: number,
): void {
  if (decision.quantity !== 0) {
    throw new ApiError(502, "NON_BUY_QUANTITY_INVALID", "A non-BUY decision must have zero quantity.");
  }
  if (Math.abs(decision.allocationAmount) > tolerance) {
    throw new ApiError(502, "NON_BUY_ALLOCATION_INVALID", "A non-BUY decision must allocate zero capital.");
  }
  if (Math.abs(decision.allocationPercent) > 0.1) {
    throw new ApiError(502, "NON_BUY_PERCENT_INVALID", "A non-BUY decision must have zero allocation percentage.");
  }
  if (Math.abs(decision.cashRemaining - request.capital) > tolerance) {
    throw new ApiError(502, "NON_BUY_CASH_INVALID", "A non-BUY decision must preserve all capital.");
  }
  if (Math.abs(decision.maximumPlannedLoss) > tolerance) {
    throw new ApiError(502, "NON_BUY_LOSS_INVALID", "A non-BUY decision must have zero planned loss.");
  }
  if (Math.abs(decision.expectedProfitAtTarget) > tolerance) {
    throw new ApiError(502, "NON_BUY_PROFIT_INVALID", "A non-BUY decision must have zero expected target profit.");
  }
}

function validateTradeTiming(
  analysis: MarketAnalysis,
  request: NormalizedRequest,
): void {
  const timing = analysis.tradeTiming;
  const decision = analysis.capitalDecision.decision;

  if (timing.requestedMaximumMinutes !== request.maximumHoldingMinutes) {
    throw new ApiError(502, "HOLDING_REQUEST_CHANGED", "OpenAI changed the requested maximum holding duration.");
  }
  if (decision === "BUY") {
    if (timing.recommendedMinimumMinutes === null || timing.recommendedMaximumMinutes === null) {
      throw new ApiError(502, "BUY_TIMING_MISSING", "A BUY decision requires a recommended holding range.");
    }
    if (
      !Number.isInteger(timing.recommendedMinimumMinutes) ||
      !Number.isInteger(timing.recommendedMaximumMinutes) ||
      timing.recommendedMinimumMinutes < 1 ||
      timing.recommendedMaximumMinutes < timing.recommendedMinimumMinutes
    ) {
      throw new ApiError(502, "INVALID_HOLDING_RANGE", "OpenAI returned an invalid holding-duration range.");
    }
    if (timing.recommendedMaximumMinutes > request.maximumHoldingMinutes) {
      throw new ApiError(502, "HOLDING_LIMIT_EXCEEDED", "OpenAI recommended holding longer than allowed.");
    }
    if (timing.timingDecision === "NO_VALID_SETUP") {
      throw new ApiError(502, "BUY_TIMING_CONFLICT", "A BUY decision cannot use NO_VALID_SETUP timing.");
    }
  } else {
    if (timing.recommendedMinimumMinutes !== null || timing.recommendedMaximumMinutes !== null) {
      throw new ApiError(502, "NON_BUY_HOLDING_INVALID", "A non-BUY decision must not include a holding range.");
    }
    if (timing.timingDecision === "ENTER_NOW") {
      throw new ApiError(502, "NON_BUY_TIMING_INVALID", "A non-BUY decision cannot recommend immediate entry.");
    }
  }
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  if (req.method !== "GET" && req.method !== "POST") {
    return jsonResponse(
      {
        success: false,
        error: {
          code: "METHOD_NOT_ALLOWED",
          message: "Use GET or POST.",
          details: null,
        },
        timestamp: new Date().toISOString(),
      },
      405,
    );
  }

  const requestStartedAt = Date.now();

  try {
    const input = await parseRequest(req);
    const marketStartedAt = Date.now();
    const marketPayload = await fetchMarketData(input);
    const marketLatencyMs = Date.now() - marketStartedAt;
    const evidence = compactEvidence(marketPayload, input);
    const openAIStartedAt = Date.now();
    const analysis = await callOpenAI(evidence, input);
    const openAILatencyMs = Date.now() - openAIStartedAt;

    return jsonResponse({
      success: true,
      data: {
        request: {
          symbol: input.symbol,
          exchange: input.exchange,
          capital: input.capital,
          tradingStyle: input.tradingStyle,
          maximumHoldingMinutes: input.maximumHoldingMinutes,
          riskProfile: input.riskProfile,
          objective: input.objective,
          selectedMarketInterval: input.interval,
          selectedMarketRange: input.range,
          newsCount: input.newsCount,
        },
        market: {
          company: evidence.company,
          quote: evidence.quote,
          candles: evidence.recentCandles,
          news: evidence.recentNews,
          derivedSignals: evidence.derivedSignals,
        },
        analysis,
      },
      metadata: {
        storedInDatabase: false,
        openAIStore: false,
        model: OPENAI_MODEL,
        latencyMs: {
          market: marketLatencyMs,
          openAI: openAILatencyMs,
          total: Date.now() - requestStartedAt,
        },
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error(
      "analyze-market error:",
      error instanceof Error
        ? { name: error.name, message: error.message }
        : String(error),
    );

    if (error instanceof ApiError) return errorResponse(error);

    return errorResponse(
      new ApiError(
        500,
        "INTERNAL_SERVER_ERROR",
        error instanceof Error ? error.message : "An unexpected error occurred.",
      ),
    );
  }
});
