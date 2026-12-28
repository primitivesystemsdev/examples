// Browser only. Build a fresh provider when the signed-in view changes.
import { exportMethods } from "./provider.mjs";

export function reportMethods(send, currentView) {
  const view = currentView();
  function checkView() {
    if (typeof view !== "string" || !view || currentView() !== view) {
      throw new Error("Account changed. Check the original report in the original account.");
    }
  }
  const methods = exportMethods((path, init) => {
    checkView(); // Also runs before the automatic GET after a dropped POST.
    return send(`/reports${path}`, {
      ...init, mode: "same-origin", credentials: "same-origin", redirect: "error",
      headers: { "X-Report-View": view },
    });
  });

  const guarded = method => async (...args) => {
    const result = await method(...args);
    checkView(); // The session may have changed while reading the reply.
    return result;
  };
  return {
    requestExport: guarded(methods.requestExport),
    getExport: guarded(methods.getExport),
  };
}
