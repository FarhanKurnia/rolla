import { Link, type RouteObject } from "react-router";
import { Opening } from "../shared/Opening";
import { Setup } from "../features/setup/Setup";

function RouteError() {
  return (
    <main
      className="grid min-h-dvh place-content-center gap-5 p-6 text-center"
      role="alert"
    >
      <h1 className="text-2xl">Rolla couldn’t load this page.</h1>
      <a href="/" className="text-amber-film underline">
        Reload Rolla
      </a>
    </main>
  );
}

function MissingPage() {
  return (
    <main className="grid min-h-dvh place-content-center gap-5 p-6 text-center">
      <h1 className="text-2xl">Page not found</h1>
      <Link to="/" className="text-amber-film underline">
        Back to Rolla
      </Link>
    </main>
  );
}

export const routes: RouteObject[] = [
  {
    ErrorBoundary: RouteError,
    HydrateFallback: Opening,
    children: [
      { index: true, Component: Setup },
      {
        path: "install",
        lazy: async () => ({
          Component: (await import("../features/setup/Install")).Install,
        }),
      },
      {
        path: "camera-test",
        lazy: async () => ({
          Component: (await import("../features/camera-test/CameraTest"))
            .CameraTest,
        }),
      },
      {
        path: "m35-review",
        lazy: async () => ({
          Component: (await import("../features/m35/Review")).Review,
        }),
      },
      {
        path: "m1-review",
        lazy: async () => ({
          Component: (await import("../features/m1/Review")).Review,
        }),
      },
      {
        path: "olympus-review",
        lazy: async () => ({
          Component: (await import("../features/olympus/Review")).Review,
        }),
      },
      { path: "*", Component: MissingPage },
    ],
  },
];
