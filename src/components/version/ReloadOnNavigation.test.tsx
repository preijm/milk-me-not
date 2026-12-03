import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, MemoryRouter, useNavigate } from "react-router-dom";

const version = vi.hoisted(() => ({ buildIsStale: true, deployedBuildId: "bbbb" }));
vi.mock("@/contexts/VersionContext", () => ({ useVersion: () => version }));

const { ReloadOnNavigation } = await import("./ReloadOnNavigation");

const reload = vi.fn();
const realLocation = window.location;

function Nav() {
  const navigate = useNavigate();
  return (
    <>
      <Link to="/feed">Feed</Link>
      <Link to="/about">About</Link>
      <button onClick={() => navigate("/feed")}>Redirect</button>
      <button onClick={() => navigate(-1)}>Back</button>
    </>
  );
}

const show = (path = "/results") =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <ReloadOnNavigation />
        <Nav />
      </MemoryRouter>
    </QueryClientProvider>,
  );
const click = (text: string) => fireEvent.click(screen.getByText(text));

describe("ReloadOnNavigation", () => {
  beforeEach(() => {
    reload.mockClear();
    sessionStorage.clear();
    version.buildIsStale = true;
    vi.stubGlobal("location", {
      origin: realLocation.origin,
      href: realLocation.href,
      reload,
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("reloads once when a link is followed in a stale tab", () => {
    show();
    expect(reload).not.toHaveBeenCalled();
    click("Feed");
    expect(reload).toHaveBeenCalledTimes(1);
    click("About");
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does nothing when the tab is current", () => {
    version.buildIsStale = false;
    show();
    click("Feed");
    expect(reload).not.toHaveBeenCalled();
  });

  it("leaves the app's own redirects and Back alone", () => {
    show();
    click("Redirect");
    click("Back");
    expect(reload).not.toHaveBeenCalled();
  });

  it("waits when leaving a page with a form", () => {
    show("/add");
    click("Feed");
    expect(reload).not.toHaveBeenCalled();
    click("About");
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
