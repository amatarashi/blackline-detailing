import { services, validate } from "./data.js";
const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)];
const form = $("form"),
  select = $("form select"),
  status = $("[role=status]"),
  dialog = $("#detail"),
  zoom = $("#zoom");
function img(id, alt, preview = false) {
  const sizes =
    preview && String(id).endsWith("1860")
      ? `srcset="assets/images/${id.replace("1860", "1000")}.webp 1000w, assets/images/${id}.webp 1860w" sizes="(max-width:680px) 88vw, 52vw"`
      : "";
  return `<img loading="lazy" src="assets/images/${id}.webp" ${sizes} alt="${alt}">`;
}
const alts = [
  "Полировальная машинка на капоте",
  "Кожаное сиденье",
  "Капли воды на лаке",
  "Оклейка фары",
  "Пенная мойка Audi",
  "Porsche после комплексного ухода",
];
const book = (i) =>
  `<a href="#contact" class="btn" data-book="${i}">Записаться</a>`;
function estimate() {
  const i = select.selectedIndex - 1;
  $("#selection").innerHTML = i >= 0 ? img(pictures[i], alts[i]) : "";
  progress();
  const selected = services.find(([name]) => name === select.value);
  $("#estimate").textContent = selected ? "от " + selected[1] + " BYN" : "";
}
function progress() {
  const active = form.dataset.state === "success" ? 2 : select.value ? 1 : 0;
  all("#steps li").forEach((el, k) =>
    el.classList.toggle("active", k === active),
  );
}
select.onchange = () => {
  estimate();
  if (select.value) choose(select.selectedIndex - 1);
};
function serviceInfo(i) {
  const [name, price, , description, steps] = services[i];
  return `<h3 id="title">${name}</h3><p>${description}</p><ol>${steps.map((step) => `<li>${step}</li>`).join("")}</ol><div class="reserve"><strong>от ${price} BYN</strong>${book(i)}</div>`;
}
const pictures = ["buff", "seat", "water", 3, 4, "carrera"];
const goals = [
  "Вернуть блеск кузову",
  "Очистить салон",
  "Облегчить мойку",
  "Защитить от сколов",
  "Удалить дорожный налёт",
  "Обновить кузов и салон",
];
const picker = $("#goals");
services.forEach(([name, price], i) => {
  select.add(new Option(name, name));
  picker.add(new Option(goals[i], i));
  $("#list").insertAdjacentHTML(
    "beforeend",
    `<button aria-controls="preview"><span>${name}</span><small>от ${price} BYN</small></button>`,
  );
});
function choose(i, sync = true) {
  if (sync && select.selectedIndex !== i + 1) {
    select.selectedIndex = i + 1;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    estimate();
  }
  const [name, price, short] = services[i];
  const buttons = all("#list button");
  buttons.forEach((b, k) => b.setAttribute("aria-pressed", i === k));
  picker.value = i;
  $("#preview").innerHTML =
    img(pictures[i], alts[i]) +
    `<h3>${name}</h3><p>${short}</p><div class="line"><button class="under" aria-haspopup="dialog">Состав работ</button>${book(i)}</div>`;
  $("#preview button").onclick = () => show(serviceInfo(i));
  $("#result").innerHTML = `${name}<small>от ${price} BYN</small>`;
  $("#guide a").dataset.book = i;
}
all("#list button").forEach((b, i) => (b.onclick = () => choose(i)));
picker.onchange = () => choose(+picker.value);
choose(0, false);
const phases = [
  [
    "Сколько лака можно снять при полировке?",
    "Измеряем толщину покрытия в нескольких точках. Если деталь перекрашивали, учитываем это при выборе пасты и круга.",
    "gauge",
    "Замер толщины покрытия",
  ],
  [
    "Как подбираем пасту?",
    "На небольшом участке проверяем результат мягкой полировки. Если следы остались, обсуждаем, какие дефекты можно убрать без лишнего риска для покрытия.",
    "buff",
    "Тестовая полировка",
  ],
  [
    "Что видно под лампой?",
    "Меняем направление света и проверяем лак под разными углами. Так видны мелкие круговые следы, которые легко пропустить при дневном свете.",
    "check",
    "Контроль лака",
  ],
];
function phase(i) {
  all("#phases button").forEach((b, k) =>
    b.setAttribute("aria-pressed", i === k),
  );
  const [title, copy, id, alt] = phases[i];
  $("#story").innerHTML = `<h3>${title}</h3><p>${copy}</p>`;
  $("#process").src = "assets/images/" + id + ".webp";
  $("#process").alt = alt;
}
all("#phases button").forEach((b, i) => (b.onclick = () => phase(i)));
phase(0);
function show(content) {
  $("article").innerHTML = content;
  dialog.showModal();
  dialog.scrollTop = 0;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-book]");
  if (a) {
    e.preventDefault();
    if (location.hash !== "#contact") history.pushState(null, "", "#contact");
    select.value = services[a.dataset.book][0];
    select.dispatchEvent(new Event("input", { bubbles: true }));
    estimate();
    dialog.close();

    form.elements.name.focus({ preventScroll: true });
    form.scrollIntoView({
      block: form.offsetHeight > innerHeight - 100 ? "start" : "center",
    });
  }
  if (e.target.matches(".close")) e.target.closest("dialog").close();
  if (e.target.matches("dialog")) {
    const { top, right, bottom, left } = e.target.getBoundingClientRect();
    if (
      e.clientX < left ||
      e.clientX > right ||
      e.clientY < top ||
      e.clientY > bottom
    )
      e.target.close();
  }
});
const menu = $("#menu");
function toggle(open) {
  menu.setAttribute("aria-expanded", open);
  menu.setAttribute("aria-label", open ? "Закрыть меню" : "Меню");
}
menu.onclick = () => toggle(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", (e) => {
  if (e.target !== menu) toggle(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggle(false);
    menu.focus();
  }
});
$("header").onfocusout = (e) => {
  if (!$("header").contains(e.relatedTarget)) toggle(false);
};
const links = all("header nav a");
function scrollState() {
  const bottom =
    scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const current = bottom
    ? links.at(-1)
    : links.findLast(
        (a) =>
          $(a.hash).getBoundingClientRect().top <=
          $("header").offsetHeight + 30,
      );
  for (const a of links) {
    if (a === current && !a.hasAttribute("aria-current"))
      a.setAttribute("aria-current", "location");
    else if (a !== current) a.removeAttribute("aria-current");
  }
}
addEventListener("scroll", scrollState, { passive: true });
addEventListener("resize", scrollState);
scrollState();
const gallery = [
  ["carrera", "Porsche 911", 1],
  ["seat", "Салон Porsche 911", 2],
  ["silver1860", "Porsche 911 Turbo S", 1],
  [8, "Оптика Porsche", 1],
  [9, "Салон Porsche 911", 2],
  [7, "Mercedes-Benz", 3],
  ["rain1860", "Капот Porsche", 3],
  [6, "BMW M4", 4],
  [10, "Корпус зеркала", 4],
  ["leather1860", "Кожаные сиденья", 2],
  [11, "Porsche 911", 1],
  ["blackline1774", "Porsche 911", 4],
];
const categories = [
  "Все",
  "Полировка",
  "Химчистка",
  "Керамика",
  "Защитная плёнка",
];

const more = $("#more");
function expandPhotos(expanded) {
  const buttons = all("#photos button");
  more.hidden = buttons.length <= 2;
  more.setAttribute("aria-expanded", expanded);
  more.textContent = expanded
    ? "Свернуть"
    : "Все фотографии (" + buttons.length + ")";
  buttons.slice(2).forEach((b) => (b.hidden = !expanded));
}
more.onclick = () => {
  const expand = more.getAttribute("aria-expanded") !== "true";
  expandPhotos(expand);
  if (expand) all("#photos button")[2].focus();
  else $("#work").scrollIntoView();
};
let visible,
  photo = 0;
function filter(n) {
  all("#filters button").forEach((el, i) =>
    el.setAttribute("aria-pressed", i === n),
  );
  visible = gallery.filter((item) => !n || item[2] === n);
  const grid = $(".grid");

  grid.innerHTML = visible
    .map(
      ([id, name, c]) =>
        `<button aria-haspopup="dialog"><span class="frame">${img(id, name, true)}</span><span class="caption">${name}<small>${categories[c]}</small></span></button>`,
    )
    .join("");
  expandPhotos(false);
  all(".grid button").forEach(
    (b, i) =>
      (b.onclick = () => {
        slide(i);
        zoom.showModal();
      }),
  );
}
categories.forEach((s, i) => {
  const b = document.createElement("button");
  b.textContent = s;
  b.onclick = () => filter(i);
  $("#filters").append(b);
});
filter(0);
const faq = [
  [
    "Сколько времени занимает полировка?",
    "На лёгкую полировку обычно уходит несколько часов. Если нужно пройти кузов в несколько этапов, закладывайте один-два дня. Точный срок мастер назовёт после осмотра.",
  ],
  [
    "Как долго служит керамическое покрытие?",
    "В зависимости от состава и ухода срок может составить от нескольких месяцев до нескольких лет. На него влияют пробег, дорожные реагенты и частота моек. Сверяйтесь с рекомендациями производителя состава.",
  ],
  [
    "Нужно ли записываться заранее?",
    "Да. Мастер уточнит состояние автомобиля и зарезервирует время. Дождитесь подтверждения визита перед поездкой.",
  ],
  [
    "Можно ли заказать несколько услуг?",
    "Да. Выберите основную услугу, а остальные перечислите в комментарии. Например, после полировки можно нанести керамику.",
  ],
  [
    "От чего зависит стоимость?",
    "От размера машины, состояния поверхностей и объёма работы. Например, для оклейки бампера и всего кузова нужно разное количество плёнки.",
  ],
  [
    "Как подготовить автомобиль к детейлингу?",
    "Уберите личные вещи из салона и багажника. Сообщите мастеру о перекрашенных деталях, плёнках и защитных составах. Заранее мыть машину обычно не требуется.",
  ],
];
$(".questions").innerHTML = faq
  .map(
    ([q, a], i) =>
      `<button aria-expanded="false" aria-controls="a${i}"><span class="num">0${i + 1}</span>${q}</button><div id="a${i}"><p>${a}</p></div>`,
  )
  .join("");
$(".questions button").setAttribute("aria-expanded", true);
function slide(i) {
  photo = (i + visible.length) % visible.length;
  const [id, name, c] = visible[photo];
  $("#zoom img")
    .getAnimations()
    .forEach((a) => a.cancel());
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    $("#zoom img").animate([{ opacity: 0.55 }, { opacity: 1 }], {
      duration: 180,
    });
  $("#zoom img").src = "assets/images/" + id + ".webp";
  $("#zoom img").alt = name;
  $("#zoom span").textContent = name + " · " + categories[c];
  $("#zoom b").textContent =
    String(photo + 1).padStart(2, "0") +
    " / " +
    String(visible.length).padStart(2, "0");
}
function controls(el, change) {
  el.querySelector(".prev").onclick = () => change(-1);
  el.querySelector(".next").onclick = () => change(1);
  el.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key))
      change(e.key === "ArrowLeft" ? -1 : 1);
  };
  let x, y;
  el.ontouchstart = (e) => {
    x = e.touches[0].clientX;
    y = e.touches[0].clientY;
  };
  el.ontouchend = (e) => {
    const t = e.changedTouches[0],
      dx = t.clientX - x;
    if (Math.abs(dx) > Math.max(45, Math.abs(t.clientY - y)))
      change(dx < 0 ? 1 : -1);
  };
}
controls(zoom, (d) => slide(photo + d));
const range = $("#compare input");
const before = $("#compare img+img"),
  handle = $("#compare i");

function setComparison(value) {
  const amount = Math.max(0, Math.min(100, value));
  range.value = Math.round(amount);
  before.style.clipPath = "inset(0 " + (100 - amount) + "% 0 0)";
  handle.style.left = amount + "%";
}
range.oninput = () => setComparison(+range.value);
let frame, bounds;
function drag(e) {
  if (!range.hasPointerCapture(e.pointerId)) return;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() =>
    setComparison(((e.clientX - bounds.left) / bounds.width) * 100),
  );
}
range.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  e.preventDefault();
  range.focus({ preventScroll: true });
  bounds = range.getBoundingClientRect();
  range.setPointerCapture(e.pointerId);
  drag(e);
};
range.onpointermove = drag;
range.onpointerup = drag;
setComparison(range.value);

const questions = all("#faq button");
questions.forEach(
  (button) =>
    (button.onclick = () => {
      const open = button.getAttribute("aria-expanded") === "false";
      questions.forEach((q) =>
        q.setAttribute("aria-expanded", q === button && open),
      );
    }),
);
$("time").textContent = new Date().getFullYear();
$("#privacy").onclick = () =>
  show(
    '<h3 id="title">Обработка данных</h3><p>В деморежиме предпросмотр формируется в браузере. Введённые данные не отправляются. Используйте только тестовые данные. При подключённой почте сервер проверяет поля и пересылает сведения для ответа на заявку.</p><p>До публикации необходима политика оператора с контактами, сроками хранения и порядком отзыва согласия.</p>',
  );
let live = false;
async function configure() {
  const c = location.hostname.endsWith(".github.io")
    ? {}
    : await fetch("/api/config")
        .then((r) => r.json())
        .catch(() => ({}));
  all("[data-phone]").forEach((el) => {
    el.hidden = !c.phone;
    if (c.phone) {
      const a = document.createElement("a");
      a.href = "tel:" + c.phone.replace(/[^+0-9]/g, "");
      a.textContent = c.phone;
      el.replaceChildren(a);
    }
  });
  $("#address").textContent = c.address || "";
  $("#hours").textContent = c.hours || "";
  all("[data-tg]").forEach((a) => {
    if (c.telegram) {
      a.href = "https://t.me/" + c.telegram;
      a.hidden = false;
    } else {
      a.hidden = true;
    }
  });
  if (c.policy) $("#privacy").onclick = () => location.assign(c.policy);
  live = c.ready === true;
  $("form .hot").disabled = false;
  if (live) $("form .hot").textContent = "Оставить заявку";
  else
    $("#demo").textContent =
      "Демо для портфолио. Введите тестовые данные, чтобы увидеть заявку без отправки.";
}
configure();
estimate();
const phone = form.elements.phone;
phone.onblur = () => {
  const v = phone.value
    .replace(/[ ()-]/g, "")
    .match(/^(?:\+?375|80)?(\d{2})(\d{3})(\d\d)(\d\d)$/);
  if (v) phone.value = "+375 (" + v[1] + ") " + v.slice(2).join("-");
};
form.addEventListener("input", () => {
  if (!send.disabled) {
    status.textContent = "";
    delete form.dataset.state;
    progress();
  }
});
form.addEventListener(
  "invalid",
  () => {
    form.dataset.state = "error";
    status.textContent = "Проверьте выделенное поле.";
  },
  true,
);
phone.addEventListener("input", () => phone.setCustomValidity(""));
form.elements.name.addEventListener("input", () =>
  form.elements.name.setCustomValidity(""),
);
const send = $("form .hot");
form.onsubmit = async (e) => {
  e.preventDefault();
  if (send.disabled) return;
  const data = Object.fromEntries(new FormData(form)),
    error = validate(data);
  if (error) {
    form.dataset.state = "error";
    const field = error.includes("номер")
      ? phone
      : error.includes("имя буквами")
        ? form.elements.name
        : null;
    if (field) {
      field.setCustomValidity(error);
      field.reportValidity();
    }
    status.textContent = error;
    return;
  }
  if (!live) {
    show(
      '<h3 id="title">Предпросмотр заявки</h3><p id="summary"></p><small>Демо-режим. Данные остались в браузере. Визит не забронирован.</small><p><button class="under" id="edit">Вернуться к форме</button></p>',
    );
    $("#summary").textContent = [
      data.car,
      data.service + " · " + $("#estimate").textContent,
      data.name + " · " + data.phone,
      data.comment,
    ]
      .filter(Boolean)
      .join("\n");
    $("#edit").onclick = () => dialog.close();
    return;
  }
  form.dataset.state = "loading";
  form.setAttribute("aria-busy", "true");
  send.disabled = true;
  status.textContent = "Отправляем заявку…";
  try {
    const r = await fetch("/api/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await r.json();
    form.dataset.state = r.ok ? "success" : "error";
    status.textContent = result.message;
    if (r.ok) {
      form.reset();
      estimate();
    }
  } catch {
    form.dataset.state = "error";
    status.textContent =
      "Не удалось подтвердить отправку. Проверьте соединение.";
  } finally {
    form.removeAttribute("aria-busy");
    send.disabled = false;
  }
};
