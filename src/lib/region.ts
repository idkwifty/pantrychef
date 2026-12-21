import { getLocales } from "expo-localization";

export const SUPPORTED_REGION_CODES = [
  "DE", "UA", "PL", "AT", "CH", "NL", "BE", "FR", "ES", "IT", "PT", "GB", "IE",
  "CZ", "SK", "HU", "RO", "BG", "GR", "SE", "NO", "DK", "FI", "US", "CA", "MX",
  "BR", "AU", "NZ", "TR", "JP", "KR", "IN", "AE", "IL", "GE", "MD", "LT", "LV", "EE",
  "HR", "SI", "RS", "BA", "ME", "MK", "AL", "IS", "LU", "CY", "MT", "SG", "TH", "PH",
] as const;

export function getDefaultRegionCode() {
  return getLocales()[0]?.regionCode?.toUpperCase() ?? "";
}

export function getRegionName(regionCode: string, language: string) {
  try {
    return new Intl.DisplayNames([language], { type: "region" }).of(regionCode) ?? regionCode;
  } catch {
    return regionCode;
  }
}
