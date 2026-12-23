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
      ? `srcset="assets/images/${id.replace("1860", "1000")}.webp 1000w, assets/images/${id}.webp 1860w" sizes="(max-width:680px) 91vw, 70vw"`
      : "";
  return `<img loading="lazy" src="assets/images/${id}.webp" ${sizes} alt="${alt}">`;
}
const alts = [
  "Полировальная машинка на капоте",
  "Кожаное сиденье",
  "Капли воды на лаке",
  "Оклейка передней части автомобиля",
  "Мойка кузова",
  "Audi после комплексного ухода",
];
const book = (i) =>
  `<a href="#contact" class="btn" data-book="${i}">Записаться</a>`;
function estimate() {
  const i = select.selectedIndex - 1;
  $("#selection").innerHTML = i >= 0 ? img(i, alts[i]) : "";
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

const goals = [
  "Вернуть блеск кузову",
  "Очистить салон",
  "Облегчить мойку",
  "Защитить от сколов",
  "Удалить дорожный налёт",
  "Обновить кузов и салон",
];
const picker = $("#goals");
services.forEach(([name, price, short], i) => {
  select.add(new Option(name, name));
  picker.add(new Option(goals[i], i));
  $("#list").insertAdjacentHTML(
    "beforeend",
    `<button aria-haspopup="dialog"><span class="visual">${img(i, "")}</span><span class="service-name">${name}</span><small>от ${price} BYN</small><span class="description">${short}</span></button>`,
  );
});
function choose(i, sync = true) {
  if (sync && select.selectedIndex !== i + 1) {
    select.selectedIndex = i + 1;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    estimate();
  }
  const [name, price] = services[i];
  picker.value = i;
  $("#result").innerHTML = `${name}<small>от ${price} BYN</small>`;
  $("#guide a").dataset.book = i;
}
const serviceNav = $(".service-nav");
let currentService;
function browse(i) {
  currentService = (i + services.length) % services.length;
  serviceNav.querySelector("span").textContent =
    currentService + 1 + " / " + services.length;
  show(
    img(currentService, alts[currentService]) + serviceInfo(currentService),
    true,
  );
}
const preview = $("#preview");
const rows = all("#list button");
function previewService(i) {
  rows.forEach((row, k) => row.classList.toggle("current", i === k));
  preview.setAttribute("aria-label", "Подробнее: " + services[i][0]);
  preview.innerHTML = img(i, alts[i]) + "<span>" + services[i][0] + "</span>";
  preview.onclick = () => browse(i);
}
rows.forEach((row, i) => {
  row.onpointerenter = row.onfocus = () => {
    if (!row.classList.contains("current")) previewService(i);
  };
  row.onclick = () => browse(i);
});
previewService(0);
$("#compact").onclick = () => {
  const compact = $("#list").classList.toggle("compact");
  $("#compact").setAttribute("aria-pressed", compact);
  $("#compact").textContent = compact ? "Показать фото" : "Краткий прайс";
};
picker.onchange = () => choose(+picker.value);
choose(0, false);
const phases = [
  [
    "Диагностика автомобиля",
    "Измеряем толщину покрытия в нескольких точках. Если деталь перекрашивали, учитываем это при выборе пасты и круга.",
    "gauge",
    "Замер толщины покрытия",
  ],
  [
    "Подготовка поверхности",
    "Удаляем дорожный налёт и обезжириваем кузов. На небольшом участке проверяем, какая паста убирает следы моек с минимальным воздействием на лак.",
    "polish",
    "Тестовая полировка",
  ],
  [
    "Финальный контроль",
    "Меняем направление света и проверяем лак под разными углами. Так видны мелкие круговые следы, которые легко пропустить при дневном свете.",
    "inspect",
    "Контроль лака",
  ],
];

phases.forEach(([title, copy, id, alt], i) => {
  $("#story").insertAdjacentHTML(
    "beforeend",
    `<div><h3>${title}</h3><p>${copy}</p></div>`,
  );
  $("#process").insertAdjacentHTML("beforeend", img(id, alt));
});
function phase(i) {
  phases.forEach((_, k) => {
    $("#story").children[k].setAttribute("aria-hidden", i !== k);
    $("#process").children[k].setAttribute("aria-hidden", i !== k);
  });
}
function show(content, browsing = false) {
  serviceNav.hidden = !browsing;
  $("article").innerHTML = content;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (
    a &&
    (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented)
  )
    return;
  if (a) trackDestination(a.hash);
  if (a?.hasAttribute("data-book")) {
    e.preventDefault();
    if (location.hash !== "#contact") history.pushState(null, "", "#contact");
    choose(+a.dataset.book);
    dialog.close();

    form.focus({ preventScroll: true });
    const contact = $("#contact");
    const fits = contact.offsetHeight <= innerHeight - $("header").offsetHeight;
    (fits ? contact : form).scrollIntoView({ block: "start" });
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
let destination, settleTimer;
function markCurrent(current) {
  for (const a of links) {
    if (a === current && !a.hasAttribute("aria-current"))
      a.setAttribute("aria-current", "location");
    else if (a !== current) a.removeAttribute("aria-current");
  }
}
function trackDestination(hash) {
  destination = hash;
  markCurrent(
    links.find((a) => a.hash === (hash === "#guide" ? "#services" : hash)),
  );
  scrollState();
}
function finishScroll() {
  if (!destination) return;
  clearTimeout(settleTimer);
  destination = null;
  scrollState();
}
function scrollState() {
  // Keep the clicked section active until scrolling settles, even on repeated clicks.
  if (destination) {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(finishScroll, 150);
    return;
  }
  const bottom =
    scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const current = bottom
    ? links.at(-1)
    : links.findLast(
        (a) =>
          $(a.hash).getBoundingClientRect().top <=
          $("header").offsetHeight + 30,
      );
  markCurrent(current);
}
for (const event of ["wheel", "touchstart"])
  addEventListener(event, finishScroll, { passive: true });
addEventListener("keydown", (e) => {
  if (
    ["PageDown", "PageUp", "Home", "End", "ArrowUp", "ArrowDown", " "].includes(
      e.key,
    )
  )
    finishScroll();
});
addEventListener("scroll", scrollState, { passive: true });
addEventListener("resize", scrollState);
scrollState();
const gallery = [
  ["silver1860", "Porsche 911 Turbo S", 1],
  [7, "Mercedes-Benz", 3],
  [6, "BMW M4", 4],
  ["leather1860", "Кожаная обивка сидений", 2],
  [9, "Салон Porsche 911", 2],
  [8, "Оптика Porsche", 1],
  ["rain1860", "Капли на капоте", 3],
  [10, "Корпус зеркала", 4],
  [11, "Классический Porsche 911", 1],
  ["carrera", "Porsche 911 Carrera", 1],
  ["seat", "Боковая поддержка кресла", 2],
  ["blackline1774", "Porsche 911 в студии", 4],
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
  more.hidden = buttons.length <= 3;
  more.setAttribute("aria-expanded", expanded);
  more.textContent = expanded
    ? "Свернуть"
    : "Все фотографии (" + buttons.length + ")";
  buttons.slice(3).forEach((b) => (b.hidden = !expanded));
}
more.onclick = () => {
  const expand = more.getAttribute("aria-expanded") !== "true";
  expandPhotos(expand);
  trackDestination("#work");
  if (expand) all("#photos button")[3].focus();
  else $("#work").scrollIntoView();
};
let visible,
  photo = 0;
function filter(n) {
  all("#filters button").forEach((el, i) =>
    el.setAttribute("aria-pressed", i === n),
  );
  visible = gallery.filter((item) => !n || item[2] === n);
  const frames = visible.map(
    ([id, name, c]) =>
      `<button aria-haspopup="dialog"><span class="frame">${img(id, name, true)}</span><span class="caption">${name}<small>${categories[c]}</small></span></button>`,
  );
  $(".lead").hidden = n !== 0;
  $(".lead").innerHTML = n ? "" : frames.splice(0, 3).join("");
  $(".grid").innerHTML = frames.join("");
  $("#film").replaceChildren(
    ...visible.map(([id, name], i) => {
      const button = document.createElement("button");
      button.setAttribute("aria-label", i + 1 + ". " + name);
      button.innerHTML = img(String(id).replace("1860", "1000"), "");
      button.onclick = () => slide(i);
      return button;
    }),
  );
  expandPhotos(false);
  all("#photos button").forEach(
    (b, i) =>
      (b.onclick = () => {
        zoom.showModal();
        slide(i);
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
  const image = $("#zoom .viewer > img");
  const previous =
    image.complete && image.naturalWidth ? image.cloneNode() : null;
  image.src = "assets/images/" + id + ".webp";
  image.alt = name;
  zoom.querySelector(".previous-frame")?.remove();
  if (
    zoom.open &&
    zoom.dataset.viewing &&
    previous &&
    previous.src !== image.src &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    previous.className = "previous-frame";
    previous.alt = "";
    image.after(previous);
    image
      .decode()
      .then(() => {
        if (!previous.isConnected) return;
        const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 240,
          fill: "forwards",
          easing: "ease-out",
        });
        fade.onfinish = () => previous.remove();
      })
      .catch(() => previous.remove());
  }
  zoom.dataset.viewing = "true";
  const strip = $("#film");
  const selected = strip.children[photo];
  for (const button of strip.children)
    button.setAttribute("aria-pressed", button === selected);
  strip.scrollLeft =
    selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
  $("#zoom span").textContent = name + " · " + categories[c];
  $("#zoom b").textContent =
    String(photo + 1).padStart(2, "0") +
    " / " +
    String(visible.length).padStart(2, "0");
}
function controls(el, surface, change) {
  el.querySelector(".prev").onclick = () => change(-1);
  el.querySelector(".next").onclick = () => change(1);
  el.onkeydown = (e) => {
    if (el === dialog && serviceNav.hidden) return;
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      change(e.key === "ArrowLeft" ? -1 : 1);
      if (e.target.closest("#film"))
        $("#film").children[photo].focus({ preventScroll: true });
    }
  };
  swipe(surface, change);
}
function swipe(surface, change) {
  let x, y;
  surface.ontouchstart = (e) => {
    x = e.touches.length === 1 ? e.touches[0].clientX : null;
    y = e.touches[0].clientY;
  };
  surface.ontouchend = (e) => {
    if (x === null || e.touches.length) return;
    const t = e.changedTouches[0],
      dx = t.clientX - x;
    if (Math.abs(dx) > Math.max(45, Math.abs(t.clientY - y)))
      change(dx < 0 ? 1 : -1);
  };
}
controls(zoom, $("#zoom .viewer > img"), (d) => slide(photo + d));
controls(dialog, $("#detail article"), (d) => {
  if (!serviceNav.hidden) browse(currentService + d);
});

function switchPhotos(group, surface, activate) {
  const buttons = all(group + " button");
  let current = 0;
  function selectPhoto(i) {
    current = (i + buttons.length) % buttons.length;
    buttons.forEach((b, k) => b.setAttribute("aria-pressed", k === current));
    activate(current);
  }
  buttons.forEach((button, i) => (button.onclick = () => selectPhoto(i)));
  $(group).onkeydown = (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    selectPhoto(current + (e.key === "ArrowLeft" ? -1 : 1));
    buttons[current].focus({ preventScroll: true });
  };
  swipe($(surface), (d) => selectPhoto(current + d));
  selectPhoto(0);
}
switchPhotos("#phases", "#process", phase);
const checks = [
  [
    "Поведение воды",
    "guide-2",
    "Капли воды на чёрном кузове",
    "Смачиваем кузов и смотрим, как вода собирается в капли. Если на участке остаётся сплошная водяная плёнка, проверяем его повторно.",
  ],
  [
    "Проверка под светом",
    "guide-0",
    "Отражение световых линий на лаке",
    "После полировки меняем угол света. Так легче заметить тонкие царапины и следы полировального круга.",
  ],
  [
    "Края и стыки",
    "guide-3",
    "Укладка плёнки на крыло",
    "После оклейки осматриваем края плёнки на изгибах и стыках. Проверяем, нет ли пузырей, складок и отслоений.",
  ],
];
checks.forEach(([label, id, alt, copy]) => {
  $(".samples").insertAdjacentHTML("beforeend", img(id, alt));
  $(".notes").insertAdjacentHTML(
    "beforeend",
    "<p><strong>" + label + "</strong>" + copy + "</p>",
  );
});
switchPhotos("#checks", ".samples", (i) => {
  checks.forEach((_, k) => {
    $(".samples").children[k].setAttribute("aria-hidden", i !== k);
    $(".notes").children[k].setAttribute("aria-hidden", i !== k);
  });
});
zoom.onclose = () => {
  delete zoom.dataset.viewing;
  zoom.querySelector(".previous-frame")?.remove();
};
const views = all("#views button");
const comparison = $("#compare");
const range = $("#compare input");
const before = $("#compare img+img");

function setComparison(value) {
  const amount = Math.max(0, Math.min(100, value));
  range.value = Math.round(amount);
  views.forEach((button) =>
    button.setAttribute("aria-pressed", button.value === range.value),
  );
  before.style.clipPath = "inset(0 " + (100 - amount) + "% 0 0)";
  comparison.style.setProperty("--split", amount + "%");
  range.setAttribute(
    "aria-valuetext",
    "До мойки " + range.value + "%, после " + (100 - range.value) + "%",
  );
  comparison.classList.toggle("after-only", amount < 12);
  comparison.classList.toggle("before-only", amount > 88);
}
views.forEach(
  (button) =>
    (button.onclick = () => {
      comparison.classList.add("preset");
      setComparison(+button.value);
    }),
);
range.oninput = () => {
  comparison.classList.remove("preset");
  setComparison(+range.value);
};
let frame, bounds, touchStart;
function drag(e) {
  if (!comparison.hasPointerCapture(e.pointerId)) return;
  if (touchStart) {
    const dx = Math.abs(e.clientX - touchStart.x),
      dy = Math.abs(e.clientY - touchStart.y);
    if (dy > 6 && dy > dx) return;
    if (dx < 6 && e.type !== "pointerup") return;
    touchStart = null;
  }
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() =>
    setComparison(((e.clientX - bounds.left) / bounds.width) * 100),
  );
}
comparison.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  e.preventDefault();
  comparison.classList.remove("preset");
  range.focus({ preventScroll: true });
  bounds = comparison.getBoundingClientRect();
  comparison.setPointerCapture(e.pointerId);
  touchStart =
    e.pointerType === "touch" ? { x: e.clientX, y: e.clientY } : null;
  if (!touchStart) drag(e);
};
comparison.onpointermove = drag;
comparison.onpointerup = drag;
comparison.onpointercancel = () => {
  touchStart = null;
  cancelAnimationFrame(frame);
};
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
  if (live) {
    $("form .hot").textContent = "Оставить заявку";
    $("#steps li:last-child").textContent = "Дождитесь звонка мастера";
  } else {
    $("#steps h2").textContent = "Демозапись";
    $("#demo").textContent =
      "Используйте тестовые данные. Заявка останется в браузере, время визита не бронируется.";
  }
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
const messages = {
  service: "Выберите услугу",
  name: "Укажите имя",
  phone: "Введите номер телефона",
  car: "Укажите марку и модель",
};
for (const field of form.querySelectorAll("[required]")) {
  const hint = document.createElement("small");
  hint.setAttribute("aria-live", "polite");
  hint.id = field.name + "-error";
  hint.className = "field-error";
  field.setAttribute("aria-describedby", hint.id);
  field.after(hint);
}
form.addEventListener("input", (e) => {
  e.target.setCustomValidity("");
  e.target.removeAttribute("aria-invalid");
  if (e.target.required) $("#" + e.target.name + "-error").textContent = "";
  if (!send.disabled) {
    status.textContent = "";
    delete form.dataset.state;
    progress();
  }
});
form.addEventListener(
  "invalid",
  (e) => {
    form.dataset.state = "error";
    status.textContent = e.target.validity.customError
      ? e.target.validationMessage
      : "Заполните обязательные поля.";
    e.target.setAttribute("aria-invalid", "true");
    $("#" + e.target.name + "-error").textContent = e.target.validity
      .customError
      ? e.target.validationMessage
      : messages[e.target.name];
  },
  true,
);
const send = $("form .hot");
form.onsubmit = async (e) => {
  e.preventDefault();
  if (send.disabled) return;
  const data = Object.fromEntries(new FormData(form)),
    error = validate(data);
  if (error) {
    form.dataset.state = "error";
    const field =
      [form.elements.name, phone, form.elements.car].find(
        (el) => !el.value.trim(),
      ) ||
      (error.includes("номер")
        ? phone
        : error.includes("имя буквами")
          ? form.elements.name
          : null);
    if (field) {
      field.setCustomValidity(error);
      field.reportValidity();
    }
    status.textContent = error;
    return;
  }
  if (!live) {
    show(
      '<h3 id="title">Проверьте заявку</h3><p id="summary"></p><small>Демо-режим. Данные остались в браузере. Визит не забронирован.</small><div class="demo-actions"><button class="btn" id="confirm">Завершить демо</button><button class="under" id="edit">Изменить</button></div>',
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
    $("#confirm").onclick = () => {
      const price = $("#estimate").textContent;
      form.reset();
      estimate();
      $("article").innerHTML =
        '<div class="receipt">' +
        img("carrera", "Красный Porsche 911 после ухода") +
        '<h3 id="title">Демозаявка оформлена</h3><div class="line"><strong></strong><span></span></div><p>В студии мастер позвонил бы вам для согласования времени. В деморежиме данные не отправлены, визит не забронирован.</p><button class="btn" id="done">Готово</button></div>';
      $(".receipt strong").textContent = data.service;
      $(".receipt span").textContent = price;
      $("#done").onclick = () => dialog.close();
      $("#done").focus();
    };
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
