/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense, type ReactNode } from "react";
import { LoadingPage } from "@siiway/ui-react";
import type { RouteObject } from "react-router-dom";
import { Shell } from "../components/shell/Shell";
import { AppGate, InitGate, SharedGate } from "./Gates";
import { ErrorElement, LandingRedirect, SpaceRedirect } from "./Routes";
import { InitPage } from "../components/pages/InitPage";
import {
  CallbackPage,
  LoginFailedPage,
  LoginPage,
  NotFoundPage,
  NotAuthorizedPage,
} from "../components/pages/AuthPages";

const TodoSetPage = lazy(() =>
  import("../components/todo/TodoSetPage").then((m) => ({
    default: m.TodoSetPage,
  })),
);
const AssignedPage = lazy(() =>
  import("../components/todo/AssignedPage").then((m) => ({
    default: m.AssignedPage,
  })),
);
const SettingsRoute = lazy(() =>
  import("../components/settings/SettingsRoute").then((m) => ({
    default: m.SettingsRoute,
  })),
);
const SharedPage = lazy(() =>
  import("../components/pages/SharedPage").then((m) => ({
    default: m.SharedPage,
  })),
);

function Deferred({ children }: { children: ReactNode }) {
  return <Suspense fallback={<LoadingPage />}>{children}</Suspense>;
}

export const routes: RouteObject[] = [
  { path: "/login", element: <LoginPage />, errorElement: <ErrorElement /> },
  {
    path: "/login-failed",
    element: <LoginFailedPage />,
    errorElement: <ErrorElement />,
  },
  {
    path: "/callback",
    element: <CallbackPage />,
    errorElement: <ErrorElement />,
  },
  {
    path: "/not-authorized",
    element: <NotAuthorizedPage />,
    errorElement: <ErrorElement />,
  },
  {
    path: "/init",
    element: (
      <InitGate>
        <InitPage onComplete={() => window.location.reload()} />
      </InitGate>
    ),
    errorElement: <ErrorElement />,
  },
  {
    path: "/shared/:token",
    element: (
      <SharedGate>
        <Deferred>
          <SharedPage />
        </Deferred>
      </SharedGate>
    ),
    errorElement: <ErrorElement />,
  },
  {
    path: "/",
    element: (
      <AppGate>
        <Shell>
          <LandingRedirect />
        </Shell>
      </AppGate>
    ),
    errorElement: <ErrorElement />,
  },
  {
    path: "/space/:spaceId",
    element: (
      <AppGate>
        <Shell>
          <SpaceRedirect />
        </Shell>
      </AppGate>
    ),
    errorElement: <ErrorElement />,
  },
  {
    path: "/space/:spaceId/set/:setId",
    element: (
      <AppGate>
        <Shell>
          <Deferred>
            <TodoSetPage />
          </Deferred>
        </Shell>
      </AppGate>
    ),
    errorElement: <ErrorElement />,
  },
  {
    path: "/space/:spaceId/assigned",
    element: (
      <AppGate>
        <Shell>
          <Deferred>
            <AssignedPage />
          </Deferred>
        </Shell>
      </AppGate>
    ),
    errorElement: <ErrorElement />,
  },
  {
    path: "/space/:spaceId/settings/:section",
    element: (
      <AppGate>
        <Shell>
          <Deferred>
            <SettingsRoute />
          </Deferred>
        </Shell>
      </AppGate>
    ),
    errorElement: <ErrorElement />,
  },
  { path: "*", element: <NotFoundPage />, errorElement: <ErrorElement /> },
];
