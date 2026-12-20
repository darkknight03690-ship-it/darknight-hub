(() => {
  const origin = window.parent === window ? window.location.origin : document.referrer ? new URL(document.referrer).origin : window.location.origin;
  const pending = new Map();
  window.NightDesk = {
    getUser() {
      const requestId = crypto.randomUUID();
      return new Promise((resolve) => {
        pending.set(requestId, resolve);
        window.parent.postMessage({ type: "nd:getUser", requestId }, origin);
      });
    },
    requestPost(text) {
      window.parent.postMessage({ type: "nd:requestPost", text: String(text || "").slice(0, 400) }, origin);
    },
  };
  window.addEventListener("message", (event) => {
    if (event.origin !== origin) return;
    const data = event.data || {};
    if (data.type === "nd:user" && pending.has(data.requestId)) {
      pending.get(data.requestId)(data.user);
      pending.delete(data.requestId);
    }
  });
})();
