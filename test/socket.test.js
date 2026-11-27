const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { io: createClient } = require("socket.io-client");
const setupChat = require("../socket");

function once(socket, event) {
  return new Promise((resolve) => socket.once(event, resolve));
}

function emitAck(socket, event, payload) {
  return new Promise((resolve) => socket.emit(event, payload, resolve));
}

test("messages are broadcast live and invalid messages are not broadcast", async (t) => {
  const server = http.createServer();
  setupChat(server);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}`;
  const sender = createClient(url);
  const receiver = createClient(url);

  t.after(async () => {
    sender.disconnect();
    receiver.disconnect();
    await new Promise((resolve) => server.close(resolve));
  });

  await Promise.all([once(sender, "connect"), once(receiver, "connect")]);

  const validMessage = once(receiver, "message");
  const sendResult = await emitAck(sender, "message", "  Hello live chat!  ");
  const received = await validMessage;

  assert.equal(sendResult.success, true);
  assert.equal(received.text, "Hello live chat!");
  assert.equal(received.senderId, sender.id);
  assert.ok(received.sentAt);

  let receivedInvalidMessage = false;
  const unexpectedMessage = () => {
    receivedInvalidMessage = true;
  };
  receiver.once("message", unexpectedMessage);
  const invalidResult = await emitAck(sender, "message", "   ");

  assert.equal(invalidResult.success, false);
  assert.match(invalidResult.error, /not be empty/);
  await new Promise((resolve) => setTimeout(resolve, 50));
  receiver.off("message", unexpectedMessage);
  assert.equal(receivedInvalidMessage, false);
});
