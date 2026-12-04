/* Real gallery: iOS-inspired library, collections and photo inspector. */
let currentGalleryCharId = null;
const galState = {
  tab: "library",
  filter: "all",
  query: "",
  sort: "new",
  select: false,
  selected: new Set(),
  viewer: null,
  info: false,
};
const galIcons = {
  back: '<path d="m15 5-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  photo:
    '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',
  albums:
    '<rect x="8" y="7" width="13" height="14" rx="3"/><path d="M16 4H6a3 3 0 0 0-3 3v10"/>',
  heart:
    '<path d="M20.8 5.8a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.4a5.5 5.5 0 0 0 0-7.8Z"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  sort: '<path d="M8 3v18m-4-4 4 4 4-4M16 21V3m-4 4 4-4 4 4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  share: '<path d="M12 16V2m-4 4 4-4 4 4M7 10H4v12h16V10h-3"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
};
function galIcon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${galIcons[name] || galIcons.photo}</svg>`;
}
function galEsc(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function galUrl(v) {
  return /^(https?:\/\/|data:image\/(?:png|jpe?g|webp|gif|avif|heic)[;,]|blob:|\.?\.?\/)/i.test(
    String(v),
  )
    ? String(v)
    : "";
}
function galChats() {
  return typeof chatList !== "undefined" && Array.isArray(chatList)
    ? chatList
    : [];
}
function galKey(chat, photo) {
  return JSON.stringify([String(chat.id), String(photo.id)]);
}
function galItems(deleted = false) {
  return galChats().flatMap((chat) =>
    (chat[deleted ? "galleryDeleted" : "gallery"] || []).map((photo) => ({
      chat,
      photo,
      key: galKey(chat, photo),
    })),
  );
}
function galDate(photo) {
  const n = Number(photo.createdAt || photo.id);
  return n > 946684800000 && Number.isFinite(n) ? new Date(n) : null;
}
function galDateText(photo) {
  const d = galDate(photo);
  return d
    ? d.toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "日期未知";
}
function galVisible() {
  let a = galItems(galState.filter === "trash");
  if (currentGalleryCharId !== null)
    a = a.filter((x) => String(x.chat.id) === String(currentGalleryCharId));
  if (galState.filter === "favorites") a = a.filter((x) => x.photo.favorite);
  if (galState.filter === "viewed") a = a.filter((x) => x.photo.lastViewedAt);
  const q = galState.query.trim().toLowerCase();
  if (q)
    a = a.filter((x) =>
      (
        x.chat.name +
        " " +
        (x.photo.description || "") +
        " " +
        galDateText(x.photo)
      )
        .toLowerCase()
        .includes(q),
    );
  a.sort((a, b) =>
    galState.filter === "viewed"
      ? (b.photo.lastViewedAt || 0) - (a.photo.lastViewedAt || 0)
      : (Number(b.photo.createdAt || b.photo.id) || 0) -
        (Number(a.photo.createdAt || a.photo.id) || 0),
  );
  if (galState.sort === "old") a.reverse();
  return a;
}
function galBtn(action, icon, label, extra = "") {
  return `<button type="button" data-gal="${action}" aria-label="${label}" ${extra}>${galIcon(icon)}</button>`;
}
function initGalleryApp() {
  if (document.getElementById("galleryAppPage")) return;
  document.body.insertAdjacentHTML(
    "beforeend",
    `<section id="galleryAppPage" aria-label="真实相册"><div id="galMain"></div><input id="gal-upload-input" type="file" accept="image/*" multiple hidden><div id="galLayer"></div></section>`,
  );
  const page = document.getElementById("galleryAppPage");
  page.addEventListener("submit", (e) => e.preventDefault());
  page.addEventListener("click", galClick);
  page
    .querySelector("#gal-upload-input")
    .addEventListener("change", handleGalFile);
  page.addEventListener("input", (e) => {
    if (e.target.id === "galSearch") {
      galState.query = e.target.value;
      renderPhotoWall();
    }
  });
  page.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (document.getElementById("galLayer").innerHTML) galCloseSheet();
      else if (galState.viewer) galCloseViewer();
      else if (galState.select) {
        galState.select = false;
        galState.selected.clear();
        renderGalInterface();
      }
    }
  });
}
function openGalleryApp() {
  initGalleryApp();
  document.getElementById("appOverlay")?.classList.add("active");
  ["chatAppPage", "genericAppPage", "forumPage"].forEach((id) => {
    const e = document.getElementById(id);
    if (e) e.style.display = "none";
  });
  document.getElementById("galleryAppPage").style.display = "flex";
  currentGalleryCharId = null;
  Object.assign(galState, {
    tab: "library",
    filter: "all",
    query: "",
    select: false,
    viewer: null,
    info: false,
    search: false,
  });
  galState.selected.clear();
  galCloseSheet();
  renderGalInterface();
}
function exitGalleryApp() {
  galState.viewer = null;
  galCloseSheet();
  document.getElementById("galleryAppPage").style.display = "none";
  if (typeof closeApp === "function") closeApp();
  else document.getElementById("appOverlay")?.classList.remove("active");
}
function renderGalInterface() {
  const main = document.getElementById("galMain");
  if (!main) return;
  const collection = galState.tab === "collections";
  const chat = galChats().find(
    (c) => String(c.id) === String(currentGalleryCharId),
  );
  const title = collection
    ? "精选集"
    : galState.filter === "favorites"
      ? "个人收藏"
      : galState.filter === "trash"
        ? "最近删除"
        : galState.filter === "viewed"
          ? "最近查看"
          : chat?.name || "图库";
  main.innerHTML = `<div class="gal-scroll-view"><header class="gal-header"><div class="gal-topline">${galBtn("exit", "back", "返回桌面")}<div class="gal-head-actions">${galBtn("add", "plus", "添加照片")}${!collection ? galBtn("sort", "sort", "排序和筛选") + '<button type="button" class="gal-select" data-gal="select">' + (galState.select ? "完成" : "选择") + "</button>" : ""}</div></div><h1>${galEsc(title)}</h1><div class="gal-subtitle">${collection ? `${galChats().length} 个相簿` : galDateText(galVisible()[0]?.photo || {})}</div></header>${galState.search ? '<div class="gal-search"><input id="galSearch" type="search" placeholder="搜索照片、描述或相簿" aria-label="搜索照片" value="' + galEsc(galState.query) + '"><button data-gal="search-close">取消</button></div>' : ""}${collection ? galCollections() : '<div id="galPhotoGrid" class="gal-photo-grid"></div><div id="galCount" class="gal-count"></div>'}</div><nav class="gal-bottom" aria-label="相册导航"><div class="gal-tabbar gal-glass"><button data-gal="library" class="${collection ? "" : "active"}">${galIcon("photo")}图库</button><button data-gal="collections" class="${collection ? "active" : ""}">${galIcon("albums")}精选集</button></div><button data-gal="search" class="gal-glass gal-search-button" aria-label="搜索">${galIcon("search")}</button></nav>${galState.select ? '<div class="gal-selection gal-glass"><span id="galSelectedCount"></span><button data-gal="batch-favorite">收藏</button><button data-gal="batch-delete">' + (galState.filter === "trash" ? "恢复" : "删除") + "</button></div>" : ""}`;
  if (!collection) renderPhotoWall();
}
function galCollections() {
  const items = galItems();
  const tiles = [
    ["recent", "download", "最近保存"],
    ["favorites", "heart", "个人收藏"],
    ["viewed", "clock", "最近查看"],
    ["trash", "trash", "最近删除"],
  ];
  return `<div class="gal-collections"><h2>置顶精选集</h2><div class="gal-pinned">${tiles.map(([a, i, t]) => `<button data-gal="${a}">${galIcon(i)}<span>${t}</span></button>`).join("")}</div><h2>相簿 <span>${galChats().length}</span></h2><div class="gal-albums">${galChats()
    .map((c, i) => {
      const photos = c.gallery || [],
        cover = photos[photos.length - 1];
      return `<button data-gal="album" data-index="${i}"><div class="gal-album-cover">${cover ? `<img src="${galEsc(galUrl(cover.url))}" alt="${galEsc(c.name)}的相簿" loading="lazy">` : galIcon("albums")}</div><strong>${galEsc(c.name)}</strong><span>${photos.length} 张</span></button>`;
    })
    .join(
      "",
    )}</div>${!galChats().length ? '<p class="gal-empty">暂无相簿，请先创建聊天角色。</p>' : ""}${
    items.length
      ? '<h2>最近几天</h2><div class="gal-days">' +
        [...new Set(items.map((x) => galDateText(x.photo)))]
          .slice(0, 4)
          .map((d, i) => {
            const x = items
              .filter((x) => galDateText(x.photo) === d)
              .slice(-1)[0];
            return `<button data-gal="day" data-date="${galEsc(d)}"><img src="${galEsc(galUrl(x.photo.url))}" alt="${galEsc(d)}" loading="lazy"><span>${galEsc(d)}</span></button>`;
          })
          .join("") +
        "</div>"
      : ""
  }</div>`;
}
function renderPhotoWall() {
  const grid = document.getElementById("galPhotoGrid");
  if (!grid) return;
  const a = galVisible();
  grid.innerHTML =
    a
      .map(
        (x, i) =>
          `<button class="gal-photo ${galState.selected.has(x.key) ? "selected" : ""}" data-gal="photo" data-index="${i}" aria-label="${galEsc(x.photo.description || "查看照片")}" ${galState.select ? 'aria-pressed="' + galState.selected.has(x.key) + '"' : ""}><img src="${galEsc(galUrl(x.photo.url))}" alt="${galEsc(x.photo.description || "照片")}" loading="lazy">${x.photo.favorite ? '<span class="gal-tile-heart">' + galIcon("heart") + "</span>" : ""}${galState.select ? '<span class="gal-tile-check">' + (galState.selected.has(x.key) ? galIcon("check") : "") + "</span>" : ""}</button>`,
      )
      .join("") ||
    '<p class="gal-empty">' +
      (galState.query
        ? "没有找到照片"
        : galState.filter === "trash"
          ? "没有已删除的照片"
          : "暂无照片") +
      "</p>";
  document.getElementById("galCount").textContent = a.length + " 张照片";
  const count = document.getElementById("galSelectedCount");
  if (count) count.textContent = "已选择 " + galState.selected.size + " 张";
}
function switchGalChar(id) {
  currentGalleryCharId = id;
  galState.tab = "library";
  galState.filter = "all";
  galState.query = "";
  galState.select = false;
  galState.selected.clear();
  renderGalInterface();
}
function galSheet(title, body) {
  const layer = document.getElementById("galLayer");
  layer.innerHTML = `<div class="gal-backdrop" data-gal="sheet-close"></div><section class="gal-sheet" role="dialog" aria-modal="true" aria-label="${galEsc(title)}"><div class="gal-grabber"></div><header><h2>${galEsc(title)}</h2>${galBtn("sheet-close", "close", "关闭面板")}</header>${body}</section>`;
  requestAnimationFrame(() =>
    layer.querySelector("input,textarea,select,button")?.focus(),
  );
}
function galCloseSheet() {
  const l = document.getElementById("galLayer");
  if (l) l.innerHTML = "";
  galState.info = false;
}
function galOpenViewer(x) {
  galState.viewer = x;
  galState.info = false;
  x.photo.lastViewedAt = Date.now();
  saveData();
  galRenderViewer();
}
function galRenderViewer() {
  document.getElementById("galViewer")?.remove();
  const x = galState.viewer;
  if (!x) return;
  const a = galVisible(),
    i = a.findIndex((y) => y.key === x.key);
  document
    .getElementById("galleryAppPage")
    .insertAdjacentHTML(
      "beforeend",
      `<section id="galViewer" aria-label="照片查看器"><header>${galBtn("viewer-close", "back", "返回照片")}<div><strong>${galEsc(x.chat.name)}</strong><span>${galEsc(galDateText(x.photo))}</span></div>${galBtn("info", "info", "照片信息")}</header><div class="gal-full-wrap"><img id="galFullPhoto" src="${galEsc(galUrl(x.photo.url))}" alt="${galEsc(x.photo.description || "照片")}"></div><div class="gal-viewer-count">${i + 1} / ${a.length}</div><div class="gal-filmstrip">${a.map((y, n) => `<button data-gal="view-next" data-index="${n}" class="${y.key === x.key ? "active" : ""}" aria-label="第 ${n + 1} 张照片"><img src="${galEsc(galUrl(y.photo.url))}" alt="" loading="lazy"></button>`).join("")}</div><footer class="gal-glass">${galBtn("download", "download", "保存图片")}${galBtn("favorite", "heart", x.photo.favorite ? "取消收藏" : "收藏照片", `aria-pressed="${!!x.photo.favorite}" class="${x.photo.favorite ? "is-favorite" : ""}"`)}${galBtn("info", "info", "查看照片详情")}${galBtn(galState.filter === "trash" ? "restore" : "delete", galState.filter === "trash" ? "clock" : "trash", galState.filter === "trash" ? "恢复照片" : "删除照片")}</footer></section>`,
    );
}
function galCloseViewer() {
  galState.viewer = null;
  document.getElementById("galViewer")?.remove();
  galCloseSheet();
  renderGalInterface();
}
function galInfo() {
  const x = galState.viewer;
  if (!x) return;
  const img = document.getElementById("galFullPhoto");
  galSheet(
    galDateText(x.photo),
    `<form id="galDescriptionForm"><textarea id="galDescription" aria-label="照片描述" placeholder="添加描述" rows="2">${galEsc(x.photo.description || "")}</textarea><div class="gal-file-info">${galIcon("photo")}<div><strong>${galEsc(x.photo.name || "IMG_" + x.photo.id)}</strong><span>${img.naturalWidth ? img.naturalWidth + " × " + img.naturalHeight : "原始图片"}</span></div></div><dl class="gal-metadata"><div><dt>相簿</dt><dd>${galEsc(x.chat.name)}</dd></div><div><dt>添加日期</dt><dd>${galEsc(galDateText(x.photo))}</dd></div></dl><button type="button" data-gal="description-save" class="gal-primary">保存描述</button></form>`,
  );
  galState.info = true;
}
function galMove(keys, restore = false) {
  const keyset = new Set(keys);
  for (const c of galChats()) {
    const from = restore ? "galleryDeleted" : "gallery",
      to = restore ? "gallery" : "galleryDeleted";
    c[from] ||= [];
    c[to] ||= [];
    const moved = c[from].filter((p) => keyset.has(galKey(c, p)));
    c[from] = c[from].filter((p) => !keyset.has(galKey(c, p)));
    c[to].push(...moved);
  }
  saveData();
  galState.selected.clear();
  galCloseViewer();
}
function toggleGalAddMenu() {
  galSheet(
    "添加照片",
    `<div class="gal-form"><label>保存到相簿<select id="galUploadOwner">${galChats()
      .map(
        (c, i) =>
          `<option value="${i}" ${String(c.id) === String(currentGalleryCharId) ? "selected" : ""}>${galEsc(c.name)}</option>`,
      )
      .join(
        "",
      )}</select></label><button data-gal="upload-local" class="gal-primary">从设备选择</button><div class="gal-divider">或使用图片链接</div><input id="galUploadUrl" type="url" placeholder="https://" aria-label="图片链接"><textarea id="galUploadDescription" placeholder="添加描述" aria-label="添加描述"></textarea><button data-gal="upload-link" class="gal-primary">添加到相簿</button><p id="galFormError" role="status"></p></div>`,
  );
}
function galUploadOwner() {
  return galChats()[
    Number(document.getElementById("galUploadOwner")?.value || 0)
  ];
}
function processGalSave(
  url,
  description = "",
  owner = galUploadOwner(),
  name = "",
) {
  if (!owner || !galUrl(url)) return false;
  owner.gallery ||= [];
  owner.gallery.push({
    id: galItems()
      .concat(galItems(true))
      .reduce(
        (id, x) => Math.max(id, (Number(x.photo.id) || 0) + 1),
        Date.now(),
      ),
    createdAt: Date.now(),
    url,
    description,
    name,
  });
  saveData();
  return true;
}
async function handleGalFile(inputOrEvent) {
  const input = inputOrEvent.target || inputOrEvent;
  const owner = galUploadOwner();
  if (!owner) return;
  const description =
    document.getElementById("galUploadDescription")?.value || "";
  let added = 0;
  for (const file of Array.from(input.files || [])) {
    if (!file.type.startsWith("image/")) continue;
    try {
      const url = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      if (processGalSave(url, description, owner, file.name)) added++;
    } catch (e) {
      console.error("照片读取失败", e);
    }
  }
  input.value = "";
  if (added) {
    galCloseSheet();
    renderGalInterface();
  } else {
    const e = document.getElementById("galFormError");
    if (e) e.textContent = "未能读取图片，请重新选择。";
  }
}
async function galClick(e) {
  const b = e.target.closest("[data-gal]");
  if (!b) return;
  const action = b.dataset.gal,
    x = galState.viewer;
  switch (action) {
    case "exit":
      exitGalleryApp();
      break;
    case "library":
    case "collections":
      galState.tab = action;
      galState.filter = "all";
      currentGalleryCharId = null;
      galState.query = "";
      galState.select = false;
      galState.selected.clear();
      renderGalInterface();
      break;
    case "album":
      switchGalChar(galChats()[Number(b.dataset.index)].id);
      break;
    case "day":
      galState.query = b.dataset.date;
      galState.tab = "library";
      galState.filter = "all";
      currentGalleryCharId = null;
      renderGalInterface();
      break;
    case "recent":
    case "favorites":
    case "viewed":
    case "trash":
      galState.filter = action === "recent" ? "all" : action;
      galState.tab = "library";
      currentGalleryCharId = null;
      galState.query = "";
      renderGalInterface();
      break;
    case "search":
      galState.search = true;
      galState.tab = "library";
      galState.filter = "all";
      currentGalleryCharId = null;
      renderGalInterface();
      document.getElementById("galSearch").focus();
      break;
    case "search-close":
      galState.search = false;
      galState.query = "";
      renderGalInterface();
      break;
    case "select":
      galState.select = !galState.select;
      galState.selected.clear();
      renderGalInterface();
      break;
    case "photo": {
      const y = galVisible()[Number(b.dataset.index)];
      if (!y) break;
      if (galState.select) {
        if (galState.selected.has(y.key)) galState.selected.delete(y.key);
        else galState.selected.add(y.key);
        renderPhotoWall();
      } else galOpenViewer(y);
      break;
    }
    case "view-next":
      galOpenViewer(galVisible()[Number(b.dataset.index)]);
      break;
    case "viewer-close":
      galCloseViewer();
      break;
    case "info":
      galInfo();
      break;
    case "sheet-close":
      galCloseSheet();
      break;
    case "favorite":
      if (x) {
        x.photo.favorite = !x.photo.favorite;
        saveData();
        galRenderViewer();
      }
      break;
    case "description-save":
      if (x) {
        x.photo.description = document
          .getElementById("galDescription")
          .value.trim();
        saveData();
        galCloseSheet();
        galRenderViewer();
      }
      break;
    case "delete":
      if (x) galMove([x.key]);
      break;
    case "restore":
      if (x) galMove([x.key], true);
      break;
    case "batch-delete":
      galMove([...galState.selected], galState.filter === "trash");
      break;
    case "batch-favorite":
      galItems().forEach((y) => {
        if (galState.selected.has(y.key)) y.photo.favorite = true;
      });
      saveData();
      galState.selected.clear();
      renderPhotoWall();
      break;
    case "add":
      if (!galChats().length) {
        galSheet(
          "暂无相簿",
          '<p class="gal-empty">请先创建聊天角色，再添加照片。</p>',
        );
      } else toggleGalAddMenu();
      break;
    case "upload-local":
      document.getElementById("gal-upload-input").click();
      break;
    case "upload-link": {
      const url = document.getElementById("galUploadUrl").value.trim();
      if (!/^https?:\/\//i.test(url)) {
        document.getElementById("galFormError").textContent =
          "请输入以 https:// 或 http:// 开头的图片链接。";
        break;
      }
      if (
        processGalSave(
          url,
          document.getElementById("galUploadDescription").value.trim(),
        )
      ) {
        galCloseSheet();
        renderGalInterface();
      }
      break;
    }
    case "sort":
      galSheet(
        "排序和筛选",
        `<div class="gal-menu"><button data-gal="sort-new">${galState.sort === "new" ? "✓ " : ""}最新添加优先</button><button data-gal="sort-old">${galState.sort === "old" ? "✓ " : ""}最早添加优先</button><button data-gal="filter-all">所有照片</button>${galChats()
          .map(
            (c, i) =>
              `<button data-gal="filter-album" data-index="${i}">${galEsc(c.name)}</button>`,
          )
          .join("")}</div>`,
      );
      break;
    case "sort-new":
    case "sort-old":
      galState.sort = action === "sort-new" ? "new" : "old";
      galCloseSheet();
      renderGalInterface();
      break;
    case "filter-all":
      currentGalleryCharId = null;
      galState.filter = "all";
      galCloseSheet();
      renderGalInterface();
      break;
    case "filter-album":
      galCloseSheet();
      switchGalChar(galChats()[Number(b.dataset.index)].id);
      break;
    case "download":
      if (x) {
        try {
          const response = await fetch(x.photo.url);
          if (!response.ok) throw Error("download");
          const blob = await response.blob(),
            url = URL.createObjectURL(blob),
            a = document.createElement("a");
          a.href = url;
          a.download = x.photo.name || "photo-" + x.photo.id;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        } catch (err) {
          galSheet(
            "保存图片",
            `<p class="gal-empty">此图片来源不支持直接保存。可长按原图保存。</p><img class="gal-save-original" src="${galEsc(galUrl(x.photo.url))}" alt="长按保存原图">`,
          );
        }
      }
      break;
  }
}
// Keep the role-bound AI photo protocol compatible with existing conversations.
window.getGalleryPromptContext = function (chat) {
  if (!chat.gallery?.length) return "";
  return (
    "\n【你的私密相册】照片(ID|内容)：\n" +
    chat.gallery
      .slice(0, 15)
      .map((p) => `- ID:${p.id} | 内容:${p.description || ""}`)
      .join("\n") +
    '\n如需发送请输出JSON：{ "action": "SEND_GALLERY_IMG", "photoId": ID, "text": "配文" }\n'
  );
};
window.handleGalleryCommand = function (chat, result) {
  if (result.action !== "SEND_GALLERY_IMG" || !result.photoId) return false;
  const photo = chat.gallery?.find(
    (p) => String(p.id) === String(result.photoId),
  );
  if (!photo) return false;
  const now = Date.now(),
    time = new Date(now).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
  chat.messages ||= [];
  if (result.text)
    chat.messages.push({
      text: result.text,
      isSelf: false,
      time,
      timestamp: now,
    });
  chat.messages.push({
    text: `<img src="${galEsc(galUrl(photo.url))}" class="photo-msg-img" data-desc="${galEsc(photo.description)}" onclick="showPhotoDescription(this.dataset.desc, event)">`,
    isSelf: false,
    time,
    timestamp: now + 10,
    contentDescription: `[分享照片：${photo.description || ""}]`,
  });
  return true;
};
