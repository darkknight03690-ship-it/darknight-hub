import { sendSmtp } from "./smtp.js";
import { siteUrl } from "./http.js";

export function createMailbox() {
  return [];
}

function fromAddress() {
  return process.env.MAIL_FROM || "desk@localhost";
}

export function buildConfirmEmail(to, confirmToken, unsubToken) {
  const base = siteUrl();
  const confirmUrl = base + "/confirm.html?token=" + encodeURIComponent(confirmToken);
  const unsubUrl = base + "/unsubscribed.html?token=" + encodeURIComponent(unsubToken);
  return {
    to,
    subject: "Confirm you are on the Night Desk",
    text:
      "Join the desk\n\n" +
      "Confirm your email so we can add you to the Night Desk list:\n" +
      confirmUrl +
      "\n\nThis link expires. If you did not ask to join, ignore this message.\n" +
      "Unsubscribe: " + unsubUrl + "\n"
  };
}

export function buildAlreadyEmail(to, unsubToken) {
  const unsubUrl = siteUrl() + "/unsubscribed.html?token=" + encodeURIComponent(unsubToken);
  return {
    to,
    subject: "You are already on the Night Desk",
    text:
      "You are already on the desk.\n\n" +
      "This address is already confirmed. No further action is needed.\n" +
      "Unsubscribe: " + unsubUrl + "\n"
  };
}

export function createMailer(options) {
  const testMode = process.env.JOIN_TEST_MODE === "1";
  const driver = (options && options.driver) || process.env.MAIL_DRIVER || (testMode ? "memory" : "");
  if (!driver) throw new Error("MAIL_DRIVER is not configured");
  const mailbox = (options && options.mailbox) || createMailbox();
  const keepMailbox = driver === "memory" || driver === "log";

  async function send(message) {
    const record = {
      id: String(mailbox.length + 1),
      at: new Date().toISOString(),
      to: message.to,
      subject: message.subject,
      text: message.text
    };
    if (keepMailbox) mailbox.push(record);

    if (driver === "memory" || driver === "log") {
      return record;
    }
    if (driver === "smtp") {
      await sendSmtp({
        host: process.env.MAIL_HOST || "127.0.0.1",
        port: process.env.MAIL_PORT || "54325",
        from: fromAddress(),
        to: message.to,
        subject: message.subject,
        text: message.text
      });
      return record;
    }
    if (driver === "resend") {
      const key = process.env.RESEND_API_KEY;
      if (!key) throw new Error("RESEND_API_KEY is not configured");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: fromAddress(),
          to: [message.to],
          subject: message.subject,
          text: message.text
        })
      });
      if (!response.ok) {
        const err = new Error("resend_error");
        err.status = response.status;
        throw err;
      }
      return record;
    }
    throw new Error("Unknown MAIL_DRIVER: " + driver);
  }

  return {
    driver,
    mailbox,
    send,
    lastTo: function (to) {
      for (let i = mailbox.length - 1; i >= 0; i--) {
        if (mailbox[i].to === to) return mailbox[i];
      }
      return null;
    }
  };
}
