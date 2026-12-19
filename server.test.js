import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./server.js";
import { once } from "node:events";
const data = {
  name: "Тест",
  phone: "+375 (29) 123-45-67",
  car: "Audi",
  service: "Полировка кузова",
};
const env = {
  SMTP_HOST: "localhost",
  SMTP_USER: "test",
  SMTP_PASS: "example",
  MAIL_FROM: "from@example.test",
  MAIL_TO: "to@example.test",
};
async function start(t, config = {}, transport) {
  const server = createApp(config, transport).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  return (body) =>
    fetch("http://127.0.0.1:" + server.address().port + "/api/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
}
test("Проверка полей, ловушка спама и лимит", async (t) => {
  const post = await start(t);
  for (const patch of [
    { phone: "123" },
    { service: "Другое" },
    { website: "spam" },
    { comment: "x".repeat(1001) },
    { name: [] },
  ])
    assert.equal((await post({ ...data, ...patch })).status, 400);
  assert.equal((await post(data)).status, 429);
});
test("Почта отключена", async (t) =>
  assert.equal((await (await start(t))(data)).status, 503));
test("Письмо отправляется только на адрес студии", async (t) => {
  let message;
  const post = await start(t, env, { sendMail: (m) => (message = m) });
  assert.equal((await post(data)).status, 200);
  assert.equal(message.to, env.MAIL_TO);
  assert.ok(message.text.includes(data.phone));
});
test("Ошибка SMTP", async (t) => {
  const post = await start(t, env, {
    sendMail() {
      throw Error("private");
    },
  });
  const res = await post(data);
  assert.equal(res.status, 502);
  assert.ok(!(await res.text()).includes("private"));
});
