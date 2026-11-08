/**
 * External service endpoints used by the active Digital Me Edge Function.
 * Credentials and provider selection remain environment-controlled elsewhere.
 */
export const API_URLS = {
  llm: {
    openaiChatCompletions: "https://api.openai.com/v1/chat/completions",
  },
  search: {
    braveWeb: "https://api.search.brave.com/res/v1/web/search",
    braveImages: "https://api.search.brave.com/res/v1/images/search",
    googleCustomSearch: "https://www.googleapis.com/customsearch/v1",
  },
  movie: {
    tmdbApi: "https://api.themoviedb.org/3",
    tmdbImages: "https://image.tmdb.org/t/p",
    tmdbWeb: "https://www.themoviedb.org",
  },
} as const;

export const isHttpsUrl = (value: string): boolean => {
  try {
    return new URL(value).protocol === "https:";
  } catch (_error) {
    return false;
  }
};

export const validateApiUrls = (): string[] =>
  Object.values(API_URLS)
    .flatMap((group) => Object.values(group))
    .filter((url) => !isHttpsUrl(url));
