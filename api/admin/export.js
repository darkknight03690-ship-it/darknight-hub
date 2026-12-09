import { nodeAdapter } from "../../lib/join/http.js";
import { createHandlers } from "../../lib/join/handlers.js";
import { createMailer } from "../../lib/join/mailer.js";
import { openStore } from "../../lib/join/store.js";

let handlersPromise;

async function getHandle() {
  if (!handlersPromise) {
    handlersPromise = openStore().then(function (store) {
      return createHandlers({ store, mailer: createMailer() }).handle;
    });
  }
  return handlersPromise;
}

export default await nodeAdapter(async function (request) {
  const handle = await getHandle();
  return handle(request);
});
