/* One wallet for card balances, payment authorization, refunds and order receipts. */
(() => {
  "use strict";
  const M = window.MiuCommerceModel;
  const h = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const shapes = {
    back: "m14 5-7 7 7 7",
    close: "m6 6 12 12M6 18 18 6",
    plus: "M12 5v14M5 12h14",
    card: "M3 8h18M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm1 11h4",
    bag: "M5 7h14l1 14H4L5 7Zm3 0V6a4 4 0 0 1 8 0v1",
    food: "M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 21V3c-4 3-5 8 0 9",
    home: "m3 10 9-7 9 7M5 9v12h14V9M10 21v-7h4v7",
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 8 0 0 1 16 0",
    lock: "M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm6 4v3",
    check: "m5 12 4 4L19 6",
    chevron: "m9 5 7 7-7 7",
    clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
    pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Zm-4 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    gift: "M3 8h18v5H3V8Zm2 5v8h14v-8M12 8v13M12 8C3 8 5 1 8 3l4 5Zm0 0c9 0 7-7 4-5l-4 5",
    activity: "M4 20V10m8 10V4m8 16v-7",
    truck:
      "M3 5h11v13H3V5Zm11 5h4l3 4v4h-7M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    heart:
      "M20.8 5a5.5 5.5 0 0 0-7.8 0L12 6l-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.2A5.5 5.5 0 0 0 20.8 5Z",
    spark: "m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3",
    receipt: "M5 3h14v18l-3-2-4 2-4-2-3 2V3Zm4 5h6m-6 4h6",
    more: "M5 12h.01M12 12h.01M19 12h.01",
    minus: "M5 12h14",
  };
  const icon = (name, cls = "") =>
    `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[name] || shapes.card}"/></svg>`;
  const key = "miu_wallet_data";
  let busy = false;
  function data() {
    let raw;
    try {
      raw = JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      throw Error("钱包数据无法读取，请先恢复备份");
    }
    return M.ensure(raw || walletData);
  }
  function commit(state) {
    const ready = M.ensure(state);
    localStorage.setItem(key, JSON.stringify(ready));
    walletData = ready;
    window.dispatchEvent(new CustomEvent("miu-wallet-change"));
    return ready;
  }
  async function mutate(fn) {
    const run = () => {
      const s = data(),
        result = fn(s);
      if (result && typeof result.then === "function")
        throw Error("钱包更新必须同步完成");
      return commit(result?.state || result || s);
    };
    return navigator.locks
      ? navigator.locks.request("miu-wallet-write", run)
      : run();
  }
  const sheet = document.createElement("div");
  sheet.id = "miu-payment";
  sheet.hidden = true;
  document.body.append(sheet);
  async function digest(pin, salt) {
    if (!crypto.subtle)
      throw Error("当前浏览器不支持支付密码，请使用 HTTPS 页面");
    const input = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(pin),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: new TextEncoder().encode(salt),
        iterations: 120000,
        hash: "SHA-256",
      },
      input,
      256,
    );
    return [...new Uint8Array(bits)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
  }
  async function verify(pin) {
    const original = data().security;
    if (!original.hash) throw Error("请先设置支付密码");
    if ((original.lockedUntil || 0) > Date.now())
      throw Error("尝试次数较多，请稍后再试");
    const hash = await digest(pin, original.salt);
    let valid = false;
    await mutate((s) => {
      const result = M.pinAttempt(s, original.hash, hash === original.hash);
      valid = result.valid;
      return result.state;
    });
    if (!valid) throw Error("支付密码不正确");
    return original.hash;
  }
  const cardMini = (c) =>
    `<span class="mp-mini-card" data-tone="${h(c.tone)}">${icon("card")}</span>`;
  function authorize({
    amount = 0,
    title = "确认付款",
    changePin = false,
    displayAmount = amount, confirmLabel = "", hint = "虚拟余额付款", familyChatId = null, fixedCardId = null,
  } = {}) {
    if (busy) return Promise.resolve(null);
    const before = document.activeElement,
      s = data(),
      setup = !s.security.hash;
    busy = true;
    const paymentCards = [...s.cards.filter(c=>!fixedCardId||c.id===fixedCardId), ...(familyChatId ? s.familyCards.filter(f=>f.direction==='in'&&f.chatId===String(familyChatId)&&f.status==='received'&&!f.frozen).map(f=>({id:'family:'+f.id,name:f.name+'的亲属卡',tail:String(f.messageId).replace(/\D/g,'').slice(-4),tone:'rose',balanceCents:Math.min(M.familyRemaining(f),f.legacyCash?(s.cards.find(c=>c.id===f.bankCardId)?.balanceCents||0):Number.MAX_SAFE_INTEGER)})) : [])];
    const available = paymentCards.filter((c) => c.balanceCents >= amount);
    let chosen =
      available.find((c) => c.id === s.defaultCardId)?.id ||
      available[0]?.id ||
      s.cards[0]?.id;
    let closed = false;
    return new Promise((resolve) => {
      sheet.hidden = false;
      document.documentElement.classList.add("miu-pay-open");
      const finish = (value) => {
        if (closed) return;
        closed = true;
        busy = false;
        sheet.hidden = true;
        sheet.replaceChildren();
        document.documentElement.classList.remove("miu-pay-open");
        sheet.onkeydown = null;
        resolve(value);
        before?.focus?.({ preventScroll: true });
      };
      sheet.innerHTML = `<button class="mp-scrim" type="button" aria-label="取消付款"></button><section class="mp-sheet" role="dialog" aria-modal="true" aria-labelledby="mp-title"><div class="mp-grabber"></div><header><span>${icon("lock")} ${confirmLabel ? "安全验证" : "安全付款"}</span><button type="button" data-mp-close aria-label="关闭支付">${icon("close")}</button></header><div class="mp-amount"><p id="mp-title">${h(changePin ? "修改支付密码" : title)}</p>${changePin ? "" : `<strong>${M.money(displayAmount)}</strong>`}<small>${h(hint)}</small></div><form><div class="mp-cards" role="radiogroup" aria-label="选择付款卡">${changePin ? "" : paymentCards.map((c) => `<label class="mp-card-choice ${c.balanceCents < amount ? "mp-insufficient" : ""}"><input type="radio" name="card" value="${h(c.id)}" ${c.id === chosen ? "checked" : ""} ${c.balanceCents < amount ? "disabled" : ""}>${cardMini(c)}<span><b>${h(c.name)}</b><small>尾号 ${h(c.tail)} · 可用 ${M.money(c.balanceCents)}</small></span><i></i></label>`).join("")}</div><div class="mp-pin-area">${changePin && !setup ? '<label>当前支付密码<input name="oldpin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required autocomplete="off" placeholder="输入当前六位密码"></label>' : ""}<label>${setup ? "设置六位支付密码" : changePin ? "新支付密码" : "输入六位支付密码"}<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required autocomplete="off" placeholder="● ● ● ● ● ●"></label>${setup || changePin ? '<label>再次确认密码<input name="confirm" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required autocomplete="off" placeholder="再次输入六位密码"></label>' : ""}</div><p class="mp-error" role="status" aria-live="polite"></p><button class="mp-submit" type="submit" ${!changePin && !available.length ? "disabled" : ""}>${changePin ? "保存支付密码" : confirmLabel ? h(setup ? "设置密码并"+confirmLabel : confirmLabel) : setup ? "设置密码并支付" : "支付 " + M.money(amount)}</button>${!changePin && !available.length ? '<p class="mp-hint">没有余额足够的卡片，可先到钱包调整虚拟余额。</p>' : ""}</form></section>`;
      const cancel = () => {
        if (!submitting) finish(null);
      };
      sheet.querySelector(".mp-scrim").onclick = cancel;
      sheet.querySelector("[data-mp-close]").onclick = cancel;
      sheet.onkeydown = (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          cancel();
        }
        if (e.key === "Tab") {
          const els = [
              ...sheet.querySelectorAll(
                "button:not([disabled]),input:not([disabled])",
              ),
            ],
            first = els[0],
            last = els[els.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      };
      const form = sheet.querySelector("form");
      let submitting = false;
      form.onsubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        submitting = true;
        const b = form.querySelector("[type=submit]"),
          error = form.querySelector("[role=status]");
        b.disabled = true;
        error.textContent = "";
        let verifiedHash;
        try {
          const fd = new FormData(form),
            pin = String(fd.get("pin") || "");
          if (!/^\d{6}$/.test(pin)) throw Error("请输入六位数字密码");
          const current = data();
          if (!setup && current.security.hash !== s.security.hash)
            throw Error("支付设置已更新，请关闭后重试");
          if (changePin && !setup) await verify(String(fd.get("oldpin") || ""));
          if (setup || changePin) {
            if (pin !== fd.get("confirm")) throw Error("两次密码不一致");
            const salt = crypto.randomUUID(),
              hash = await digest(pin, salt);
            await mutate((d) => {
              if (!setup && d.security.hash !== s.security.hash)
                throw Error("支付密码已更新，请重试");
              if (setup && d.security.hash)
                throw Error("密码已设置，请关闭重试");
              d.security = { salt, hash, failures: 0, lockedUntil: 0 };
              verifiedHash = hash;
              return d;
            });
          } else verifiedHash = await verify(pin);
          if (!changePin) {
            chosen = String(fd.get("card") || "");
            const fresh = data();
            const f = chosen.startsWith("family:") && fresh.familyCards.find(f=>f.id===chosen.slice(7));
            const c = f ? {balanceCents:!f.frozen&&f.status==='received'?M.familyRemaining(f):0} : fresh.cards.find((c) => c.id === chosen);
            if (!c || c.balanceCents < amount) throw Error("所选卡片余额不足");
          }
          finish({ cardId: chosen, authorized: true, verifier: verifiedHash });
        } catch (err) {
          error.textContent = err.message;
          form.querySelector("[name=pin]").value = "";
        } finally {
          submitting = false;
          if (!closed) b.disabled = false;
        }
      };
      sheet
        .querySelector("[name=oldpin],[name=pin]")
        ?.focus({ preventScroll: true });
    });
  }
  function cardMarkup(c) {
    return `<div class="nw-bank" data-tone="${h(c.tone || "dark")}"><div class="nw-card-top"><strong>${h(c.name)}</strong><span>借记卡</span></div><div class="nw-card-orbit" aria-hidden="true"></div><div class="nw-chip" aria-hidden="true"></div><div class="nw-card-funds"><small>可用余额</small><b>${M.money(c.balanceCents)}</b></div><footer><span>•••• &nbsp; ${h(c.tail)}</span><b>miu<span>pay</span></b></footer></div>`;
  }
  function legacy(type, amount, category) {
    const s = data(),
      value = M.cents(Number(amount).toFixed(2));
    if (value <= 0) return;
    const c = s.cards.find((c) => c.id === s.defaultCardId) || s.cards[0];
    M.tx(s, {
      id: "legacy-" + crypto.randomUUID(),
      type,
      amount: value,
      category: category || "收支记录",
      bankCardId: c.id,
    });
    commit(s);
    return s.transactions[0];
  }
  window.handleTransaction = legacy;
  window.MiuPay = {
    M,
    h,
    icon,
    data,
    commit,
    mutate,
    authorize,
    verify,
    cardMarkup,
    cardMini,
    async purchase(draft) {
      const prior = data().orders.find((o) => o.id === draft.id);
      if (prior) {
        M.purchase(data(), draft, prior.paymentCardId);
        return prior;
      }
      window.MiuFamily?.sync();
      const q = M.quote(draft.kind, draft.lines),
        approval = await authorize({
          amount: q.total,
          familyChatId: draft.chatId,
          title: "送给 " + draft.recipientName,
        });
      if (!approval) return null;
      let order;
      await mutate((s) => {
        if (s.security.hash !== approval.verifier)
          throw Error("支付密码已更新，请重新付款");
        const result = M.purchase(s, draft, approval.cardId);
        order = result.order;
        return result.state;
      });
      return order;
    },
    async fundMessage(category, amountValue) {
      const amount = M.cents(amountValue);
      if (amount <= 0) throw Error("请输入正确金额");
      const auth = await authorize({ amount, title: category });
      if (!auth) return null;
      const txId = "message-" + crypto.randomUUID();
      await mutate((s) => {
        if (s.security.hash !== auth.verifier)
          throw Error("支付密码已更新，请重新付款");
        const c = s.cards.find((c) => c.id === auth.cardId);
        if (!c || c.balanceCents < amount) throw Error("所选卡片余额不足");
        M.tx(s, {
          id: txId,
          type: "expense",
          amount,
          category,
          bankCardId: c.id,
        });
        return s;
      });
      return { cardId: auth.cardId, txId };
    },
    async changePin() {
      return authorize({ changePin: true });
    },
    refundTransfer(msg, chat) {
      if (msg.transferBy !== "me") return;
      const s = data(),
        id = "refund-transfer-" + msg.id;
      if (s.transactions.some((t) => t.id === id)) return;
      const c = s.cards.find((c) => c.id === msg.bankCardId) || s.cards[0];
      M.tx(s, {
        id,
        type: "income",
        amount: M.cents(msg.amount),
        category: "转账退款 · " + chat.name,
        bankCardId: c.id,
      });
      commit(s);
    },
  };
  try {
    commit(data());
  } catch (error) {
    console.error("钱包初始化失败", error);
  }
  window.addEventListener("storage", (e) => {
    if (e.key === key) {
      try {
        walletData = data();
        window.dispatchEvent(new CustomEvent("miu-wallet-change"));
      } catch (error) {
        console.error(error);
      }
    }
  });
})();
