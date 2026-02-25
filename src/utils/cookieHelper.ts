import Cookies from "universal-cookie";
interface CookieSetOptions {
  path?: string;
  expires?: Date;
  maxAge?: number;
  domain?: string;
  secure?: boolean;
  httpOnly?: boolean;
  sameSite?: boolean | "none" | "lax" | "strict";
  partitioned?: boolean;
}

const cookies = new Cookies();

const isLocalhost = () => {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
};

const defaultOptions: Partial<CookieSetOptions> = {
  path: "/",
  domain: undefined, // Don't restrict domain - allow cross-domain access
  secure: !isLocalhost(),
  sameSite: isLocalhost() ? "lax" : "none", // 'none' is needed for cross-domain with secure
};

export const setCookie = (
  name: string,
  value: string,
  options: Partial<CookieSetOptions> = {},
): void => {
  cookies.set(name, value, { ...defaultOptions, ...options });
};

export const getCookie = (name: string): string | undefined => {
  return cookies.get(name);
};

export const removeCookie = (
  name: string,
  options: Partial<CookieSetOptions> = {},
): void => {
  cookies.remove(name, { ...defaultOptions, ...options });
};
