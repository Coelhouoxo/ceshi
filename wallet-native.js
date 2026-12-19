/* Native wallet screens backed by the shared per-card payment ledger. */
(() => {
  "use strict";
  const P = window.MiuPay,
    { M, h, icon } = P,
    root = document.createElement("section");
  root.id = "native-wallet";
  root.hidden = true;
  root.setAttribute("aria-label", "钱包");
  document.body.append(root);
  let page = "home",
    selected = "",
    filter = "all",
    query = "",
    trail = [],
    processing = false,
    dirty = false;
  const button = (action, label, cls = "") =>
    `<button type="button" class="${cls}" data-w="${h(action)}" ${["desktop", "back", "balance"].includes(action) ? `aria-label="${{ desktop: "关闭钱包", back: "返回", balance: "设置" }[action]}"` : ""}>${label}</button>`;
  const themes = [
    ["dark", "曜石黑"],
    ["silver", "月光银"],
    ["lavender", "暮光紫"],
    ["blue", "深海蓝"],
    ["rose", "玫瑰粉"],
    ["green", "森林绿"],
  ];
  const family = () =>
    (typeof chatList === "undefined" ? [] : chatList).flatMap((c) =>
      (c.messages || [])
        .filter((m) => m.type === "relative_card")
        .map((m) => ({ c, m, id: String(c.id) + "/" + m.id })),
    );
  const state = () => P.data();
  function go(next, id = "", back = false) {
    if (["home", "activity", "balance"].includes(next)) trail = [];
    else if (!back) trail.push([page, selected]);
    dirty = false;
    page = next;
    selected = id;
    render();
    root.querySelector("main").scrollTop = 0;
  }
  function finish(next,id=''){
    if(['home','activity','balance'].includes(next))trail=[];
    else if(trail.length&&trail[trail.length-1][0]===next&&trail[trail.length-1][1]===id)trail.pop();
    page=next;selected=id;dirty=false;render();root.querySelector('main').scrollTop=0;
  }
  let orderKinds=new Map();
  const txIcon = (t) =>
    t.type === "authorization" ? "heart" : t.orderId
      ? orderKinds.get(t.orderId) === "food"
        ? "food"
        : "bag"
      : /退款/.test(t.category)
        ? "receipt"
        : t.type === "income"
          ? "plus"
          : "card";
  const txAmount = t => t.type === 'authorization' ? (t.familyAction==='revoked'?'已解除':(t.familyAction==='frozen'?'已冻结':t.familyAction==='resumed'?'已恢复':'额度 '+M.money(t.quotaCents||0))) : (t.type==='income'?'+':'−')+M.money(t.amountCents??Math.round(t.amount*100));
  function rows(list) {
    return (
      list
        .map(
          (t) =>
            `<button class="nw-transaction" data-w="transaction:${h(t.id)}"><i class="${t.type === "income" ? "income" : ""}">${icon(txIcon(t))}</i><span><strong>${h(t.category)}</strong><small>${h(t.date)} · ${h(t.time)}</small></span><b class="${t.type === "income" ? "income" : ""}">${txAmount(t)}</b>${icon("chevron", "nw-row-chevron")}</button>`,
        )
        .join("") ||
      '<div class="nw-empty">' +
        icon("receipt") +
        "<strong>还没有交易记录</strong><p>付款、收款和退款会显示在这里。</p></div>"
    );
  }
  function activityRows() {
    const s = state(),
      list = (window.PhoneVisit?.billing || s.transactions).filter(
        (t) =>
          (filter === "all" || (filter === "family" ? !!t.relativeCardId : t.type === filter)) &&
          `${t.category} ${t.note || ""} ${t.date} ${t.bankCardName || ""}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      );
    if (!list.length) return rows([]);
    const groups = new Map();
    for (const t of list) {
      if (!groups.has(t.date)) groups.set(t.date, []);
      groups.get(t.date).push(t);
    }
    return [...groups]
      .map(
        ([date, items]) =>
          `<section class="nw-day-group"><h2>${h(date)}</h2><div>${rows(items)}</div></section>`,
      )
      .join("");
  }
  function familyDetail(x,f,s,all,active){
    const outgoing=f.direction==='out',pending=f.status==='pending',spent=f.spentCents||0;
    const amount=active?M.familyRemaining(f):0;
    const status=f.revokedAt?'已解除':!active?'已退还':f.frozen?'已冻结':pending?'待领取':'使用中';
    const digits=String(x.m.id).replace(/\D/g,'').slice(-4).padStart(4,'0');
    const payment=outgoing?(s.cards.find(c=>c.id===f.bankCardId)?.name||'原付款卡'):x.c.name+'的亲属卡';
    const who=outgoing?'使用人':'赠卡人';
    const actions=[];
    if(active&&outgoing)actions.push(['family-limit','调整额度','card'],['family-freeze',f.frozen?'恢复使用':'冻结卡片','lock']);
    if(active&&!outgoing&&pending)actions.push(['family-accept','领取亲属卡','gift']);
    actions.push(['family-chat','查看聊天','user']);
    const history=all.filter(t=>t.relativeCardId===x.id);
    const ratio=Math.min(100,100*spent/Math.max(1,f.limitCents));
    return `<div class="fc-page">
      <section class="fc-face ${active&&!f.frozen?'':'fc-off'}">
       <div class="fc-top"><b>${icon('heart')} 亲属卡</b><span>${status}</span></div>
       <div class="fc-value"><small>${!active?'授权已结束':pending?'待领取额度':f.frozen?'冻结中 · 剩余额度':'可用额度'}</small>
        <strong>${M.money(amount)}</strong></div>
       <div class="fc-bar"><div style="width:${ratio}%"></div></div>
       <div class="fc-caption"><span>已用 ${M.money(spent)}</span><span>总额度 ${M.money(f.limitCents)}</span></div>
      </section>
      <div class="fc-actions">${actions.map(([id,label,glyph])=>button(id,icon(glyph)+'<span>'+label+'</span>')).join('')}</div>
      <section class="fc-info">
       <div class="fc-person"><i>${h(Array.from(x.c.name||'友')[0])}</i><div><small>${who}</small><b>${h(x.c.name)}</b></div><span>•••• ${h(digits)}</span></div>
       <div><span>付款方式</span><strong>${h(payment)}</strong></div>
       ${x.m.note?`<div><span>留言</span><strong>${h(x.m.note)}</strong></div>`:''}
      </section>
      <h2>卡片动态与消费</h2><div class="nw-list">${history.length?rows(history):'<div class="fc-empty">暂无记录</div>'}</div>
      ${active?button('family-revoke','解除亲属卡','fc-revoke'):''}
     </div>`;
  }
  function render() {
    const scroll = root.querySelector("main")?.scrollTop || 0;
    const cardScroll = root.querySelector(".nw-cards")?.scrollLeft || 0;
    if(!window.PhoneVisit?.billing) window.MiuFamily?.sync();
    const s = state(),
      all = s.transactions;
    orderKinds=new Map(s.orders.map(o=>[o.id,o.kind]));
    root.dataset.page = page;
    root.style.backgroundImage = s.bgImage
      ? "linear-gradient(#f5f6f8df,#f5f6f8ef),url(" +
        JSON.stringify(s.bgImage) +
        ")"
      : "";
    const month = new Date().toLocaleDateString("sv-SE").slice(0, 7),
      expense = all
        .filter((t) => t.type === "expense" && t.category!=="虚拟余额调整" && String(t.date||'').startsWith(month))
        .reduce((n, t) => n + (t.amountCents ?? Math.round(t.amount * 100)), 0),
      income = all
        .filter((t) => t.type === "income" && t.category!=="虚拟余额调整" && String(t.date||'').startsWith(month))
        .reduce((n, t) => n + (t.amountCents ?? Math.round(t.amount * 100)), 0);
    let body = "",
      title =
        {
          background: "钱包背景",
          home: "钱包",
          activity: "账单",
          card: "我的卡片",
          transaction: "交易详情",
          add: "添加卡片",
          balance: "设置",
          "balance-edit": "余额管理",
          record: "记一笔",
          family: "亲属卡",
          "family-card": "亲属卡详情",
          "family-limit": "修改额度",
          "family-spend": "亲属卡消费",
          security: "支付安全",
          address: "我的收货信息",
        }[page] || "钱包";
    if (page === "home") {
      const defaultId = s.defaultCardId || s.cards[0].id;
      body = `<section class="nw-total"><p>总余额</p><strong>${M.money(Math.round(s.netAsset * 100))}</strong><div class="nw-account-count">${s.cards.length} 张卡片</div></section>
        <div class="nw-section"><h2>我的卡片</h2>${button("add", icon("plus"), "nw-add-card")}</div>
        <div class="nw-cards" aria-label="银行卡，左右滑动切换">${s.cards.map((c) => `<button aria-label="查看 ${h(c.name)} 尾号 ${h(c.tail)}" data-w="card:${h(c.id)}">${P.cardMarkup(c)}<span class="nw-card-meta"><b>${h(c.name)}</b><small>${c.id === defaultId ? "默认付款卡" : "尾号 " + h(c.tail)}</small></span></button>`).join("")}</div>
        <div class="nw-monthly"><div><span>本月支出</span><strong>${M.money(expense)}</strong></div><div><span>本月收入</span><strong class="income">${M.money(income)}</strong></div></div>
        <div class="nw-section"><h2>最近交易</h2></div><div class="nw-list">${rows(all.slice(0, 3))}</div>`;
    }
    if (page === "card") {
      const c = s.cards.find((c) => c.id === selected);
      if (!c) {
        page = "home";
        selected = "";
        render();
        return;
      }
      body = `${P.cardMarkup(c)}<div class="nw-group"><p><span>卡号</span><b>•••• ${h(c.tail)}</b></p><p><span>默认付款卡</span>${button("default", (s.defaultCardId || s.cards[0].id) === c.id ? "已设为默认" : "设为默认", "nw-inline-button")}</p></div><div class="nw-card-actions">${button("edit-balance", icon("plus") + " 余额管理")}</div><div class="nw-section"><h2>卡片交易</h2></div><div class="nw-list">${rows(all.filter((t) => t.bankCardId === c.id))}</div>${s.cards.length > 1 ? button("remove-card", "移除卡片", "nw-danger") : ""}`;
    }
    if (page === "activity")
      body = `<div class="nw-search">${icon("search")}<input id="nw-search" placeholder="搜索店铺、备注或日期" aria-label="搜索交易" value="${h(query)}"></div><div class="nw-filters">${[
        ["all", "全部"],
        ["expense", "支出"],
        ["income", "收入"],
        ["family", "亲属卡"],
      ]
        .map(
          ([k, v]) =>
            `<button data-w="filter:${k}" aria-pressed="${filter === k}">${v}</button>`,
        )
        .join(
          "",
        )}</div><div class="nw-list" id="nw-results">${activityRows()}</div>`;
    if (page === "transaction") {
      const t = all.find((t) => String(t.id) === selected),
        c = t && s.cards.find((c) => c.id === t.bankCardId);
      body = t
        ? `<div class="nw-receipt"><i>${icon(txIcon(t))}</i><h2>${h(t.category)}</h2><strong>${txAmount(t)}</strong><p>${icon("check")} ${t.type==='authorization'?'已记录 · 不影响现金余额':'交易成功'}</p></div><div class="nw-group"><p><span>交易时间</span><b>${h(t.date)} ${h(t.time)}</b></p><p><span>付款卡片</span><b>${h(t.bankCardName || (c ? c.name + " · " + c.tail : "原账户余额"))}</b></p><p><span>交易编号</span><b class="nw-wrap">${h(t.id)}</b></p>${t.orderId ? `<p><span>关联订单</span>${button("order:" + t.orderId, "查看订单详情", "nw-inline-button")}</p>` : ""}${t.relativeCardId ? `<p><span>关联亲属卡</span>${button("family-card:"+t.relativeCardId,"查看亲属卡","nw-inline-button")}</p>` : ""}<label>备注<input id="nw-note" value="${h(t.note || "")}" maxlength="300" placeholder="添加备注"></label></div>${button("save-note", "保存备注", "nw-primary")}`
        : '<div class="nw-empty">找不到这条记录</div>';
    }
    if (page === "add" || page === "edit-card") {
      const c =
        page === "edit-card" ? s.cards.find((c) => c.id === selected) : null;
      title = c ? "编辑卡片" : "添加卡片";
      body = `<div id="nw-card-preview">${P.cardMarkup(c || { name: "MIU DAILY", tail: "2026", tone: "lavender", balanceCents: 0 })}</div><form data-form="${c ? "edit-card" : "card"}"><label>卡片名称<input name="name" required maxlength="30" value="${h(c?.name || "")}" placeholder="例如 MIU DAILY"></label><label>卡号后四位<input name="tail" required pattern="[0-9]{4}" maxlength="4" inputmode="numeric" value="${h(c?.tail || "")}" placeholder="2026"></label><fieldset class="nw-theme-picker"><legend>卡片外观</legend>${themes.map(([k, v]) => `<label title="${v}"><input type="radio" name="tone" value="${k}" ${(c?.tone || "lavender") === k ? "checked" : ""}><span data-tone="${k}"></span><small>${v}</small></label>`).join("")}</fieldset>${c ? "" : '<label>初始虚拟余额<input name="balance" type="number" min="0" step="0.01" value="0" required></label>'}<button class="nw-primary">${c ? "保存卡片" : "添加到钱包"}</button></form>`;
    }
    if (page === "balance")
      body = `<h2 class="nw-settings-label">支付与配送</h2><div class="nw-list">${[
        ["security", "lock", "支付密码"],
        ["address", "pin", "收货信息"],
        ["orders", "bag", "全部订单"],
        ["family", "heart", "亲属卡"],
      ]
        .map(([a, i, l]) =>
          button(
            a,
            `<i>${icon(i)}</i><span>${l}</span>${icon("chevron")}`,
            "nw-setting",
          ),
        )
        .join(
          "",
        )}</div><h2 class="nw-settings-label">账单与外观</h2><div class="nw-list">${[
        ["record", "receipt", "手动记账"],
        ["export", "activity", "导出账单"],
        ["background", "spark", "钱包背景"],
      ]
        .map(([a, i, l]) =>
          button(
            a,
            `<i>${icon(i)}</i><span>${l}</span>${icon("chevron")}`,
            "nw-setting",
          ),
        )
        .join("")}</div>`;
    if (page === "balance-edit")
      body = `<p class="nw-help">余额调整会记录到账单中。</p><form data-form="balance-edit"><label>选择卡片<select name="bank">${s.cards.map((c) => `<option value="${h(c.id)}" ${selected === c.id ? "selected" : ""}>${h(c.name)} · ${h(c.tail)}</option>`).join("")}</select></label><label>新的虚拟余额<input name="balance" type="number" min="0" step="0.01" value="${((s.cards.find((c) => c.id === selected) || s.cards[0]).balanceCents / 100).toFixed(2)}" required></label><button class="nw-primary">保存余额</button></form>`;
    if (page === 'background') body = `<div class="nw-group"><p><span>当前背景</span><b>${s.bgImage?'自定义图片':'默认背景'}</b></p></div><div class="nw-card-actions">${button('choose-background','选择图片')}${s.bgImage?button('remove-background','移除背景'):''}</div>`;
    if (page === "address") {
      const a = s.addresses.self || { name: "我", line: "你的住处 · 虚拟地址" };
      body = `<form data-form="address"><label>收货人<input name="name" maxlength="60" required value="${h(a.name)}"></label><label>收货地址<input name="line" maxlength="200" required value="${h(a.line)}"></label><button class="nw-primary">保存收货信息</button></form>`;
    }
    if (page === "security")
      body = `<div class="nw-settings-hero">${icon("lock")}<p>${s.security.hash ? "支付密码已设置。每次付款均需验证。" : "设置六位数字密码，用于小手机内付款。"}</p></div><div class="nw-group"><p><span>付款验证</span><b>六位支付密码</b></p><p><span>默认付款卡</span><b>${h((s.cards.find((c) => c.id === s.defaultCardId) || s.cards[0]).name)}</b></p></div>${button("change-pin", s.security.hash ? "修改支付密码" : "设置支付密码", "nw-primary")}<p class="nw-footnote">请记住你的密码，修改时需要验证原密码。</p>`;
    if (page === "record")
      body = `<form data-form="record"><label>交易名称<input name="category" required maxlength="80" placeholder="输入交易名称"></label><label>收支类型<select name="type"><option value="expense">支出</option><option value="income">收入</option></select></label><label>金额<input name="amount" required type="number" min="0.01" step="0.01"></label><label data-record-bank hidden>入账卡片<select name="bank">${s.cards.map((c) => `<option value="${h(c.id)}">${h(c.name)} · ${h(c.tail)}</option>`).join("")}</select></label><button class="nw-primary">保存记录</button></form>`;
    if (page === 'family') {
      const items=family();
      body=['in','out'].map(direction=>{
        const list=items.filter(x=>x.m.isSelf===(direction==='out'));
        return `<div class="nw-section"><h2>${direction==='in'?'我收到的':'我赠送的'}</h2></div><div class="nw-list">${list.map(x=>{const f=s.familyCards.find(f=>f.id===x.id);return button('family-card:'+x.id,`<i>${icon('heart')}</i><span><b>${h(x.c.name)}</b><small>${f?.revokedAt?'已解除':f?.frozen?'已冻结':f?.status==='received'?'使用中':f?.status==='refunded'?'已退还':'待领取'}</small></span><b>${M.money(f?.status==='refunded'?0:f?M.familyRemaining(f):Math.round(Number(x.m.amount)*100))}</b>`, 'nw-setting');}).join('')||'<div class="nw-empty">'+(direction==='in'?'还没有收到亲属卡':'还没有赠送亲属卡')+'</div>'}</div>`;
      }).join('');
    }
    if (page === 'family-card' || page === 'family-limit') {
      const x=family().find(x=>x.id===selected),f=s.familyCards.find(f=>f.id===selected);
      if(x&&f){
        const active=f.status!=='refunded';
        body=page==='family-limit'?`<p class="nw-help">已使用 ${M.money(f.spentCents||0)}，总额度不能低于已使用金额。</p><form data-form="family-limit"><label>总额度<input name="limit" type="number" min="${Math.max(1,f.spentCents||0)/100}" step="0.01" required value="${(f.limitCents/100).toFixed(2)}"></label><p class="nw-help">修改后会通知 ${h(x.c.name)}，消费仍从原付款卡扣款。</p><button class="nw-primary" type="submit">验证密码并保存</button></form>`:
          familyDetail(x,f,s,all,active);
      }else body='<div class="nw-empty">找不到这张亲属卡</div>';
    }
    const isRoot = ["home", "activity", "balance"].includes(page);
    root.innerHTML = `<header class="${isRoot ? "nw-root-header" : ""}">${isRoot ? "" : button("back", icon("back"), "nw-icon-button")}<h1>${title}</h1>${isRoot ? button("desktop", icon("close"), "nw-icon-button") : page === "card" ? button("edit-card", "编辑", "nw-inline-button") : '<span class="nw-header-space"></span>'}</header><main>${body}<p class="nw-status" role="status" aria-live="polite"></p></main>${
      isRoot
        ? `<nav aria-label="钱包导航">${[
            ["home", "card", "卡片"],
            ["activity", "receipt", "账单"],
            ["balance", "user", "设置"],
          ]
            .map(
              ([a, i, l]) =>
                `<button data-w="${a}" aria-current="${page === a ? "page" : "false"}">${icon(i)}<span>${l}</span></button>`,
            )
            .join("")}</nav>`
        : ""
    }`;
    root.querySelector("main").scrollTop = scroll;
    const slider = root.querySelector(".nw-cards");
    if (slider) slider.scrollLeft = cardScroll;
  }
  const error = (e) => {
    const node = root.querySelector("[role=status]");
    if (node) node.textContent = e.message || String(e);
  };
  root.onclick = async (e) => {
    const b = e.target.closest("[data-w]");
    if (!b || processing) return;
    if (
      dirty &&
      !["save-note"].includes(b.dataset.w) &&
      !confirm("有未保存的修改，确定离开？")
    )
      return;
    dirty = false;
    const [a, ...parts] = b.dataset.w.split(":"),
      id = parts.join(":");
    try {
      if (a === "desktop") {
        root.hidden = true;
        return;
      }
      if (a === "back") {
        const prev = trail.pop() || ["home", ""];
        dirty = false;
        page = prev[0];
        selected = prev[1];
        render();
        return;
      }
      if (a === "filter") {
        filter = id;
        render();
        return;
      }
      if (["card", "transaction", "family-card", "family-spend"].includes(a)) {
        go(a, id);
        return;
      }
      if (a === "orders" || a === "order") {
        window.MiuCommerce?.openOrders(id || null);
        return;
      }
      if (a === "edit-balance") {
        go("balance-edit", selected);
        return;
      }
      if (a === "edit-card") {
        go("edit-card", selected);
        return;
      }
      if (a === "default") {
        await P.mutate((s) => {
          s.defaultCardId = selected;
          return s;
        });
        return;
      }
      if (a === "save-note") {
        const note = root.querySelector("#nw-note").value;
        await P.mutate((s) => {
          s.transactions.find((t) => String(t.id) === selected).note = note;
          return s;
        });
        return;
      }
      if (a === "remove-card") {
        const c = state().cards.find((c) => c.id === selected);
        if (c.balanceCents !== 0) throw Error("请先把这张卡的虚拟余额调整为 0");
        if (
          state().orders.some(
            (o) =>
              o.paymentCardId === c.id &&
              !o.cancelledAt &&
              M.status(o).index < 3,
          )
        )
          throw Error("这张卡仍有关联中的订单，请在完成或取消订单后移除");
        if (confirm("移除这张虚拟卡片？交易记录会保留。")) {
          await P.mutate((s) => M.removeCard(s, selected));
          go("home");
        }
        return;
      }
      if (a === "change-pin") {
        await P.changePin();
        render();
        return;
      }
      if (a === "family-chat") {
        const x = family().find((x) => x.id === selected);
        root.hidden = true;
        openChatRoom(x.c.id);
        return;
      }
      if(a==='family-limit'){go('family-limit',selected);return;}
      if(a==='family-accept'){
        const x=family().find(x=>x.id===selected);if(!x||x.m.isSelf)return;
        await window.MiuFamily.decision(x.c,x.m,'received');render();return;
      }
      if (a === 'family-revoke') {
        const x=family().find(x=>x.id===selected);if(!x)return;
        if(!confirm('解除后将无法继续使用这张亲属卡，并通知 '+x.c.name+'。已付款订单与历史流水会保留。'))return;
        await window.MiuFamily.update(selected,'revoked');render();return;
      }
      if (a === 'family-freeze') {
        const f=state().familyCards.find(f=>f.id===selected);if(!f||f.direction!=='out')return;
        await window.MiuFamily.update(selected,f.frozen?'resumed':'frozen');render();return;
      }
      if (a === "export") {
        const blob = new Blob(
            [
              JSON.stringify(
                {
                  cards: state().cards,
                  transactions: state().transactions,
                  orders: state().orders,
                  familyCards: state().familyCards,
                },
                null,
                2,
              ),
            ],
            { type: "application/json" },
          ),
          url = URL.createObjectURL(blob),
          link = document.createElement("a");
        link.href = url;
        link.download = "miu-wallet-statement.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
      if (a === "background") {
        go('background'); return;
      }
      if (a === 'choose-background') {changeWalletBg('local');return;}
      if (a === 'remove-background') {await P.mutate(s=>{s.bgImage='';return s;});render();return;
      }
      if (
        [
          "home",
          "activity",
          "balance",
          "add",
          "record",
          "family",
          "security",
          "balance-edit",
          "address",
        ].includes(a)
      )
        go(a);
    } catch (err) {
      error(err);
    }
  };
  root.oninput = (e) => {
    if (e.target.id !== "nw-search") dirty = true;
    if (e.target.id === "nw-search") {
      query = e.target.value;
      root.querySelector("#nw-results").innerHTML = activityRows();
    }
    if (e.target.closest("[data-form=card],[data-form=edit-card]")) {
      const fd = new FormData(e.target.form);
      root.querySelector("#nw-card-preview").innerHTML = P.cardMarkup({
        name: fd.get("name") || "MIU DAILY",
        tail: fd.get("tail") || "2026",
        tone: fd.get("tone"),
        balanceCents:
          page === "edit-card"
            ? state().cards.find((c) => c.id === selected)?.balanceCents || 0
            : Math.max(0, Math.round(Number(fd.get("balance") || 0) * 100)),
      });
    }
  };
  root.onchange = (e) => {
    dirty = true;
    if (e.target.matches("[data-form=record] select[name=type]")) {
      e.target.form.querySelector("[data-record-bank]").hidden =
        e.target.value !== "income";
    }
    if (e.target.matches("[data-form=balance-edit] select")) {
      const c = state().cards.find((c) => c.id === e.target.value);
      e.target.form.elements.balance.value = (c.balanceCents / 100).toFixed(2);
    }
  };
  root.onsubmit = async (e) => {
    e.preventDefault();
    if (processing) return;
    processing = true;
    const form = e.target,
      fd = new FormData(form),
      kind = form.dataset.form;
    form
      .querySelector("button[type=submit],button:not([type])")
      ?.setAttribute("disabled", "");
    try {
      if(kind==='family-limit'){
        const value=M.cents(fd.get('limit')),f=state().familyCards.find(f=>f.id===selected);
        if(!f||f.direction!=='out'||f.status==='refunded')throw Error('这张亲属卡不能修改额度');
        if(value<=0||value<(f.spentCents||0))throw Error('总额度不能低于已使用金额');
        if(value===f.limitCents){finish('family-card',selected);return;}
        const auth=await P.authorize({amount:0,displayAmount:value,title:'修改亲属卡额度',confirmLabel:'确认修改',hint:'更新授权额度，不扣除余额',fixedCardId:f.bankCardId});
        if(!auth)return;
        await window.MiuFamily.update(selected,'limit',value,auth);finish('family-card',selected);return;
      }
      if (kind === "address") {
        if (!String(fd.get("name")).trim() || !String(fd.get("line")).trim())
          throw Error("请填写收货人和地址");
        await P.mutate((s) => {
          s.addresses.self = {
            name: String(fd.get("name")).trim(),
            line: String(fd.get("line")).trim(),
          };
          return s;
        });
        finish("balance");
        return;
      }
      if (kind === "balance-edit") {
        await P.mutate((s) =>
          M.adjust(s, String(fd.get("bank")), fd.get("balance")),
        );
        finish("card", String(fd.get("bank")));
        return;
      }
      if (kind === "card" || kind === "edit-card") {
        const name = String(fd.get("name")).trim(),
          tail = String(fd.get("tail")),
          tone = String(fd.get("tone"));
        if (!name || !/^\d{4}$/.test(tail))
          throw Error("请填写卡片名称和四位尾号");
        let id = selected;
        await P.mutate((s) => {
          if (
            s.cards.some(
              (c) => c.id !== id && c.name === name && c.tail === tail,
            )
          )
            throw Error("这张卡片已添加");
          if (kind === "card") {
            id = crypto.randomUUID();
            s.cards.push({ id, name, tail, tone, balanceCents: 0 });
            s = M.adjust(s, id, fd.get("balance"));
          } else
            Object.assign(
              s.cards.find((c) => c.id === id),
              { name, tail, tone },
            );
          return s;
        });
        finish("card", id);
        return;
      }
      const amount = M.cents(fd.get("amount"));
      if (amount <= 0) throw Error("请输入大于 0 的金额");
      let category = String(fd.get("category") || "").trim();
      if (!category) throw Error("请填写交易说明");
      let cardId = String(fd.get("bank") || ""),
        type = String(fd.get("type") || "expense"),
        relativeCardId;
      if (kind === "family-spend") {
        const x = family().find((x) => x.id === selected),
          used = state()
            .transactions.filter((t) => t.relativeCardId === selected)
            .reduce(
              (n, t) => n + (t.amountCents ?? Math.round(t.amount * 100)),
              0,
            );
        if (
          !x ||
          x.m.isSelf ||
          x.m.walletFrozen ||
          x.m.status !== "received" ||
          amount > Math.round(Number(x.m.amount) * 100) - used
        )
          throw Error("亲属卡状态或额度不足");
        relativeCardId = selected;
        type = "expense";
      }
      if (type === "expense") {
        const auth = await P.authorize({ amount, title: category });
        if (!auth) return;
        cardId = auth.cardId;
      }
      let txId = "manual-" + crypto.randomUUID();
      await P.mutate((s) => {
        if(relativeCardId){const x=family().find(x=>x.id===relativeCardId),used=s.transactions.filter(t=>t.relativeCardId===relativeCardId).reduce((n,t)=>n+(t.amountCents??Math.round(t.amount*100)),0);if(!x||x.m.walletFrozen||x.m.status!=='received'||amount>Math.round(Number(x.m.amount)*100)-used)throw Error('亲属卡状态或额度不足');}
        const c = s.cards.find((c) => c.id === cardId);
        if (!c || (type === "expense" && c.balanceCents < amount))
          throw Error("所选卡片余额不足");
        M.tx(s, { id: txId, type, amount, category, bankCardId: cardId });
        if (relativeCardId) s.transactions[0].relativeCardId = relativeCardId;
        return s;
      });
      if (relativeCardId) {
        const x = family().find((x) => x.id === relativeCardId);
        x.m.walletSpent = state()
          .transactions.filter((t) => t.relativeCardId === relativeCardId)
          .reduce((n, t) => n + t.amount, 0);
        await db.chats.put(x.c);
      }
      finish("transaction", txId);
    } catch (err) {
      error(err);
    } finally {
      ((processing = false), (dirty = false));
      form.querySelector("button[disabled]")?.removeAttribute("disabled");
    }
  };
  window.MiuWalletView = {
    showActivity(){page="activity";filter="all";query="";root.hidden=false;render();},
    openFamily(id) {window.MiuFamily.sync();root.hidden=false;go('family-card',id);},
    transactionForOrder(id) {
      const t = state().transactions.find((t) => t.orderId === id);
      if (t) go("transaction", String(t.id));
    },
  };
  window.openWallet = () => {
    window.MiuFamily?.sync();
    root.hidden = false;
    page = "home";
    dirty = false;
    selected = "";
    trail = [];
    render();
  };
  window.closeWallet = () => (root.hidden = true);
  window.loadAndRenderWallet = () => {
    if (!root.hidden) render();
  };
  window.addEventListener("miu-wallet-change", () => {
    if (!root.hidden && !processing && !dirty) render();
  });
})();
