import { useMemo } from "react";
import { useAuth } from "../lib/auth";
import type { TodoSpace } from "../types";

export const PERSONAL_PREFIX = "personal:";

export function personalSpaceId(userId: string): string {
  return `${PERSONAL_PREFIX}${userId}`;
}

export function isPersonalSpace(spaceId: string): boolean {
  return spaceId.startsWith(PERSONAL_PREFIX);
}

/** The workspaces the person can open: their personal one, then their teams. */
export function useSpaces(): TodoSpace[] {
  const { user } = useAuth();
  return useMemo(() => {
    if (!user) return [];
    return [
      {
        id: personalSpaceId(user.id),
        name: user.displayName || user.username,
        kind: "personal",
        role: "owner",
        avatarUrl: user.avatarUrl,
      },
      ...user.teams.map((team) => ({
        id: team.id,
        name: team.name,
        kind: "team" as const,
        role: team.role,
        avatarUrl: team.avatarUrl,
      })),
    ];
  }, [user]);
}

export function findSpace(spaces: TodoSpace[], spaceId: string) {
  return spaces.find((space) => space.id === spaceId) ?? null;
}
