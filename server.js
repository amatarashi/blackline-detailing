import express from "express";
import { rateLimit } from "express-rate-limit";
import nodemailer from "nodemailer";
import { validate } from "./public/data.js";
import { fileURLToPath, pathToFileURL } from "node:url";

export function createApp(env = process.env, mail) {
  const app = express();
  app.disable("x-powered-by");
  const {
    SMTP_HOST,
    SMTP_PORT = "587",
    SMTP_USER,
    SMTP_PASS,
    MAIL_FROM,
    MAIL_TO,
    TELEGRAM,
    PHONE,
    ADDRESS,
    HOURS,
    POLICY_URL,
  } = env;
  const ready = Boolean(
    SMTP_HOST && SMTP_USER && SMTP_PASS && MAIL_FROM && MAIL_TO,
  );
  const transport =
    mail ||
    (ready &&
      nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT),
        secure: SMTP_PORT === "465",
        requireTLS: true,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 20000,
      }));
  app.use((req, res, next) => {
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
    );
    next();
  });
  app.get("/api/config", (req, res) =>
    res.json({
      ready,
      telegram: /^[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(TELEGRAM || "")
        ? TELEGRAM
        : null,
      phone: PHONE,
      address: ADDRESS,
      hours: HOURS,
      policy: POLICY_URL?.startsWith("https://") ? POLICY_URL : null,
    }),
  );
  app.post(
    "/api/book",
    rateLimit({
      windowMs: 600000,
      limit: 5,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: "Слишком много попыток. Повторите через 10 минут." },
    }),
    express.json({ limit: "12kb" }),
    async (req, res) => {
      const error = validate(req.body);
      if (error) return res.status(400).json({ message: error });
      if (!ready)
        return res
          .status(503)
          .json({
            message: "Заявка не отправлена. Почта студии не подключена.",
          });
      const { name, phone, car, service, comment } = req.body;
      try {
        await transport.sendMail({
          from: MAIL_FROM,
          to: MAIL_TO,
          subject: "BLACKLINE | " + service,
          text: [
            "Имя: " + name,
            "Телефон: " + phone,
            "Автомобиль: " + car,
            "Услуга: " + service,
            "Комментарий: " + (comment || ""),
          ].join("\n"),
        });
        res.json({
          message: "Заявка отправлена. Время визита согласуем отдельно.",
        });
      } catch {
        res
          .status(502)
          .json({
            message: "Не удалось подтвердить отправку. Попробуйте позже.",
          });
      }
    },
  );
  app.use(express.static(fileURLToPath(new URL("./public/", import.meta.url))));
  app.use((err, req, res, next) =>
    res
      .status(err.status === 413 ? 413 : 400)
      .json({ message: "Проверьте формат и размер заявки." }),
  );
  return app;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  createApp().listen(
    Number(process.env.PORT || 3088),
    process.env.HOST || "127.0.0.1",
  );

