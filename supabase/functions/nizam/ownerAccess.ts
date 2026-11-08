const OWNER_TOKEN_ENV = "DIGITAL_NIZAM_OWNER_TOKEN";

export const isOwnerAuthenticated = (
  req: Request,
  configuredToken = Deno.env.get(OWNER_TOKEN_ENV),
): boolean => {
  if (!configuredToken) return false;
  return req.headers.get("authorization") === `Bearer ${configuredToken}`;
};

export const ownerAccessConfiguration = OWNER_TOKEN_ENV;
