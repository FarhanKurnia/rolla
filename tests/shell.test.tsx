import { fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, it } from "vitest";
import { routes } from "../src/app/routes";

function openPage(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
}

it("shows the preview without requiring a camera or login", async () => {
  openPage("/");
  expect(await screen.findByRole("heading", { name: "Rolla." })).toBeVisible();
  expect(screen.getByRole("button", { name: "Get started" })).toBeVisible();
});

it("offers a route home from an unknown address", async () => {
  openPage("/missing");
  expect(screen.getByRole("heading", { name: "Page not found" })).toBeVisible();
  fireEvent.click(screen.getByRole("link", { name: "Back to Rolla" }));
  expect(await screen.findByRole("heading", { name: "Rolla." })).toBeVisible();
});

it("offers a clean reload when route loading fails", async () => {
  const router = createMemoryRouter([
    {
      ...routes[0],
      loader: () => {
        throw new Error("Load failed");
      },
      HydrateFallback: () => null,
    },
  ]);
  render(<RouterProvider router={router} />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Rolla couldn’t load this page.",
  );
  expect(screen.getByRole("link", { name: "Reload Rolla" })).toHaveAttribute(
    "href",
    "/",
  );
});
