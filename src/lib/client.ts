import { createApiClient } from "./api";
import { markSessionExpired } from "./session";

/** The browser's API client: one instance, so every request shares the
 *  401 handling that raises the session-expired notice. */
export const api = createApiClient({ onInvalidSession: markSessionExpired });
