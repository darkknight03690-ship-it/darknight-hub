import net from "node:net";

function write(socket, line) {
  return new Promise(function (resolve, reject) {
    socket.write(line + "\r\n", function (err) {
      if (err) reject(err);
      else resolve();
    });
  });
}

function readReply(socket) {
  return new Promise(function (resolve, reject) {
    let buf = "";
    function onData(chunk) {
      buf += chunk.toString("utf8");
      const lines = buf.split(/\r?\n/);
      if (lines.length < 2) return;
      const last = lines[lines.length - 2] || "";
      if (/^\d{3} /.test(last) || /^\d{3}-/.test(last) && /^\d{3} /.test(lines.filter(Boolean).pop() || "")) {
        const complete = lines.filter(Boolean);
        const codeLine = complete.reverse().find(function (l) { return /^\d{3} /.test(l); });
        socket.off("data", onData);
        socket.off("error", onErr);
        resolve(codeLine || last);
      }
    }
    function onErr(err) {
      socket.off("data", onData);
      reject(err);
    }
    socket.on("data", onData);
    socket.once("error", onErr);
  });
}

export async function sendSmtp(options) {
  const host = options.host;
  const port = Number(options.port || 25);
  const from = options.from;
  const to = options.to;
  const subject = options.subject;
  const text = options.text;
  const timeoutMs = options.timeoutMs || 8000;

  await new Promise(function (resolve, reject) {
    const socket = net.createConnection({ host, port });
    const timer = setTimeout(function () {
      socket.destroy();
      reject(new Error("SMTP timeout"));
    }, timeoutMs);
    socket.setEncoding("utf8");
    socket.once("error", function (err) {
      clearTimeout(timer);
      reject(err);
    });
    socket.once("connect", async function () {
      try {
        await readReply(socket);
        await write(socket, "EHLO nightdesk");
        await readReply(socket);
        await write(socket, "MAIL FROM:<" + from + ">");
        await readReply(socket);
        await write(socket, "RCPT TO:<" + to + ">");
        await readReply(socket);
        await write(socket, "DATA");
        await readReply(socket);
        const payload = [
          "From: Night Desk <" + from + ">",
          "To: <" + to + ">",
          "Subject: " + subject.replace(/\r|\n/g, " "),
          "MIME-Version: 1.0",
          "Content-Type: text/plain; charset=utf-8",
          "",
          text.replace(/\r\n/g, "\n").replace(/\n/g, "\r\n"),
          "."
        ].join("\r\n");
        await write(socket, payload);
        await readReply(socket);
        await write(socket, "QUIT");
        clearTimeout(timer);
        socket.end();
        resolve();
      } catch (err) {
        clearTimeout(timer);
        socket.destroy();
        reject(err);
      }
    });
  });
}
