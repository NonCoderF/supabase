import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const YAHOO_QUERY_1 = "https://query1.finance.yahoo.com";
const YAHOO_QUERY_2 = "https://query2.finance.yahoo.com";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
};

type Exchange =
    | "NSE"
    | "BSE"
    | "NASDAQ"
    | "NYSE"
    | "YAHOO";

type SupportedRange =
    | "1d"
    | "5d"
    | "1mo"
    | "3mo"
    | "6mo"
    | "1y"
    | "2y"
    | "5y"
    | "10y"
    | "ytd"
    | "max";

type SupportedInterval =
    | "1m"
    | "2m"
    | "5m"
    | "15m"
    | "30m"
    | "60m"
    | "90m"
    | "1h"
    | "1d"
    | "5d"
    | "1wk"
    | "1mo"
    | "3mo";

interface YahooChartResponse {
    chart?: {
        result?: YahooChartResult[] | null;
        error?: {
            code?: string;
            description?: string;
        } | null;
    };
}

interface YahooChartResult {
    meta?: YahooChartMeta;
    timestamp?: number[];
    indicators?: {
        quote?: Array<{
            open?: Array<number | null>;
            high?: Array<number | null>;
            low?: Array<number | null>;
            close?: Array<number | null>;
            volume?: Array<number | null>;
        }>;
        adjclose?: Array<{
            adjclose?: Array<number | null>;
        }>;
    };
    events?: {
        dividends?: Record<string, YahooDividendEvent>;
        splits?: Record<string, YahooSplitEvent>;
        capitalGains?: Record<string, YahooCapitalGainEvent>;
    };
}

interface YahooChartMeta {
    currency?: string;
    symbol?: string;
    exchangeName?: string;
    fullExchangeName?: string;
    instrumentType?: string;
    firstTradeDate?: number;
    regularMarketTime?: number;
    hasPrePostMarketData?: boolean;
    gmtoffset?: number;
    timezone?: string;
    exchangeTimezoneName?: string;
    regularMarketPrice?: number;
    fiftyTwoWeekHigh?: number;
    fiftyTwoWeekLow?: number;
    regularMarketDayHigh?: number;
    regularMarketDayLow?: number;
    regularMarketVolume?: number;
    longName?: string;
    shortName?: string;
    chartPreviousClose?: number;
    previousClose?: number;
    priceHint?: number;
    currentTradingPeriod?: unknown;
    dataGranularity?: string;
    range?: string;
    validRanges?: string[];
}

interface YahooDividendEvent {
    amount?: number;
    date?: number;
}

interface YahooSplitEvent {
    date?: number;
    numerator?: number;
    denominator?: number;
    splitRatio?: string;
}

interface YahooCapitalGainEvent {
    amount?: number;
    date?: number;
}

interface YahooSearchResponse {
    quotes?: YahooSearchQuote[];
    news?: YahooNewsItem[];
    lists?: unknown[];
    researchReports?: unknown[];
    nav?: unknown[];
}

interface YahooSearchQuote {
    exchange?: string;
    shortname?: string;
    quoteType?: string;
    symbol?: string;
    index?: string;
    score?: number;
    typeDisp?: string;
    longname?: string;
    exchDisp?: string;
    sector?: string;
    sectorDisp?: string;
    industry?: string;
    industryDisp?: string;
    isYahooFinance?: boolean;
}

interface YahooNewsItem {
    uuid?: string;
    title?: string;
    publisher?: string;
    link?: string;
    providerPublishTime?: number;
    type?: string;
    thumbnail?: {
        resolutions?: Array<{
            url?: string;
            width?: number;
            height?: number;
            tag?: string;
        }>;
    };
    relatedTickers?: string[];
}

interface NormalizedCandle {
    timestamp: string;
    epochSeconds: number;
    open: number | null;
    high: number | null;
    low: number | null;
    close: number | null;
    adjustedClose: number | null;
    volume: number | null;
}

interface NormalizedNews {
    id: string | null;
    title: string;
    publisher: string | null;
    url: string | null;
    publishedAt: string | null;
    publishedEpochSeconds: number | null;
    type: string | null;
    thumbnailUrl: string | null;
    relatedTickers: string[];
}

interface ProviderResult<T> {
    success: boolean;
    data: T | null;
    error: string | null;
}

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

function jsonResponse(
    body: unknown,
    status = 200,
    extraHeaders: HeadersInit = {},
): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
            ...extraHeaders,
        },
    });
}

function normalizeSymbol(
    rawSymbol: string | null,
    exchange: Exchange,
): string {
    if (!rawSymbol) {
        throw new ApiError(
            400,
            "SYMBOL_REQUIRED",
            "The symbol query parameter is required.",
        );
    }

    const symbol = rawSymbol
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9.^=-]/g, "");

    if (!symbol) {
        throw new ApiError(
            400,
            "INVALID_SYMBOL",
            "The supplied symbol is invalid.",
        );
    }

    if (exchange === "NSE" && !symbol.endsWith(".NS")) {
        return `${symbol}.NS`;
    }

    if (exchange === "BSE" && !symbol.endsWith(".BO")) {
        return `${symbol}.BO`;
    }

    return symbol;
}

function normalizeExchange(
    value: string | null,
): Exchange {
    const exchange = (value ?? "NSE")
        .trim()
        .toUpperCase();

    const supported: Exchange[] = [
        "NSE",
        "BSE",
        "NASDAQ",
        "NYSE",
        "YAHOO",
    ];

    if (!supported.includes(exchange as Exchange)) {
        throw new ApiError(
            400,
            "UNSUPPORTED_EXCHANGE",
            `Supported exchanges: ${supported.join(", ")}.`,
        );
    }

    return exchange as Exchange;
}

function normalizeRange(
    value: string | null,
): SupportedRange {
    const range = (value ?? "1y").trim().toLowerCase();

    const supported: SupportedRange[] = [
        "1d",
        "5d",
        "1mo",
        "3mo",
        "6mo",
        "1y",
        "2y",
        "5y",
        "10y",
        "ytd",
        "max",
    ];

    if (!supported.includes(range as SupportedRange)) {
        throw new ApiError(
            400,
            "UNSUPPORTED_RANGE",
            `Supported ranges: ${supported.join(", ")}.`,
        );
    }

    return range as SupportedRange;
}

function normalizeInterval(
    value: string | null,
): SupportedInterval {
    const interval = (value ?? "1d")
        .trim()
        .toLowerCase();

    const supported: SupportedInterval[] = [
        "1m",
        "2m",
        "5m",
        "15m",
        "30m",
        "60m",
        "90m",
        "1h",
        "1d",
        "5d",
        "1wk",
        "1mo",
        "3mo",
    ];

    if (!supported.includes(interval as SupportedInterval)) {
        throw new ApiError(
            400,
            "UNSUPPORTED_INTERVAL",
            `Supported intervals: ${supported.join(", ")}.`,
        );
    }

    return interval as SupportedInterval;
}

function normalizeNewsCount(
    value: string | null,
): number {
    if (!value) return 10;

    const parsed = Number(value);

    if (
        !Number.isInteger(parsed) ||
        parsed < 0 ||
        parsed > 50
    ) {
        throw new ApiError(
            400,
            "INVALID_NEWS_COUNT",
            "newsCount must be an integer from 0 to 50.",
        );
    }

    return parsed;
}

function isValidRangeIntervalCombination(
    range: SupportedRange,
    interval: SupportedInterval,
): boolean {
    const intradayIntervals: SupportedInterval[] = [
        "1m",
        "2m",
        "5m",
        "15m",
        "30m",
        "60m",
        "90m",
        "1h",
    ];

    if (!intradayIntervals.includes(interval)) {
        return true;
    }

    if (interval === "1m") {
        return ["1d", "5d"].includes(range);
    }

    return [
        "1d",
        "5d",
        "1mo",
        "3mo",
    ].includes(range);
}

async function fetchJson<T>(
    url: string,
    timeoutMs = 20_000,
): Promise<T> {
    const controller = new AbortController();

    const timeoutId = setTimeout(
        () => controller.abort(),
        timeoutMs,
    );

    try {
        const response = await fetch(url, {
            method: "GET",
            headers: {
                Accept: "application/json",
                "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
                    "AppleWebKit/537.36 (KHTML, like Gecko) " +
                    "Chrome/131.0.0.0 Safari/537.36",
            },
            signal: controller.signal,
        });

        const responseText = await response.text();

        let payload: unknown;

        try {
            payload = JSON.parse(responseText);
        } catch {
            throw new ApiError(
                502,
                "INVALID_PROVIDER_JSON",
                "Yahoo Finance returned invalid JSON.",
                {
                    status: response.status,
                    preview: responseText.slice(0, 300),
                },
            );
        }

        if (response.status === 429) {
            throw new ApiError(
                429,
                "YAHOO_RATE_LIMITED",
                "Yahoo Finance rate-limited the request.",
            );
        }

        if (!response.ok) {
            throw new ApiError(
                502,
                "YAHOO_REQUEST_FAILED",
                `Yahoo Finance returned HTTP ${response.status}.`,
                payload,
            );
        }

        return payload as T;
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        if (
            error instanceof DOMException &&
            error.name === "AbortError"
        ) {
            throw new ApiError(
                504,
                "YAHOO_TIMEOUT",
                "Yahoo Finance request timed out.",
            );
        }

        throw new ApiError(
            502,
            "YAHOO_NETWORK_ERROR",
            "Unable to connect to Yahoo Finance.",
            {
                reason:
                    error instanceof Error
                        ? error.message
                        : String(error),
            },
        );
    } finally {
        clearTimeout(timeoutId);
    }
}

async function fetchChartData(
    yahooSymbol: string,
    range: SupportedRange,
    interval: SupportedInterval,
): Promise<YahooChartResult> {
    const url = new URL(
        `${YAHOO_QUERY_2}/v8/finance/chart/${encodeURIComponent(yahooSymbol)}`,
    );

    url.searchParams.set("range", range);
    url.searchParams.set("interval", interval);
    url.searchParams.set("includePrePost", "false");
    url.searchParams.set(
        "events",
        "div,splits,capitalGains",
    );

    const response = await fetchJson<YahooChartResponse>(
        url.toString(),
    );

    if (response.chart?.error) {
        throw new ApiError(
            404,
            response.chart.error.code ?? "YAHOO_CHART_ERROR",
            response.chart.error.description ??
            "Yahoo Finance could not return chart data.",
        );
    }

    const result = response.chart?.result?.[0];

    if (!result) {
        throw new ApiError(
            404,
            "MARKET_DATA_NOT_FOUND",
            `No market data was found for ${yahooSymbol}.`,
        );
    }

    return result;
}

async function fetchSearchAndNews(
    yahooSymbol: string,
    newsCount: number,
): Promise<YahooSearchResponse> {
    const url = new URL(
        `${YAHOO_QUERY_2}/v1/finance/search`,
    );

    url.searchParams.set("q", yahooSymbol);
    url.searchParams.set("quotesCount", "5");
    url.searchParams.set(
        "newsCount",
        String(newsCount),
    );
    url.searchParams.set(
        "enableFuzzyQuery",
        "false",
    );
    url.searchParams.set(
        "quotesQueryId",
        "tss_match_phrase_query",
    );
    url.searchParams.set(
        "newsQueryId",
        "news_cie_vespa",
    );
    url.searchParams.set("listsCount", "0");
    url.searchParams.set("enableCb", "true");
    url.searchParams.set(
        "enableNavLinks",
        "false",
    );
    url.searchParams.set(
        "enableResearchReports",
        "false",
    );
    url.searchParams.set(
        "recommendedCount",
        "0",
    );

    return await fetchJson<YahooSearchResponse>(
        url.toString(),
    );
}

function normalizeCandles(
    chart: YahooChartResult,
): NormalizedCandle[] {
    const timestamps = chart.timestamp ?? [];
    const quote = chart.indicators?.quote?.[0];
    const adjustedClose =
        chart.indicators?.adjclose?.[0]?.adjclose ?? [];

    if (!quote || timestamps.length === 0) {
        return [];
    }

    return timestamps.map((timestamp, index) => ({
        timestamp: new Date(
            timestamp * 1000,
        ).toISOString(),

        epochSeconds: timestamp,

        open: valueAt(quote.open, index),
        high: valueAt(quote.high, index),
        low: valueAt(quote.low, index),
        close: valueAt(quote.close, index),

        adjustedClose:
            valueAt(adjustedClose, index) ??
            valueAt(quote.close, index),

        volume: valueAt(quote.volume, index),
    }));
}

function valueAt(
    values: Array<number | null> | undefined,
    index: number,
): number | null {
    if (!values || index >= values.length) {
        return null;
    }

    const value = values[index];

    return typeof value === "number" &&
    Number.isFinite(value)
        ? value
        : null;
}

function normalizeNews(
    response: YahooSearchResponse,
): NormalizedNews[] {
    return (response.news ?? [])
        .filter((item) => item.title)
        .map((item) => ({
            id: item.uuid ?? null,
            title: item.title ?? "Untitled article",
            publisher: item.publisher ?? null,
            url: item.link ?? null,

            publishedAt:
                typeof item.providerPublishTime === "number"
                    ? new Date(
                        item.providerPublishTime * 1000,
                    ).toISOString()
                    : null,

            publishedEpochSeconds:
                item.providerPublishTime ?? null,

            type: item.type ?? null,

            thumbnailUrl:
                item.thumbnail?.resolutions?.[0]?.url ??
                null,

            relatedTickers:
                item.relatedTickers ?? [],
        }));
}

function normalizeDividends(
    chart: YahooChartResult,
) {
    return Object.values(
        chart.events?.dividends ?? {},
    ).map((event) => ({
        amount: event.amount ?? null,
        date:
            typeof event.date === "number"
                ? new Date(
                    event.date * 1000,
                ).toISOString()
                : null,
        epochSeconds: event.date ?? null,
    }));
}

function normalizeSplits(
    chart: YahooChartResult,
) {
    return Object.values(
        chart.events?.splits ?? {},
    ).map((event) => ({
        numerator: event.numerator ?? null,
        denominator: event.denominator ?? null,
        ratio: event.splitRatio ?? null,
        date:
            typeof event.date === "number"
                ? new Date(
                    event.date * 1000,
                ).toISOString()
                : null,
        epochSeconds: event.date ?? null,
    }));
}

function normalizeCapitalGains(
    chart: YahooChartResult,
) {
    return Object.values(
        chart.events?.capitalGains ?? {},
    ).map((event) => ({
        amount: event.amount ?? null,
        date:
            typeof event.date === "number"
                ? new Date(
                    event.date * 1000,
                ).toISOString()
                : null,
        epochSeconds: event.date ?? null,
    }));
}

function findBestQuoteMatch(
    response: YahooSearchResponse,
    yahooSymbol: string,
): YahooSearchQuote | null {
    const quotes = response.quotes ?? [];

    return (
        quotes.find(
            (quote) =>
                quote.symbol?.toUpperCase() ===
                yahooSymbol.toUpperCase(),
        ) ??
        quotes[0] ??
        null
    );
}

function createProviderResult<T>(
    result: PromiseSettledResult<T>,
): ProviderResult<T> {
    if (result.status === "fulfilled") {
        return {
            success: true,
            data: result.value,
            error: null,
        };
    }

    return {
        success: false,
        data: null,
        error:
            result.reason instanceof Error
                ? result.reason.message
                : String(result.reason),
    };
}

serve(async (req: Request) => {
    if (req.method === "OPTIONS") {
        return new Response("ok", {
            status: 200,
            headers: corsHeaders,
        });
    }

    if (req.method !== "GET") {
        return jsonResponse(
            {
                success: false,
                error: {
                    code: "METHOD_NOT_ALLOWED",
                    message: "Use GET for this endpoint.",
                },
            },
            405,
        );
    }

    try {
        const requestUrl = new URL(req.url);

        const exchange = normalizeExchange(
            requestUrl.searchParams.get("exchange"),
        );

        const yahooSymbol = normalizeSymbol(
            requestUrl.searchParams.get("symbol"),
            exchange,
        );

        const range = normalizeRange(
            requestUrl.searchParams.get("range"),
        );

        const interval = normalizeInterval(
            requestUrl.searchParams.get("interval"),
        );

        const newsCount = normalizeNewsCount(
            requestUrl.searchParams.get("newsCount"),
        );

        if (
            !isValidRangeIntervalCombination(
                range,
                interval,
            )
        ) {
            throw new ApiError(
                400,
                "INVALID_RANGE_INTERVAL",
                `The interval ${interval} is not available for range ${range}.`,
            );
        }

        const [chartResult, searchResult] =
            await Promise.allSettled([
                fetchChartData(
                    yahooSymbol,
                    range,
                    interval,
                ),
                fetchSearchAndNews(
                    yahooSymbol,
                    newsCount,
                ),
            ]);

        /*
         * Chart data is essential. Without it, the stock feed
         * should fail instead of pretending that we have a valid
         * market snapshot.
         */
        if (chartResult.status === "rejected") {
            throw chartResult.reason;
        }

        const chart = chartResult.value;
        const search =
            searchResult.status === "fulfilled"
                ? searchResult.value
                : {
                    quotes: [],
                    news: [],
                };

        const meta = chart.meta ?? {};
        const candles = normalizeCandles(chart);
        const news = normalizeNews(search);

        const latestCandle =
            candles.length > 0
                ? candles[candles.length - 1]
                : null;

        const previousCandle =
            candles.length > 1
                ? candles[candles.length - 2]
                : null;

        const currentPrice =
            meta.regularMarketPrice ??
            latestCandle?.close ??
            null;

        const previousClose =
            meta.chartPreviousClose ??
            meta.previousClose ??
            previousCandle?.close ??
            null;

        const change =
            currentPrice !== null &&
            previousClose !== null
                ? currentPrice - previousClose
                : null;

        const changePercent =
            change !== null &&
            previousClose !== null &&
            previousClose !== 0
                ? (change / previousClose) * 100
                : null;

        const quoteMatch = findBestQuoteMatch(
            search,
            yahooSymbol,
        );

        const warnings: string[] = [];

        if (searchResult.status === "rejected") {
            warnings.push(
                searchResult.reason instanceof Error
                    ? searchResult.reason.message
                    : "Yahoo search and news failed.",
            );
        }

        if (candles.length === 0) {
            warnings.push(
                "Yahoo returned no historical candles.",
            );
        }

        return jsonResponse({
            success: true,

            data: {
                request: {
                    symbol:
                        requestUrl.searchParams
                            .get("symbol")
                            ?.trim()
                            .toUpperCase() ?? yahooSymbol,
                    yahooSymbol,
                    exchange,
                    range,
                    interval,
                    newsCount,
                },

                company: {
                    symbol:
                        meta.symbol ??
                        quoteMatch?.symbol ??
                        yahooSymbol,

                    name:
                        meta.longName ??
                        meta.shortName ??
                        quoteMatch?.longname ??
                        quoteMatch?.shortname ??
                        null,

                    exchange:
                        meta.fullExchangeName ??
                        meta.exchangeName ??
                        quoteMatch?.exchDisp ??
                        quoteMatch?.exchange ??
                        exchange,

                    currency: meta.currency ?? null,

                    instrumentType:
                        meta.instrumentType ??
                        quoteMatch?.quoteType ??
                        null,

                    sector:
                        quoteMatch?.sector ??
                        quoteMatch?.sectorDisp ??
                        null,

                    industry:
                        quoteMatch?.industry ??
                        quoteMatch?.industryDisp ??
                        null,

                    timezone:
                        meta.exchangeTimezoneName ??
                        meta.timezone ??
                        null,
                },

                quote: {
                    price: currentPrice,
                    previousClose,
                    change,
                    changePercent,

                    dayHigh:
                        meta.regularMarketDayHigh ??
                        latestCandle?.high ??
                        null,

                    dayLow:
                        meta.regularMarketDayLow ??
                        latestCandle?.low ??
                        null,

                    volume:
                        meta.regularMarketVolume ??
                        latestCandle?.volume ??
                        null,

                    fiftyTwoWeekHigh:
                        meta.fiftyTwoWeekHigh ??
                        null,

                    fiftyTwoWeekLow:
                        meta.fiftyTwoWeekLow ??
                        null,

                    regularMarketTime:
                        typeof meta.regularMarketTime ===
                        "number"
                            ? new Date(
                                meta.regularMarketTime * 1000,
                            ).toISOString()
                            : null,

                    regularMarketEpochSeconds:
                        meta.regularMarketTime ??
                        null,
                },

                candles,

                corporateActions: {
                    dividends: normalizeDividends(chart),
                    splits: normalizeSplits(chart),
                    capitalGains:
                        normalizeCapitalGains(chart),
                },

                news,
            },

            metadata: {
                source: "Yahoo Finance",
                endpoints: {
                    chart:
                        `${YAHOO_QUERY_2}/v8/finance/chart/{symbol}`,
                    search:
                        `${YAHOO_QUERY_2}/v1/finance/search`,
                },

                candleCount: candles.length,
                newsCount: news.length,
                generatedAt: new Date().toISOString(),
                warnings,

                providers: {
                    chart: createProviderResult(chartResult),
                    search: createProviderResult(searchResult),
                },
            },
        });
    } catch (error) {
        console.error("stock-feed error:", error);

        if (error instanceof ApiError) {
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

        return jsonResponse(
            {
                success: false,
                error: {
                    code: "INTERNAL_SERVER_ERROR",
                    message:
                        error instanceof Error
                            ? error.message
                            : "Unexpected server error.",
                },
                timestamp: new Date().toISOString(),
            },
            500,
        );
    }
});