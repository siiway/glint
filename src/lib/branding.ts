import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./queryKeys";
import { setDocumentSiteName } from "./documentTitle";
import type { Branding } from "./api";

/** The site's name and logo, cached, and applied to the tab's base title. */
export function useBranding(): Branding | undefined {
  const query = useQuery({
    queryKey: queryKeys.branding,
    queryFn: () => api.initBranding(),
    staleTime: 300_000,
  });
  const siteName = query.data?.site_name;
  useEffect(() => {
    if (siteName) setDocumentSiteName(siteName);
  }, [siteName]);
  return query.data;
}

export function siteNameOf(branding: Branding | undefined): string {
  return branding?.site_name?.trim() || "Glint";
}
