import { afterEach, describe, expect, it, vi } from "vitest";
import { watchSourceAccess } from "./source-lifecycle";
let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
describe("source access lifecycle", () => {
  it("checks on initial access and a restored visible tab, not while hidden", () => {
    let now = 10_000;
    let visibility = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(
      () => visibility as DocumentVisibilityState,
    );
    const check = vi.fn();
    cleanup = watchSourceAccess(check, () => now);
    expect(check).toHaveBeenCalledTimes(1);
    visibility = "hidden";
    now += 2000;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(check).toHaveBeenCalledTimes(1);
    visibility = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("focus"));
    expect(check).toHaveBeenCalledTimes(2);
  });
  it("checks on back navigation and reconnect and removes listeners", () => {
    let now = 10_000;
    const check = vi.fn();
    cleanup = watchSourceAccess(check, () => now);
    now += 2000;
    window.dispatchEvent(new Event("pageshow"));
    now += 2000;
    window.dispatchEvent(new Event("online"));
    expect(check).toHaveBeenCalledTimes(3);
    cleanup();
    now += 2000;
    window.dispatchEvent(new Event("focus"));
    expect(check).toHaveBeenCalledTimes(3);
  });
  it("detects a suspended browser without polling publishers on normal clock ticks", () => {
    vi.useFakeTimers();
    let now = 10_000;
    const check = vi.fn();
    cleanup = watchSourceAccess(check, () => now);
    now += 60_000;
    vi.advanceTimersByTime(60_000);
    expect(check).toHaveBeenCalledTimes(1);
    now += 300_000;
    vi.advanceTimersByTime(60_000);
    expect(check).toHaveBeenCalledTimes(2);
  });
});
