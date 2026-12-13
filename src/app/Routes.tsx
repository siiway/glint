import { useEffect } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "../i18n";
import { api } from "../lib/client";
import { queryKeys } from "../lib/queryKeys";
import { useAuth } from "../lib/auth";
import { useSpaces } from "../hooks/useSpaces";
import { useSets } from "../hooks/useSets";

const LAST_SPACE_KEY = "glint_last_space";

// eslint-disable-next-line react-refresh/only-export-components
export function useRememberSpace(spaceId: string) {
  useEffect(() => {
    if (!spaceId) return;
    try {
      localStorage.setItem(LAST_SPACE_KEY, spaceId);
    } catch {
      // ignore
    }
  }, [spaceId]);
}

export function LandingRedirect() {
  const { user, loading } = useAuth();
  const spaces = useSpaces();
  const { t } = useI18n();

  if (loading) {
    return <div className="glint-center">{t.loading}</div>;
  }
  if (!user) return <Navigate to="/login" replace />;

  let last: string | null = null;
  try {
    last = localStorage.getItem(LAST_SPACE_KEY);
  } catch {
    last = null;
  }
  const space = spaces.find((entry) => entry.id === last) ?? spaces[0];
  if (!space) return <Navigate to="/not-authorized" replace />;
  return <Navigate to={`/space/${encodeURIComponent(space.id)}`} replace />;
}

export function SpaceRedirect() {
  const { spaceId = "" } = useParams<{ spaceId: string }>();
  const { data, isLoading } = useSets(spaceId);
  const { t } = useI18n();
  useRememberSpace(spaceId);
  const { data: permissions } = useQuery({
    queryKey: queryKeys.effectivePermissions(spaceId),
    queryFn: () => api.permissionsMe(spaceId),
    enabled: !!spaceId,
  });
  void permissions;

  if (isLoading) {
    return <div className="glint-center">{t.loading}</div>;
  }
  if (data?.sets.length) {
    return (
      <Navigate
        to={`/space/${encodeURIComponent(spaceId)}/set/${encodeURIComponent(data.sets[0]!.id)}`}
        replace
      />
    );
  }
  return (
    <Navigate
      to={`/space/${encodeURIComponent(spaceId)}/settings/preferences`}
      replace
    />
  );
}

export function ErrorElement() {
  const { t } = useI18n();
  return (
    <div className="glint-center">
      <div className="glint-empty">
        <h2 className="glint-empty-title">{t.saveFailed}</h2>
        <p className="glint-muted">{t.todoLoadingTodos}</p>
        <button
          type="button"
          className="glint-button-primary"
          onClick={() => window.location.reload()}
        >
          {t.refreshList}
        </button>
      </div>
    </div>
  );
}
