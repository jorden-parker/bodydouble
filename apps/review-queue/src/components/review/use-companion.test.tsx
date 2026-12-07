import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCompanion } from "./use-companion";

function stubNarrow(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches, addEventListener() {}, removeEventListener() {} })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useCompanion", () => {
  it("shows the route and keeps the companion closed until it is asked for", () => {
    stubNarrow(false);
    const { result } = renderHook(() => useCompanion());
    expect(result.current.regionOpen).toEqual({ left: true, right: false });
    act(() => result.current.toggleSide("right"));
    expect(result.current.regionOpen).toEqual({ left: true, right: true });
  });

  it("keeps the route on narrow screens and closes only the companion overlay", () => {
    stubNarrow(true);
    const { result } = renderHook(() => useCompanion());
    expect(result.current.regionOpen).toEqual({ left: true, right: false });
    act(() => result.current.toggleSide("right"));
    expect(result.current.regionOpen).toEqual({ left: true, right: true });
    act(() => result.current.closeOverlays());
    expect(result.current.regionOpen).toEqual({ left: true, right: false });
  });

  it("opens the companion on the Context view when a context view is asked for", () => {
    stubNarrow(false);
    const { result } = renderHook(() => useCompanion());
    act(() => result.current.toggleSide("right"));
    act(() => result.current.showContextView("map"));
    expect(result.current).toMatchObject({ tab: "context", contextView: "map" });
    expect(result.current.regionOpen.right).toBe(true);
  });
});
