/* Food and shopping, gifting in both directions, and canonical order cards. */
(() => {
  "use strict";
  const P = window.MiuPay,
    { M, h, icon } = P,
    C = M.catalog,
    root = document.createElement("section");
  root.id = "miu-commerce";
  root.hidden = true;
  root.setAttribute("aria-label", "外卖与购物");
  document.body.append(root);
  let kind = "food",
    page = "home",
    chatId = null,
    productId = "",
    storeName = "",
    category = "全部",
    query = "",
    sort = "recommended",
    selectedOrder = "",
    orderFilter = "all",
    history = [],
    checkoutId = "",
    paymentBusy = false,
    detailOption = "",
    detailQty = 1,
    standalone = false,
    actionBusy = false;
  const image = (p) => `assets/commerce/${p.image}.jpg`,
    btn = (a, t, cls = "", extra = "") =>
      `<button type="button" class="${cls}" data-c="${h(a)}" ${extra}>${t}</button>`,
    findChat = (id) =>
      (typeof chatList === "undefined" ? [] : chatList).find(
        (c) => String(c.id) === String(id),
      ),
    currentChat = () => findChat(chatId),
    key = () => String(chatId) + ":" + kind;
  const basket = () =>
      (P.data().baskets?.[key()] || []).filter(
        (l) =>
          C.some((p) => p.id === l.productId && p.kind === kind) &&
          Number.isInteger(l.qty) &&
          l.qty > 0 &&
          l.qty <= 20,
      ),
    qtyCount = () => basket().reduce((n, l) => n + l.qty, 0),
    order = (id) => P.data().orders.find((o) => o.id === id);
  const snapshot = () => ({
    page,
    productId,
    storeName,
    selectedOrder,
    detailOption,
    detailQty,
    category,
    query,
    sort,
    scroll: root.querySelector("main")?.scrollTop || 0,
  });
  function restore(v) {
    ({
      page,
      productId,
      storeName,
      selectedOrder,
      detailOption,
      detailQty,
      category,
      query,
      sort,
    } = v);
    render();
    root.querySelector("main").scrollTop = v.scroll || 0;
  }
  function go(next, patch = {}) {
    history.push(snapshot());
    if (patch.productId !== undefined) productId = patch.productId;
    if (patch.storeName !== undefined) storeName = patch.storeName;
    if (patch.selectedOrder !== undefined) selectedOrder = patch.selectedOrder;
    if (patch.detailOption !== undefined) detailOption = patch.detailOption;
    if (patch.detailQty !== undefined) detailQty = patch.detailQty;
    page = next;
    render();
    root.querySelector("main").scrollTop = 0;
  }
  function back() {
    const prev = history.pop();
    if (prev) restore(prev);
    else if (page === "order") {
      page = "orders";
      render();
    } else close();
  }
  function close() {
    if (paymentBusy) return;
    root.hidden = true;
    history = [];
  }
  function address() {
    const c = currentChat();
    return (
      P.data().addresses[String(chatId)] || {
        name: c?.name || "TA",
        line: "角色住处 · 虚拟地址",
      }
    );
  }
  function photo(p, cls = "") {
    return `<img class="${cls}" src="${image(p)}" alt="${h(p.name)}" loading="lazy">`;
  }
  function totals(q, type = kind) {
    return `<div class="mc-fees"><p><span>商品小计</span><b>${M.money(q.subtotal)}</b></p><p><span>${type === "food" ? "配送费" : "运费"}</span><b>${q.delivery ? M.money(q.delivery) : "免费"}</b></p>${q.service ? `<p><span>服务费</span><b>${M.money(q.service)}</b></p>` : ""}<p class="mc-total"><strong>合计</strong><strong>${M.money(q.total)}</strong></p></div>`;
  }
  const toast = (text) => {
    let n = root.querySelector(".mc-toast");
    if (!n) {
      n = document.createElement("p");
      n.className = "mc-toast";
      n.setAttribute("role", "status");
      root.append(n);
    }
    n.textContent = text;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => n.remove(), 2300);
  };
  function savedFood(list) {
    return `<div class="mc-menu-list">${list.map((p) => btn("product:" + p.id, `<div><h3>${h(p.name)}</h3><p>${h(p.store)}</p><strong>${M.money(p.price)}</strong></div><div class="mc-menu-photo">${photo(p)}</div>`, "mc-menu-item")).join("")}</div>`;
  }
  function favorites() {
    return P.data().savedProductIds || [];
  }
  function productCards(list) {
    return list
      .map(
        (p) =>
          `<article class="mc-product"><div class="mc-product-image">${btn("product:" + p.id, photo(p), "mc-product-photo", `aria-label="查看 ${h(p.name)}"`)}${btn("favorite:" + p.id, icon("heart"), "mc-save " + (favorites().includes(p.id) ? "saved" : ""), `aria-label="${favorites().includes(p.id) ? "取消收藏" : "收藏"} ${h(p.name)}" aria-pressed="${favorites().includes(p.id)}"`)}</div>${btn("product:" + p.id, `<small>${h(p.store)}</small><h3>${h(p.name)}</h3><div class="mc-stars"><span>★★★★★</span> ${p.rating} <small>(${p.reviews.toLocaleString()})</small></div><div class="mc-product-price">${M.money(p.price)}</div><p class="mc-delivery-copy">${h(p.eta)} · 满 ¥99 包邮</p>`, "mc-product-info")}</article>`,
      )
      .join("");
  }
  function foodStores(list) {
    const stores = [...new Set(list.map((p) => p.store))].map((name) =>
      C.find((p) => p.store === name),
    );
    if (sort === "rating")
      stores.sort((a, b) => Number(b.rating) - Number(a.rating));
    if (sort === "distance")
      stores.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
    return stores
      .map(
        (p) =>
          `<article class="mc-restaurant">${btn("store:" + p.id, photo(p) + `<span class="mc-round-rating">${p.rating}</span>`, "mc-store-cover", `aria-label="进入 ${h(p.store)}"`)}${btn("store:" + p.id, `<div><h3>${h(p.store)}</h3><p>${h(p.category)} · ${h(p.distance)} · 配送费 ${M.money(p.delivery)}</p></div><b>${h(p.eta)}</b>`, "mc-store-info")}</article>`,
      )
      .join("");
  }
  function nav() {
    return `<nav class="mc-bottom-nav" aria-label="应用导航">${[
      ["home", "home", "首页"],
      ["saved", "heart", "收藏"],
      ["orders", "receipt", "订单"],
      ["cart", "bag", "购物袋"],
    ]
      .map(([a, i, l]) =>
        btn(
          a,
          icon(i) +
            `<span>${l}${a === "cart" && qtyCount() ? `<i>${qtyCount()}</i>` : ""}</span>`,
          "",
          `aria-current="${page === a ? "page" : "false"}"`,
        ),
      )
      .join("")}</nav>`;
  }
  let renderedPage = "";
  function render() {
    const previousScroll =
      renderedPage === page ? root.querySelector("main")?.scrollTop || 0 : 0;
    renderedPage = page;
    root.dataset.kind =
      page === "order" ? order(selectedOrder)?.kind || kind : kind;
    root.dataset.page = page;
    let body = "",
      dock = "",
      title =
        kind === "food"
          ? '<b class="mc-uber">Uber <span>Eats</span></b>'
          : '<b class="mc-amazon">amazon<span>⌣</span></b>';
    const c = currentChat(),
      recipient = c?.name || "TA";
    if (page === "home" || page === "saved") {
      const catalog = C.filter((p) => p.kind === kind),
        list = catalog.filter(
          (p) =>
            (category === "全部" || p.category === category) &&
            `${p.name} ${p.store} ${p.category}`
              .toLowerCase()
              .includes(query.toLowerCase()) &&
            (page !== "saved" || favorites().includes(p.id)),
        );
      body = `${page === "home" ? `<button class="mc-deliver-to" data-c="address" aria-label="编辑配送地址">${icon("pin")}<span><b>送给 ${h(recipient)}</b><small>${h(address().line)}</small></span>${icon("chevron")}</button>` : ""}<div class="mc-search">${icon("search")}<input id="mc-search" aria-label="${kind === "food" ? "搜索餐厅或美食" : "搜索商品"}" placeholder="${kind === "food" ? "搜索餐厅或美食" : "搜索商品"}" value="${h(query)}"></div><div class="mc-categories">${["全部", ...new Set(catalog.map((p) => p.category))].map((cat) => btn("category:" + cat, h(cat), "", `aria-pressed="${cat === category}"`)).join("")}</div><div class="mc-section"><h2>${page === "saved" ? "我的收藏" : kind === "food" ? "附近餐厅" : "推荐商品"}</h2><span>${kind === "food" && page === "home" ? new Set(list.map(p=>p.store)).size : list.length}${kind === "food" && page === "home" ? "家店铺" : "件"}</span></div>${
        kind === "food" && page === "home"
          ? `<div class="mc-sort">${[
              ["recommended", "综合排序"],
              ["rating", "评分"],
              ["distance", "距离"],
            ]
              .map(([v, l]) =>
                btn("sort:" + v, l, "", `aria-pressed="${sort === v}"`),
              )
              .join("")}</div>`
          : ""
      }<div id="mc-results" class="${kind === "shop" ? "mc-products" : "mc-stores"}">${list.length ? (kind === "food" ? (page === "saved" ? savedFood(list) : foodStores(list)) : productCards(list)) : `<div class="mc-empty">${icon(page === "saved" ? "heart" : "search")}<h3>${page === "saved" ? "暂无收藏" : "未找到相关商品"}</h3></div>`}</div>`;
    }
    if (page === "store") {
      const p = C.find((p) => p.store === storeName),
        items = C.filter((p) => p.kind === "food" && p.store === storeName);
      title = h(storeName);
      body = `<div class="mc-store-hero">${photo(p)}</div><div class="mc-store-profile"><h1>${h(storeName)}</h1><p><b>★ ${p.rating}</b> (${p.reviews}) · ${p.distance} · ${h(p.category)}</p><div>${icon("clock")} ${h(p.eta)} <span>·</span> 配送费 ${M.money(p.delivery)}</div></div><div class="mc-section"><h2>人气推荐</h2></div><div class="mc-menu-list">${items.map((p) => btn("product:" + p.id, `<div><h3>${h(p.name)}</h3><p>${h(p.subtitle)}</p><strong>${M.money(p.price)}</strong></div><div class="mc-menu-photo">${photo(p)}<i>＋</i></div>`, "mc-menu-item")).join("")}</div>`;
      if (qtyCount())
        dock = btn(
          "cart",
          `<span class="mc-cart-count">${qtyCount()}</span><b>查看购物袋</b><strong>${M.money(M.quote(kind, basket()).total)}</strong>`,
          "mc-cart-dock",
        );
    }
    if (page === "product") {
      const p = C.find((p) => p.id === productId);
      if (!p) {
        back();
        return;
      }
      title = kind === "food" ? h(p.store) : "商品详情";
      body = `<div class="mc-detail-image">${photo(p)}${btn("favorite:" + p.id, icon("heart"), "mc-save " + (favorites().includes(p.id) ? "saved" : ""), `aria-label="收藏 ${h(p.name)}"`)}</div><div class="mc-detail-copy"><small>${h(p.store)}</small><h1>${h(p.name)}</h1><div class="mc-stars"><span>★★★★★</span> ${p.rating} <small>(${p.reviews} 条评价)</small></div><strong class="mc-detail-price">${M.money(p.price)}</strong><p>${h(p.subtitle)}</p><div class="mc-delivery-box">${icon("truck")}<div><b>${h(p.eta)}</b><small>${h(p.distance)} · ${kind === "food" ? "配送费 " + M.money(p.delivery) : "满 ¥99 包邮"}</small></div></div><h2>${kind === "food" ? "选择口味" : "选择款式"}</h2><div class="mc-options" role="radiogroup" aria-label="选择规格">${p.options.map((o) => btn("option:" + o, h(o), "", `role="radio" aria-checked="${detailOption === o}"`)).join("")}</div><div class="mc-quantity-row"><span>数量</span><div class="mc-stepper">${btn("detail-minus", icon("minus"), "", 'aria-label="减少数量"')}<b>${detailQty}</b>${btn("detail-plus", icon("plus"), "", 'aria-label="增加数量"')}</div></div></div>`;
      dock = `<div class="mc-detail-dock">${btn("cart", icon("bag") + (qtyCount() ? `<span>${qtyCount()}</span>` : ""), "mc-cart-icon", 'aria-label="查看购物袋"')}${btn("add-product", kind === "food" ? `加入购物袋 · ${M.money(p.price * detailQty)}` : "加入购物袋", "mc-primary")}</div>`;
    }
    if (page === "cart") {
      title = "购物袋";
      const lines = basket();
      body = lines.length
        ? `<div class="mc-cart-intro"><h1>${kind === "food" ? "外卖订单" : "商品清单"}</h1><p>共 ${qtyCount()} 件 · 送给 ${h(recipient)}</p></div><div class="mc-cart-items">${lines
            .map((l, i) => {
              const p = C.find((p) => p.id === l.productId);
              return `<article class="mc-cart-item">${photo(p)}<div><small>${h(p.store)}</small><h3>${h(p.name)}</h3><p>${h(l.option)}</p><strong>${M.money(p.price * l.qty)}</strong><div class="mc-stepper">${btn("qty:" + i + ":-1", icon("minus"), "", 'aria-label="减少 ' + h(p.name) + ' 数量"')}<b>${l.qty}</b>${btn("qty:" + i + ":1", icon("plus"), "", 'aria-label="增加 ' + h(p.name) + ' 数量"')}</div></div>${btn("remove:" + i, icon("close"), "mc-remove", 'aria-label="移除 ' + h(p.name) + '"')}</article>`;
            })
            .join("")}</div>${totals(M.quote(kind, lines))}`
        : `<div class="mc-empty">${icon("bag")}<h3>购物袋还是空的</h3></div>`;
      if (lines.length)
        dock = btn(
          "checkout",
          `<span>去结算</span><strong>${M.money(M.quote(kind, lines).total)}</strong>`,
          "mc-primary mc-checkout-dock",
        );
    }
    if (page === "address") {
      title = "配送信息";
      const a = address();
      body = `<div class="mc-section"><h2>送给 ${h(recipient)}</h2></div><form data-form="address" class="mc-form"><label>收货人<input name="name" required maxlength="60" value="${h(a.name)}"></label><label>收货地址<textarea name="line" required rows="3" maxlength="200">${h(a.line)}</textarea></label><p class="mc-form-note">用于小手机内的虚拟配送，可填写角色设定中的地点。</p><button class="mc-primary">保存配送信息</button></form>`;
    }
    if (page === "checkout") {
      const lines = basket();
      if (!lines.length) {
        page = "cart";
        render();
        return;
      }
      const q = M.quote(kind, lines),
        a = address();
      title = "确认订单";
      body = `<div class="mc-checkout-lead"><span>${icon("gift")}</span><div><h2>送给 ${h(recipient)}</h2></div></div><form data-form="checkout" id="mc-checkout-form" class="mc-form"><section class="mc-checkout-block"><h3>${icon("pin")} 配送信息</h3><label>收货人<input name="name" required maxlength="60" value="${h(a.name)}"></label><label>收货地址<textarea name="line" rows="2" required maxlength="200">${h(a.line)}</textarea></label></section><section class="mc-checkout-block"><h3>${icon("bag")} ${kind === "food" ? h(q.items[0].store) : "礼物清单"}</h3>${q.items.map((p) => `<div class="mc-checkout-item">${photo(p)}<div><b>${h(p.name)}</b><small>${h(p.option)} × ${p.qty}</small></div><strong>${M.money(p.price * p.qty)}</strong></div>`).join("")}</section><section class="mc-checkout-block"><h3>${icon("heart")} 订单留言</h3><textarea name="note" rows="3" maxlength="300" placeholder="留言（选填）"></textarea></section><section class="mc-checkout-block"><h3>${icon("card")} 付款方式</h3><p class="mc-payment-caption">确认后选择钱包中的卡片，并验证六位支付密码。</p>${totals(q)}</section><p class="mc-virtual-note">此订单使用小手机虚拟余额，不会向真实商家下单。</p><p class="mc-form-error" role="status"></p></form>`;
      dock = `<button type="submit" form="mc-checkout-form" class="mc-primary mc-checkout-dock" ${paymentBusy ? "disabled" : ""}><span>${paymentBusy ? "正在处理…" : "选卡并付款"}</span><strong>${M.money(q.total)}</strong></button>`;
    }
    if (page === "orders") {
      title = "我的订单";
      const list = M.ordersFor(
        P.data(),
        standalone
          ? { filter: orderFilter }
          : { kind, chatId, filter: orderFilter },
      );
      const filters = standalone
        ? [
            ["all", "全部"],
            ["food", "外卖"],
            ["shop", "购物"],
            ["gifts", "收到的"],
          ]
        : [
            ["all", "全部"],
            ["active", "进行中"],
            ["complete", "已完成"],
            ["cancelled", "已取消"],
          ];
      body = `<div class="mc-categories">${filters
        .map(([v, l]) =>
          btn(
            "order-filter:" + v,
            l,
            "",
            `aria-pressed="${v === orderFilter}"`,
          ),
        )
        .join(
          "",
        )}</div><div class="mc-order-list">${list.map((o) => btn("order:" + o.id, `<div class="mc-order-row-heading"><span>${icon(o.kind === "food" ? "food" : "bag")} ${h(o.items[0].store)}</span><b>${h(M.status(o).label)}</b></div><div class="mc-order-row-body">${photo(o.items[0])}<div><h3>${h(o.items[0].name)}${o.items.length > 1 ? " 等" : ""}</h3><p>${o.familyCardId ? "亲属卡消费 · "+h(o.recipientName) : o.sender === "ai" ? "TA 送给你" : "送给 " + h(o.recipientName)} · ${o.items.reduce((n, i) => n + i.qty, 0)} 件</p><small>${new Date(o.createdAt).toLocaleString("zh-CN", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}</small></div><strong>${M.money(o.total)}</strong></div>`, "mc-order-row")).join("") || `<div class="mc-empty">${icon("receipt")}<h3>还没有订单</h3></div>`}</div>`;
    }
    if (page === "order") {
      const o = order(selectedOrder);
      title = "订单详情";
      if (!o) {
        body = '<div class="mc-empty">找不到这份订单</div>';
      } else {
        const st = M.status(o),
          food = o.kind === "food",
          labels = food
            ? ["商家接单", "准备餐点", "骑手配送", "已送达"]
            : ["确认订单", "仓库备货", "包裹运输", "已送达"];
        body = `<section class="mc-tracking-hero"><span class="mc-order-brand">${food ? "Uber Eats" : "amazon"} · ${o.familyCardId ? "亲属卡订单" : o.sender === "ai" ? "对方赠送" : "送给 " + h(o.recipientName)}</span><h1>${h(st.label)}</h1><p>${o.cancelledAt ? (o.familyCardId ? "款项与额度已原路退回" : "款项已退回原付款卡") : st.index === 3 ? "订单已完成" : food ? "预计 " + new Date(o.createdAt + M.timeline(o)[3]).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) + " 前送达" : "预计 " + new Date(o.createdAt + 129600000).toLocaleDateString("zh-CN", { month: "long", day: "numeric" }) + " 送达"}</p>${!o.cancelledAt ? `<div class="mc-progress">${labels.map((label, i) => `<div class="${i <= st.index ? "done" : ""}"><i>${i < st.index ? icon("check") : icon(i === 2 ? "truck" : i === 3 ? "gift" : i === 1 ? "bag" : "receipt")}</i><span>${label}</span></div>`).join("")}</div>` : ""}</section>${!o.cancelledAt ? `<div class="mc-map" aria-label="配送路线示意"><svg viewBox="0 0 380 170" fill="none" aria-hidden="true"><rect width="380" height="170" fill="#edf0e9"/><path d="M0 38h380M0 120h380M60 0v170M225 0v170M330 0v170" stroke="#fff" stroke-width="14"/><path d="m0 160 130-65 70 75M135 0v60l245 35" stroke="#fff" stroke-width="9"/><path d="M70 115h80V42h155" stroke="#1d7752" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 7"/><circle cx="70" cy="115" r="12" fill="#1d7752"/><circle cx="70" cy="115" r="4" fill="#fff"/><circle cx="305" cy="42" r="12" fill="#222"/><path d="m300 42 4 4 6-8" stroke="#fff" stroke-width="2"/></svg><span>${icon("truck")} ${food ? "骑手配送路线" : "包裹配送路线"}</span></div>` : ""}<section class="mc-order-block"><h2>${icon("pin")} 收货信息</h2><b>${h(o.address.name)}</b><p>${h(o.address.line)}</p>${o.note ? `<div class="mc-order-note">${icon("heart")}<span>${h(o.note)}</span></div>` : ""}</section><section class="mc-order-block"><h2>${icon("bag")} ${h(o.items[0].store)}${o.items.some((i) => i.store !== o.items[0].store) ? " 等店铺" : ""}</h2><p class="mc-distance">${h(o.items[0].distance)} · ${h(o.items[0].eta)}</p>${o.items.map((p) => `<div class="mc-checkout-item">${photo(p)}<div><b>${h(p.name)}</b><small>${h(p.option)} × ${p.qty}</small></div><strong>${M.money(p.price * p.qty)}</strong></div>`).join("")}${totalsForOrder(o)}</section><section class="mc-order-block"><h2>${icon("receipt")} 订单信息</h2><dl><dt>订单编号</dt><dd>${h(o.id)}</dd><dt>下单时间</dt><dd>${new Date(o.createdAt).toLocaleString("zh-CN")}</dd><dt>付款方式</dt><dd>${h(o.paymentCardName)}</dd><dt>配送单号</dt><dd>${h(o.tracking)}</dd></dl>${(o.sender === "user" || o.familyCardId) ? btn("wallet-order:" + o.id, "查看钱包流水", "mc-receipt-link") : ""}</section>${
          !o.cancelledAt
            ? `<div class="mc-logistics"><h2>配送动态</h2>${labels
                .slice(0, st.index + 1)
                .reverse()
                .map(
                  (l, i) =>
                    `<div><i></i><span><b>${l}</b><p class="mc-logistics-detail">${(food ? ["餐厅已确认订单，正在安排制作", "餐点制作中，完成后将安排取餐", "餐点已取出，正在送往收货地址", "订单已送达收货地址"] : ["订单已确认，商品等待出库", "商品正在打包，等待承运", "包裹已出库，正在前往配送站", "包裹已签收"])[st.index-i]}</p><small>${new Date(st.index - i === 3 && o.deliveredAt ? o.deliveredAt : o.createdAt + M.timeline(o)[st.index - i]).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</small></span></div>`,
                )
                .join("")}</div>`
            : ""
        }`;
        dock = `<div class="mc-order-actions">${(o.sender === "user" || o.familyCardId) && !o.cancelledAt && st.index < 2 ? btn("cancel-order:" + o.id, "取消订单并退款", "mc-secondary") : ""}${!o.cancelledAt && st.index >= 2 && !o.deliveredAt ? btn("receive-order:" + o.id, "确认收货", "mc-primary") : ""}${o.sender === "user" ? btn("again:" + o.id, "再次购买", "mc-secondary") : ""}</div>`;
        if(!dock.includes("data-c="))dock="";
      }
    }
    const isRoot = ["home", "saved", "orders", "cart"].includes(page);
    const left = isRoot
      ? '<span class="mc-header-space"></span>'
      : btn("back", icon("back"), "mc-icon", 'aria-label="返回"');
    root.innerHTML = `<header>${left}<div>${title}</div>${isRoot ? btn("close", icon("close"), "mc-icon", 'aria-label="关闭外卖与购物"') : '<span class="mc-header-space"></span>'}</header><main>${body}</main>${dock ? `<footer class="mc-dock">${dock}</footer>` : ""}${isRoot && !standalone ? nav() : ""}`;
    root.querySelector("main").scrollTop = previousScroll;
  }
  function totalsForOrder(o) {
    return totals(o, o.kind);
  }
  async function changeBasket(fn) {
    await P.mutate((s) => {
      s.baskets ??= {};
      const rows = s.baskets[key()] || [];
      s.baskets[key()] = fn(rows);
      return s;
    });
  }
  async function addProduct() {
    const p = C.find((p) => p.id === productId),
      lines = basket();
    if (
      kind === "food" &&
      lines.length &&
      C.find((p) => p.id === lines[0].productId).store !== p.store
    ) {
      if (!confirm("购物袋里有其他餐厅的商品。清空后改点这家餐厅？"))
        return false;
      await changeBasket(() => []);
    }
    await changeBasket((rows) => {
      const existing = rows.find(
        (l) => l.productId === p.id && l.option === detailOption,
      );
      if (existing) {
        if (existing.qty + detailQty > 20)
          throw Error("每款商品最多选择 20 件");
        existing.qty += detailQty;
      } else
        rows.push({ productId: p.id, qty: detailQty, option: detailOption });
      return rows;
    });
    return true;
  }
  function descriptionFor(o) {
    if(o.familyCardId) return `[亲属卡消费：${o.items.map(p=>p.name+' ×'+p.qty).join('、')}；商店 ${o.items[0].store}；合计 ${M.money(o.total)}；${o.sender==='ai'?'你使用用户赠送的亲属卡，已扣除用户指定付款卡余额':'用户使用你赠送的亲属卡，已扣除该卡额度'}；收货人 ${o.address.name}；留言 ${o.note||'无'}]`;
    return `[${o.sender === "user" ? "用户送给你" : "你送给用户"}的${o.kind === "food" ? "外卖" : "礼物"}：${o.items.map((p) => p.name + " ×" + p.qty).join("、")}；商店 ${o.items[0].store}；合计 ${M.money(o.total)}；${o.sender === "user" ? "用户" : "你"}已付款；收货人 ${o.address.name}；留言 ${o.note || "无"}]`;
  }
  function messageFor(o, chat) {
    const vt = window.getVirtualTimeData
      ? window.getVirtualTimeData(chat, o.sender === "user")
      : {
          timeStr: new Date(o.createdAt).toLocaleTimeString("zh-CN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          dateStr: "Today",
          ms: o.createdAt,
        };
    return {
      id: "commerce-" + o.id,
      type: "commerce_order",
      commerceOrderId: o.id,
      commerceSnapshot: o,
      isSelf: o.sender === "user",
      time: vt.timeStr,
      virtualDate: vt.dateStr,
      virtualTimestamp: vt.ms,
      timestamp: o.createdAt,
      text:
        (o.kind === "food" ? "[外卖] " : "[礼物] ") +
        o.items.map((p) => p.name).join("、"),
      contentDescription: descriptionFor(o),
    };
  }
  async function syncOrder(o) {
    const chat = findChat(o.chatId);
    if (!chat) return false;
    chat.messages ??= [];
    const existing = chat.messages.find((m) => m.commerceOrderId === o.id);
    if (!existing) chat.messages.push(messageFor(o, chat));
    else {
      existing.commerceSnapshot = o;
      existing.contentDescription =
        descriptionFor(o) + "；订单状态 " + M.status(o).label;
    }
    if (typeof updateChatLastMsg === "function") updateChatLastMsg(chat);
    chat.time = chat.messages[chat.messages.length - 1]?.time || chat.time;
    try {
      if (typeof db === "undefined") throw Error("聊天存储尚未就绪");
      await db.chats.put(chat);
      await P.mutate((s) => {
        const target = s.orders.find((v) => v.id === o.id);
        if (target) target.messageSynced = true;
        return s;
      });
      if (
        String(currentChatId) === String(chat.id) &&
        typeof renderMessages === "function"
      )
        renderMessages(chat);
      if (typeof renderChatList === "function") renderChatList();
      return true;
    } catch (error) {
      console.error("订单已保存，聊天卡片将在下次打开时同步", error);
      return false;
    }
  }
  root.onclick = async (e) => {
    const b = e.target.closest("[data-c]");
    if (!b || paymentBusy || actionBusy) return;
    actionBusy = true;
    const [action, ...parts] = b.dataset.c.split(":"),
      id = parts.join(":");
    try {
      if (action === "close") {
        close();
        return;
      }
      if (action === "back") {
        back();
        return;
      }
      if (["home", "saved", "orders", "cart"].includes(action)) {
        if (standalone && action !== "orders") return;
        history = [];
        page = action;
        query = "";
        category = "全部";
        orderFilter = "all";
        render();
        root.querySelector("main").scrollTop = 0;
        return;
      }
      if (action === "category") {
        category = id;
        render();
        return;
      }
      if (action === "sort") {
        sort = id;
        render();
        return;
      }
      if (action === "store") {
        go("store", { storeName: C.find((p) => p.id === id).store });
        return;
      }
      if (action === "product") {
        const p = C.find((p) => p.id === id);
        go("product", {
          productId: id,
          detailOption: p.options[0],
          detailQty: 1,
        });
        return;
      }
      if (action === "option") {
        detailOption = id;
        render();
        return;
      }
      if (action === "detail-minus" || action === "detail-plus") {
        detailQty = Math.max(
          1,
          Math.min(20, detailQty + (action === "detail-plus" ? 1 : -1)),
        );
        render();
        return;
      }
      if (action === "favorite") {
        await P.mutate((s) => {
          s.savedProductIds ??= [];
          s.savedProductIds = s.savedProductIds.includes(id)
            ? s.savedProductIds.filter((v) => v !== id)
            : [...s.savedProductIds, id];
          return s;
        });
        render();
        return;
      }
      if (action === "add-product") {
        if (await addProduct()) {
          render();
          toast("已加入购物袋");
        }
        return;
      }
      if (action === "qty" || action === "remove") {
        const i = Number(parts[0]),
          delta = Number(parts[1]);
        await changeBasket((rows) => {
          if (action === "remove") rows.splice(i, 1);
          else {
            rows[i].qty = Math.min(20, rows[i].qty + delta);
            if (rows[i].qty <= 0) rows.splice(i, 1);
          }
          return rows;
        });
        render();
        return;
      }
      if (action === "address") {
        if (!currentChat()) {
          toast("请先从聊天菜单打开外卖或购物");
          return;
        }
        go(action);
        return;
      }
      if (action === "checkout") {
        checkoutId = "ORD-" + crypto.randomUUID();
        go("checkout");
        return;
      }

      if (action === "order-filter") {
        orderFilter = id;
        render();
        return;
      }
      if (action === "order") {
        go("order", { selectedOrder: id });
        return;
      }
      if (action === "cancel-order") {
        if (confirm("取消这份订单？付款会全额退回原卡。")) {
          await P.mutate((s) => M.cancel(s, id));
          const o = order(id);
          await syncOrder(o);
          render();
          toast("订单已取消，已原路退款");
        }
        return;
      }
      if (action === "receive-order") {
        await P.mutate((s) => M.receive(s, id));
        await syncOrder(order(id));
        render();
        return;
      }
      if (action === "wallet-order") {
        close();
        window.openWallet();
        window.MiuWalletView?.transactionForOrder(id);
        return;
      }
      if (action === "again") {
        const o = order(id);
        const bagKey = String(o.chatId) + ":" + o.kind;
        if (
          (P.data().baskets?.[bagKey] || []).length &&
          !confirm("再次购买将替换当前购物袋，确定继续？")
        )
          return;
        standalone = false;
        chatId = o.chatId;
        kind = o.kind;
        if (!currentChat()) {
          toast("关联角色不存在");
          return;
        }
        await changeBasket(() =>
          o.items.map((p) => ({
            productId: p.id,
            option: p.option,
            qty: p.qty,
          })),
        );
        go("cart");
        return;
      }

    } catch (err) {
      toast(err.message);
    } finally {
      actionBusy = false;
    }
  };
  root.oninput = (e) => {
    if (e.target.id === "mc-search") {
      query = e.target.value;
      const result = root.querySelector("#mc-results"),
        list = C.filter(
          (p) =>
            p.kind === kind &&
            (category === "全部" || p.category === category) &&
            `${p.name} ${p.store} ${p.category}`
              .toLowerCase()
              .includes(query.toLowerCase()) &&
            (page !== "saved" || favorites().includes(p.id)),
        );
      result.innerHTML = list.length
        ? kind === "food"
          ? foodStores(list)
          : productCards(list)
        : '<div class="mc-empty">没有找到相关商品，试试其他关键词。</div>';
    }
  };
  root.onsubmit = async (e) => {
    e.preventDefault();
    if (paymentBusy) return;
    const form = e.target,
      fd = new FormData(form),
      a = {
        name: String(fd.get("name") || "").trim(),
        line: String(fd.get("line") || "").trim(),
      };
    if (!a.name || !a.line) return;
    const type = form.dataset.form;
    try {
      if (type === "address") {
        await P.mutate((s) => {
          s.addresses[String(chatId)] = a;
          return s;
        });
        page = "home";
        render();
        return;
      }
      if (type !== "checkout") return;
      const chat = currentChat();
      if (!chat) throw Error("关联聊天不存在");
      const draft = {
        id: checkoutId,
        chatId: String(chatId),
        kind,
        lines: M.clone(basket()),
        address: a,
        note: String(fd.get("note") || ""),
        sender: "user",
        recipientName: chat.name,
      };
      paymentBusy = true;
      root.querySelector(".mc-checkout-dock").disabled = true;
      const o = await P.purchase(draft);
      if (!o) return;
      try {
        await P.mutate((s) => {
          s.addresses[String(chatId)] = a;
          if (
            JSON.stringify(s.baskets?.[key()] || []) ===
            JSON.stringify(draft.lines)
          )
            s.baskets[key()] = [];
          return s;
        });
      } catch (error) {
        console.error("付款已成功，购物袋更新失败", error);
      }
      const synced = await syncOrder(o);
      selectedOrder = o.id;
      page = "order";
      history = [];
      render();
      if (!synced) toast("付款成功，订单已保存；聊天卡片稍后同步。");
    } catch (err) {
      const error = form.querySelector("[role=status]");
      if (error) error.textContent = err.message;
      else toast(err.message);
    } finally {
      paymentBusy = false;
      const b = root.querySelector(".mc-checkout-dock");
      if (b) b.disabled = false;
    }
  };
  function open(k) {
    const c = findChat(
      typeof currentChatId === "undefined" ? null : currentChatId,
    );
    if (!c) return;
    standalone = false;
    renderedPage = "";
    sort = "recommended";
    kind = k === "shop" ? "shop" : "food";
    chatId = c.id;
    page = "home";
    query = "";
    category = "全部";
    history = [];
    root.hidden = false;
    document.getElementById("chatToolsPanel")?.classList.remove("active");
    document.getElementById("newRoomFooter")?.classList.remove("tools-active");
    render();
    retrySync();
  }
  function openOrders(id = null) {
    if (paymentBusy) return;
    standalone = true;
    chatId = null;
    history = [];
    orderFilter = "all";
    renderedPage = "";
    root.hidden = false;
    page = id ? "order" : "orders";
    selectedOrder = id || "";
    render();
    retrySync();
  }
  async function retrySync() {
    for (const o of P.data().orders.filter((o) => !o.messageSynced))
      await syncOrder(o);
  }
  function cardNode(msg, doc = document) {
    const o = order(msg.commerceOrderId) || msg.commerceSnapshot;
    if (!o) return doc.createTextNode("[订单暂不可用]");
    const st = M.status(o),
      b = doc.createElement("button");
    b.type = "button";
    b.className = "mc-chat-card";
    b.dataset.kind = o.kind;
    b.dataset.orderId = o.id;
    b.innerHTML = `<span class="mc-chat-top"><b>${icon(o.kind === "food" ? "food" : "gift")} ${o.kind === "food" ? "Uber Eats" : "amazon gift"}</b><small>${o.familyCardId ? "亲属卡订单" : o.sender === "ai" ? "对方赠送" : "送给 " + h(o.recipientName)}</small></span><span class="mc-chat-cover">${photo(o.items[0])}<span>${h(st.label)}</span></span><span class="mc-chat-copy"><strong>${h(o.items[0].store)}</strong><span>${h(o.items.map((i) => i.name).join(" · "))}</span>${o.note ? `<em>“${h(o.note)}”</em>` : ""}<span class="mc-chat-meta"><b>${M.money(o.total)}</b><small>${h(o.items[0].distance)}</small></span></span><span class="mc-chat-footer"><span>${o.cancelledAt ? "已退款" : o.familyCardId ? "亲属卡已付款" : o.sender === "ai" ? "对方已付款" : "已付款"} · 查看${o.kind === "food" ? "配送" : "物流"}详情</span>${icon("chevron")}</span>`;
    b.setAttribute(
      "aria-label",
      (o.kind === "food" ? "外卖" : "礼物") +
        "订单 " +
        o.items[0].name +
        " " +
        st.label +
        "，查看详情",
    );
    b.onclick = (e) => {
      e.stopPropagation();
      openOrders(o.id);
    };
    return b;
  }
  function markup(msg) {
    const o = order(msg.commerceOrderId) || msg.commerceSnapshot;
    if (!o) return "<span>[订单暂不可用]</span>";
    return `<div class="commerce-order-source" data-commerce-order="${h(o.id)}"></div>`;
  }
  function aiPrompt(chat) {
    return (
      (window.MiuFamily?.aiPrompt(chat)||'') + "\n【小手机外卖与购物礼物】你可以主动给用户送已付款的虚拟外卖或礼物。只能使用下面目录中的商品ID，数量1到5，赠礼由你付款。只有 FAMILY_BUY 指令可以使用用户已授权的亲属卡扣款。指令独占一段回复：[FOOD_GIFT:商品ID:数量:留言] 或 [SHOP_GIFT:商品ID:数量:留言]。例如 [FOOD_GIFT:coffee-oat:1:忙完记得喝一口]。每次回复最多送一份。收到用户的订单时，按其内容自然回应，不要声称真实商家配送。可选商品：\n" +
      C.map(
        (p) =>
          `${p.kind === "food" ? "FOOD_GIFT" : "SHOP_GIFT"}:${p.id} = ${p.name} (${M.money(p.price)}，${p.store})`,
      ).join("\n")
    );
  }
  async function processAi(chat, text, batch) {
    window.MiuFamily?.sync();
    let clean = await window.MiuFamily.process(chat,String(text));
    for(const match of [...clean.matchAll(/\[FAMILY_BUY:([^\]\n]+):([a-z0-9-]+):(\d+):([^\]\n]*)\]/gi)]){
      clean=clean.replace(match[0],'');if(batch.used)continue;
      const p=C.find(p=>p.id===match[2]),qty=Number(match[3]);if(!p||qty<1||qty>5)continue;
      const card=P.data().familyCards.find(f=>f.id===match[1]&&f.direction==='out'&&f.chatId===String(chat.id));
      if(!card||card.frozen||card.status==='refunded')continue;
      let bought;
      try {
        await P.mutate(s=>{const f=s.familyCards.find(f=>f.id===card.id);if(f.status==='pending'){f.status='received';M.familyActivity(s,f,'received');}const r=M.purchase(s,{id:'FAMILY-'+batch.id,chatId:String(chat.id),kind:p.kind,lines:[{productId:p.id,qty,option:p.options[0]}],address:s.addresses[String(chat.id)]||{name:chat.name,line:chat.name+'的住处'},sender:'ai',recipientName:chat.name,note:match[4],familyCardId:f.id});bought=r.order;return r.state;});
        const msg=chat.messages.find(m=>String(m.id)===String(card.messageId));if(msg){msg.status='received';await db.chats.put(chat);}
        batch.used=true;await syncOrder(bought);
      }catch(error){console.warn('亲属卡付款未完成',error.message);clean+='\n（亲属卡付款未完成：'+error.message+'）';}
    }
    const matches = [
      ...clean.matchAll(
        /\[(FOOD_GIFT|SHOP_GIFT):([a-z0-9-]+):(\d+):([^\]\n]*)\]/gi,
      ),
    ];
    for (const match of matches) {
      clean = clean.replace(match[0], "");
      if (batch.used) continue;
      const p = C.find(
          (p) =>
            p.id === match[2] &&
            p.kind ===
              (match[1].toUpperCase() === "FOOD_GIFT" ? "food" : "shop"),
        ),
        qty = Number(match[3]);
      if (!p || qty < 1 || qty > 5) continue;
      batch.used = true;
      const id = "AI-" + batch.id,
        addr = P.data().addresses["self"] || {
          name: "我",
          line: "你的住处 · 虚拟地址",
        };
      let gift;
      await P.mutate((s) => {
        const r = M.purchase(s, {
          id,
          chatId: String(chat.id),
          kind: p.kind,
          lines: [{ productId: p.id, qty, option: p.options[0] }],
          address: addr,
          note: match[4],
          sender: "ai",
          recipientName: "我",
        });
        gift = r.order;
        return r.state;
      });
      await syncOrder(gift);
    }
    return clean.trim();
  }
  window.MiuCommerce = {
    open,
    openOrders,
    cardNode,
    markup,
    aiPrompt,
    processAi,
    retrySync,
  };
  window.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      !root.hidden &&
      document.getElementById("miu-payment").hidden
    ) {
      e.preventDefault();
      back();
    }
  });
  function refresh() {
    if (document.hidden || paymentBusy || actionBusy) return;
    if (!root.hidden && page === "order") {
      const o = order(selectedOrder),
        heading = root.querySelector(".mc-tracking-hero h1");
      if (o && heading && heading.textContent !== M.status(o).label) render();
    }
    const surfaces = [
      document,
      ...[...document.querySelectorAll("ceshi-kiss-view")]
        .map((h) => h.shadowRoot)
        .filter(Boolean),
    ];
    for (const surface of surfaces)
      for (const node of surface.querySelectorAll(
        ".mc-chat-card[data-order-id]",
      )) {
        const o = order(node.dataset.orderId);
        if (!o) continue;
        const label = M.status(o).label;
        node.querySelector(".mc-chat-cover>span").textContent = label;
        node.querySelector(".mc-chat-footer>span").textContent =
          (o.cancelledAt
            ? "已退款"
            : o.familyCardId
              ? "亲属卡已付款"
              : o.sender === "ai"
              ? "对方已付款"
              : "已付款") +
          " · 查看" +
          (o.kind === "food" ? "配送" : "物流") +
          "详情";
        node.setAttribute(
          "aria-label",
          (o.kind === "food" ? "外卖" : "礼物") +
            "订单 " +
            o.items[0].name +
            " " +
            label +
            "，查看详情",
        );
      }
  }
  window.addEventListener("focus", refresh);
  window.addEventListener("miu-wallet-change", refresh);
  setInterval(refresh, 30000);
})();
