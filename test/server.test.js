const test = require("node:test");
const assert = require("node:assert/strict");
const { io: createClient } = require("socket.io-client");
const { server } = require("../server");

function once(socket, event) {
  return new Promise((resolve) => socket.once(event, resolve));
}

function emitAck(socket, event, payload) {
  return new Promise((resolve) => socket.emit(event, payload, resolve));
}

test("server runs WebSocket chat without a database connection", async (t) => {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  const client = createClient(`http://127.0.0.1:${address.port}`);

  t.after(async () => {
    client.disconnect();
    await new Promise((resolve) => server.close(resolve));
  });

  await once(client, "connect");
  const receivedMessage = once(client, "message");
  const ack = await emitAck(client, "message", "WebSocket is available");
  const message = await receivedMessage;

  assert.equal(ack.success, true);
  assert.equal(message.text, "WebSocket is available");
});
