import { json } from "./cors.js";
import { nodeAdapter } from "./http.js";
import { createHandlers } from "./handlers.js";
import { createMailer } from "./mailer.js";
import { openStore } from "./store.js";

function unavailable(err) {
  const code = err && err.message ? String(err.message) : "";
  return code.indexOf("not configured") !== -1 || code.indexOf("JOIN_STORE") !== -1 || code.indexOf("MAIL_DRIVER") !== -1 || code.indexOf("SUPABASE_URL") !== -1 || code.indexOf("SUPABASE_SERVICE_ROLE_KEY") !== -1;
}

export async function vercelJoinHandler() {
  let handlePromise;

  async function getHandle() {
    if (!handlePromise) {
      handlePromise = openStore().then(function (store) {
        return createHandlers({ store, mailer: createMailer() }).handle;
      }).catch(function (err) {
        handlePromise = null;
        throw err;
      });
    }
    return handlePromise;
  }

  return nodeAdapter(async function (request) {
    try {
      const handle = await getHandle();
      return handle(request);
    } catch (err) {
      if (unavailable(err)) {
        return json(request, 503, { ok: false, code: "unavailable", message: "Join is not configured on this host." });
      }
      return json(request, 500, { ok: false, code: "error", message: "Something went wrong. Try again." });
    }
  });
}
