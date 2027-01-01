/** Browser access/resume checks, not a publisher polling loop. */
export function watchSourceAccess(check: () => void, now = Date.now): () => void {
  let lastCheck = -Infinity;
  let lastTick = now();
  const run = () => {
    if (document.visibilityState === "hidden" || now() - lastCheck < 1000) return;
    lastCheck = now();
    check();
  };
  const visible = () => {
    if (document.visibilityState === "visible") run();
  };
  const heartbeat = window.setInterval(() => {
    const current = now();
    if (current - lastTick > 90_000) run();
    lastTick = current;
  }, 60_000);
  document.addEventListener("visibilitychange", visible);
  window.addEventListener("pageshow", run);
  window.addEventListener("focus", run);
  window.addEventListener("online", run);
  run();
  return () => {
    window.clearInterval(heartbeat);
    document.removeEventListener("visibilitychange", visible);
    window.removeEventListener("pageshow", run);
    window.removeEventListener("focus", run);
    window.removeEventListener("online", run);
  };
}
