/* Shared virtual wallet and order rules. Amounts are stored as integer cents. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MiuCommerceModel = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const cents = (v) => {
    if (!/^-?\d+(?:\.\d{1,2})?$/.test(String(v).trim()))
      throw Error("请输入最多两位小数的金额");
    const n = Math.round(Number(v) * 100);
    if (!Number.isSafeInteger(n) || Math.abs(n) > 1e11)
      throw Error("金额超出范围");
    return n;
  };
  const money = (n) =>
    "¥" +
    (Number(n || 0) / 100).toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const catalog = [
    {
      id: "green-bowl",
      kind: "food",
      name: "时蔬轻食能量碗",
      subtitle: "时令鲜蔬 · 谷物 · 柠檬油醋汁",
      price: 4800,
      store: "Green & Grain",
      category: "轻食",
      image: "bowl",
      rating: "4.9",
      reviews: 286,
      distance: "1.2 km",
      eta: "20–30 分钟",
      delivery: 400,
      service: 200,
      options: ["经典油醋汁", "低脂酸奶酱"],
      badge: "人气之选",
    },
    {
      id: "green-salad",
      kind: "food",
      name: "牛油果谷物沙拉",
      subtitle: "牛油果 · 杂粮 · 时蔬 · 自选酱汁",
      price: 3600,
      store: "Green & Grain",
      category: "轻食",
      image: "salad",
      rating: "4.9",
      reviews: 286,
      distance: "1.2 km",
      eta: "20–30 分钟",
      delivery: 400,
      service: 200,
      options: ["经典凯撒酱", "酱汁分装"],
      badge: "清爽推荐",
    },
    {
      id: "burger-classic",
      kind: "food",
      name: "双层芝士牛肉堡",
      subtitle: "双层安格斯牛肉 · 切达芝士 · 布里欧修面包",
      price: 4200,
      store: "The Burger Social",
      category: "汉堡",
      image: "burger",
      rating: "4.8",
      reviews: 512,
      distance: "1.8 km",
      eta: "25–35 分钟",
      delivery: 500,
      service: 200,
      options: ["标准配方", "不加酸黄瓜", "不加洋葱"],
      badge: "最受欢迎",
    },
    {
      id: "pizza-margherita",
      kind: "food",
      name: "意式香肠薄底披萨",
      subtitle: "手工薄底 · 马苏里拉 · 意式香肠 · 番茄",
      price: 6800,
      store: "Little Italy",
      category: "披萨",
      image: "pizza",
      rating: "4.7",
      reviews: 194,
      distance: "2.4 km",
      eta: "30–40 分钟",
      delivery: 600,
      service: 300,
      options: ["9 英寸", "薄脆饼底"],
      badge: "手工现烤",
    },
    {
      id: "coffee-oat",
      kind: "food",
      name: "燕麦拿铁",
      subtitle: "双份浓缩 · 丝滑燕麦奶 · 轻烘焙",
      price: 2800,
      store: "Sunday Coffee",
      category: "咖啡",
      image: "coffee",
      rating: "4.9",
      reviews: 341,
      distance: "0.6 km",
      eta: "15–25 分钟",
      delivery: 300,
      service: 100,
      options: ["冰 · 标准甜", "热 · 无糖", "冰 · 无糖"],
      badge: "每日精选",
    },
    {
      id: "coffee-croissant",
      kind: "food",
      name: "黄油可颂",
      subtitle: "法式发酵黄油 · 每日烘焙 · 层层酥香",
      price: 2200,
      store: "Sunday Coffee",
      category: "咖啡",
      image: "croissant",
      rating: "4.9",
      reviews: 341,
      distance: "0.6 km",
      eta: "15–25 分钟",
      delivery: 300,
      service: 100,
      options: ["原味", "加热"],
      badge: "烘焙小食",
    },
    {
      id: "sushi-salmon",
      kind: "food",
      name: "加州卷寿司拼盘",
      subtitle: "加州卷 · 蟹柳 · 飞鱼籽 · 味噌汤",
      price: 7800,
      store: "Koi Kitchen",
      category: "日料",
      image: "sushi",
      rating: "4.8",
      reviews: 208,
      distance: "2.1 km",
      eta: "25–35 分钟",
      delivery: 600,
      service: 300,
      options: ["标准配方", "不放芥末"],
      badge: "主厨推荐",
    },
    {
      id: "cake-berry",
      kind: "food",
      name: "草莓奶冻杯",
      subtitle: "新鲜草莓 · 香草奶冻 · 轻甜细腻",
      price: 3900,
      store: "Maison Sweet",
      category: "甜点",
      image: "cake",
      rating: "4.9",
      reviews: 165,
      distance: "1.5 km",
      eta: "20–30 分钟",
      delivery: 400,
      service: 200,
      options: ["标准甜", "少甜"],
      badge: "甜蜜礼物",
    },
    {
      id: "headphones",
      kind: "shop",
      name: "Studio 无线降噪耳机",
      subtitle: "40 小时续航 · 主动降噪 · 蓝牙 5.3 · 柔软耳罩",
      price: 89900,
      store: "Studio Audio",
      category: "数码",
      image: "headphones",
      rating: "4.8",
      reviews: 1248,
      distance: "本地配送中心 · 8.6 km",
      eta: "明天送达",
      delivery: 0,
      service: 0,
      options: ["石墨黑", "奶油白"],
      badge: "精选好物",
    },
    {
      id: "perfume",
      kind: "shop",
      name: "N°5 花香香水",
      subtitle: "花香调 · 玫瑰 · 茉莉 | Eau de Parfum 50 ml",
      price: 45900,
      store: "Beauty Select",
      category: "香氛",
      image: "perfume",
      rating: "4.7",
      reviews: 638,
      distance: "品牌仓库 · 26 km",
      eta: "1–2 天送达",
      delivery: 0,
      service: 0,
      options: ["50 ml · 原装", "50 ml · 礼盒装"],
      badge: "送礼之选",
    },
    {
      id: "flowers",
      kind: "shop",
      name: "A little love 鲜花花束",
      subtitle: "柔粉玫瑰 · 当季配花 · 手写贺卡",
      price: 23900,
      store: "Bloom Studio",
      category: "鲜花",
      image: "flowers",
      rating: "4.9",
      reviews: 482,
      distance: "花艺工作室 · 3.2 km",
      eta: "明天送达",
      delivery: 0,
      service: 0,
      options: ["柔粉色系", "奶白色系"],
      badge: "心意精选",
    },
    {
      id: "camera",
      kind: "shop",
      name: "Everyday 摄影相机",
      subtitle: "高清成像 · 自动曝光 · 可换镜头 · 留住日常",
      price: 69900,
      store: "Everyday Camera",
      category: "数码",
      image: "camera",
      rating: "4.8",
      reviews: 926,
      distance: "本地配送中心 · 8.6 km",
      eta: "明天送达",
      delivery: 0,
      service: 0,
      options: ["经典黑", "黑银色"],
      badge: "畅销精选",
    },
    {
      id: "candle",
      kind: "shop",
      name: "Slow Sunday 香氛蜡烛",
      subtitle: "无花果与雪松 · 天然植物蜡 · 200 g",
      price: 16800,
      store: "Slow Living",
      category: "家居",
      image: "candle",
      rating: "4.6",
      reviews: 356,
      distance: "品牌仓库 · 18 km",
      eta: "1–2 天送达",
      delivery: 0,
      service: 0,
      options: ["无花果与雪松", "白茶与鼠尾草"],
      badge: "温柔日常",
    },
    {
      id: "bag",
      kind: "shop",
      name: "Everyday 轻量双肩包",
      subtitle: "轻量织物 · 内置收纳袋 · 日常大容量",
      price: 12900,
      store: "Objects for Days",
      category: "配饰",
      image: "bag",
      rating: "4.7",
      reviews: 714,
      distance: "本地配送中心 · 8.6 km",
      eta: "明天送达",
      delivery: 0,
      service: 0,
      options: ["经典黑", "炭灰"],
      badge: "日常百搭",
    },
  ];
  function ensure(source) {
    const s = clone(source || {});
    s.transactions = Array.isArray(s.transactions) ? s.transactions : [];
    s.orders = Array.isArray(s.orders) ? s.orders : [];
    s.familyCards = Array.isArray(s.familyCards) ? s.familyCards : [];
    s.cards =
      Array.isArray(s.cards) && s.cards.length
        ? s.cards
        : [
            {
              id: "miu-balance",
              name: "MIU BALANCE",
              tail: "0826",
              tone: "dark",
            },
          ];
    if (s.accountVersion !== 2) {
      s.cards.forEach((c, i) => {
        c.balanceCents =
          i === 0 ? Math.round(Number(s.netAsset || 0) * 100) : 0;
      });
      s.transactions.forEach((t) => {
        if (!t.bankCardId) {
          t.bankCardId = s.cards[0].id;
          t.bankCardName = s.cards[0].name + " · " + s.cards[0].tail;
        }
      });
      s.accountVersion = 2;
    }
    if(!s.ledgerVersion){s.transactions.forEach(t=>{if(!t.bankCardId){t.bankCardId=s.cards[0].id;t.bankCardName=s.cards[0].name+' · '+s.cards[0].tail;}});s.ledgerVersion=1;}
    s.cards.forEach((c) => {
      if (!Number.isSafeInteger(c.balanceCents))
        throw Error("银行卡余额异常，请检查备份");
    });
    s.addresses ??= {};
    s.security ??= {};
    s.netAsset = s.cards.reduce((n, c) => n + c.balanceCents, 0) / 100;
    return s;
  }
  function tx(
    s,
    { id, type, amount, category, bankCardId, orderId, note },
    now = Date.now(),
  ) {
    if (s.transactions.some((t) => t.id === id)) return;
    if (!["income", "expense"].includes(type)) throw Error("交易类型不正确");
    if (!Number.isSafeInteger(amount) || amount <= 0)
      throw Error("交易金额不正确");
    const c = s.cards.find((c) => c.id === bankCardId);
    if (!c) throw Error("付款卡不存在");
    if (type === "expense" && c.balanceCents < amount)
      throw Error("所选卡片余额不足");
    c.balanceCents += (type === "expense" ? -1 : 1) * amount;
    const d = new Date(now),
      pad = (n) => String(n).padStart(2, "0");
    s.transactions.unshift({
      id,
      type,
      amount: amount / 100,
      amountCents: amount,
      category,
      bankCardId,
      bankCardName: c.name + " · " + c.tail,
      orderId,
      note: note || "",
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      dayStr: [
        "星期日",
        "星期一",
        "星期二",
        "星期三",
        "星期四",
        "星期五",
        "星期六",
      ][d.getDay()],
      timestamp: now,
    });
    s.netAsset = s.cards.reduce((n, c) => n + c.balanceCents, 0) / 100;
  }
  function quote(kind, lines) {
    if (
      !["food", "shop"].includes(kind) ||
      !Array.isArray(lines) ||
      !lines.length
    )
      throw Error("请先选择商品");
    if (lines.length > 30) throw Error("商品数量过多");
    const items = lines.map((l) => {
      const p = catalog.find((p) => p.id === l.productId && p.kind === kind);
      const qty = Number(l.qty);
      if (!p || !Number.isInteger(qty) || qty < 1 || qty > 20)
        throw Error("商品或数量不正确");
      const option = p.options.includes(l.option) ? l.option : p.options[0];
      return { ...p, qty, option };
    });
    if (kind === "food" && new Set(items.map((i) => i.store)).size !== 1)
      throw Error("一笔外卖订单仅支持一家店铺");
    const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0),
      delivery =
        kind === "food" ? items[0].delivery : subtotal >= 9900 ? 0 : 800,
      service = kind === "food" ? items[0].service : 0;
    return {
      items,
      subtotal,
      delivery,
      service,
      total: subtotal + delivery + service,
    };
  }
  function timeline(o) {
    const minutes = Number(o.items?.[0]?.eta?.match(/(\d+)\s*分钟/)?.[1] || 30);
    return o.kind === "food"
      ? [0, 120000, Math.round(minutes * 0.55) * 60000, minutes * 60000]
      : [0, 600000, 43200000, 129600000];
  }
  function status(o, now = Date.now()) {
    if (o.cancelledAt) return { index: -1, label: "已取消 · 已原路退款" };
    if (o.deliveredAt)
      return { index: 3, label: o.kind === "food" ? "已送达" : "已签收" };
    const elapsed = Math.max(0, now - o.createdAt),
      times = timeline(o);
    let index = 0;
    times.forEach((t, i) => {
      if (elapsed >= t) index = i;
    });
    return {
      index,
      label: (o.kind === "food"
        ? ["商家已接单", "正在为你准备", "骑手配送中", "已送达"]
        : ["订单已确认", "仓库备货中", "包裹运输中", "已送达"])[index],
    };
  }
  function familyActivity(s, f, action, now = Date.now(), previousLimit = null) {
    const id = action === 'received' ? 'family-received-'+f.id : 'family-'+action+'-'+f.id+'-'+now+'-'+f.limitCents;
    if(s.transactions.some(t=>t.id===id))return;
    const labels={authorized:'赠送亲属卡',received:f.direction==='in'?'领取亲属卡':'对方领取亲属卡',limit:'调整亲属卡额度',revoked:'解除亲属卡',frozen:'冻结亲属卡',resumed:'恢复亲属卡'};
    const notes={authorized:'授权额度，消费时扣款',received:'可用于选卡付款，额度不计入现金余额',limit:'总额度由 '+money(previousLimit)+' 调整为 '+money(f.limitCents),revoked:'授权已解除，已付款订单和历史流水保留',frozen:'暂停使用，已付款订单不受影响',resumed:'已恢复使用'};
    s.transactions.unshift({id,type:'authorization',familyAction:action,amount:0,amountCents:0,quotaCents:f.limitCents,previousLimitCents:previousLimit,category:(labels[action]||'亲属卡变更')+' · '+f.name,relativeCardId:f.id,bankCardId:f.direction==='out'?f.bankCardId:'family:'+f.id,bankCardName:f.direction==='out'?(s.cards.find(c=>c.id===f.bankCardId)?.name||'原付款卡'):f.name+'的亲属卡',affectsBalance:false,note:notes[action]||'',date:new Date(now).toLocaleDateString('sv-SE'),time:new Date(now).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}),timestamp:now});
  }
  function familyUpdate(source, id, action, value, now = Date.now()) {
    const s=ensure(source),f=s.familyCards.find(f=>f.id===id);
    if(!f)throw Error('找不到这张亲属卡');
    if(f.status==='refunded') {if(action==='revoked')return {state:s,card:f,duplicate:true};throw Error('亲属卡已解除，无法继续修改');}
    if(action==='received') {
      if(f.status!=='pending')return {state:s,card:f,duplicate:true};
      f.status='received';familyActivity(s,f,'received',now);
    } else if(action==='limit') {
      if(f.direction!=='out')throw Error('只能修改自己赠送的亲属卡额度');
      if(!Number.isSafeInteger(value)||value<=0)throw Error('请输入正确额度');
      if(value<(f.spentCents||0))throw Error('总额度不能低于已使用金额 '+money(f.spentCents));
      if(value===f.limitCents)return {state:s,card:f,duplicate:true};
      const previous=f.limitCents;f.limitCents=value;familyActivity(s,f,'limit',now,previous);
    } else if(action==='revoked') {
      f.status='refunded';f.revokedAt=now;f.frozen=false;familyActivity(s,f,'revoked',now);
    } else if(action==='frozen'||action==='resumed') {
      if(f.direction!=='out')throw Error('只能冻结自己赠送的亲属卡');
      const frozen=action==='frozen';if(f.frozen===frozen)return {state:s,card:f,duplicate:true};
      f.frozen=frozen;familyActivity(s,f,action,now);
    } else throw Error('不支持的亲属卡操作');
    f.updatedAt=now;return {state:s,card:f};
  }
  function familyRemaining(f) { return Math.max(0, f.limitCents - (f.spentCents || 0)); }
  function familyCharge(s, id, amount, info, now = Date.now()) {
    const f = s.familyCards.find(f => f.id === id);
    if (s.transactions.some(t => t.id === info.id)) return;
    if (!f || f.frozen || f.status !== 'received') throw Error('亲属卡不可用');
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > familyRemaining(f)) throw Error('亲属卡剩余额度不足');
    if (f.direction === 'out' || f.legacyCash) {
      tx(s, {...info, type:'expense', amount, bankCardId:f.bankCardId}, now);
    } else {
      const date = new Date(now);
      s.transactions.unshift({...info, type:'expense', amount:amount/100, amountCents:amount, bankCardId:'family:'+f.id, bankCardName:f.name+'的亲属卡', affectsBalance:false, timestamp:now, date:date.toLocaleDateString('sv-SE'), time:date.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})});
    }
    const t = s.transactions.find(t=>t.id===info.id);
    t.relativeCardId = f.id;
    t.note = [info.note, f.direction === 'out' ? f.name+'使用我赠送的亲属卡' : '由'+f.name+'的亲属卡支付'].filter(Boolean).join(' · ');
    f.spentCents = (f.spentCents || 0) + amount;
  }
  function purchase(source, draft, cardId, now = Date.now()) {
    const s = ensure(source);
    if (!draft.id || !draft.chatId) throw Error("订单信息缺失");
    const existing = s.orders.find((o) => o.id === draft.id);
    if (existing) {
      if (
        existing.chatId !== String(draft.chatId) ||
        existing.kind !== draft.kind ||
        existing.sender !== draft.sender
      )
        throw Error("订单编号已被其他订单使用");
      return { state: s, order: existing, duplicate: true };
    }
    const q = quote(draft.kind, draft.lines);
    if (!draft.address?.name?.trim() || !draft.address?.line?.trim())
      throw Error("请填写收货人和收货地址");
    if (!["user", "ai"].includes(draft.sender)) throw Error("付款方不正确");
    const familyId = draft.familyCardId || (String(cardId).startsWith('family:') ? String(cardId).slice(7) : null);
    const f = familyId && s.familyCards.find(f=>f.id===familyId);
    if (familyId && (!f || f.chatId !== String(draft.chatId) || (draft.sender === 'ai' ? f.direction !== 'out' : f.direction !== 'in'))) throw Error('不能使用这张亲属卡');
    const c = s.cards.find((c) => c.id === cardId);
    if (!familyId && draft.sender === "user" && (!c || c.balanceCents < q.total))
      throw Error("这张卡的余额不足，请更换付款卡或调整虚拟余额");
    const order = {
      id: draft.id,
      chatId: String(draft.chatId),
      kind: draft.kind,
      sender: draft.sender,
      recipientName: String(draft.recipientName || draft.address.name).slice(
        0,
        60,
      ),
      address: {
        name: String(draft.address.name).slice(0, 60),
        line: String(draft.address.line).slice(0, 200),
      },
      note: String(draft.note || "").slice(0, 300),
      createdAt: now,
      ...q,
      familyCardId: familyId || null,
      paymentCardId: f ? f.bankCardId : draft.sender === "user" ? c.id : null,
      paymentCardName:
        f ? (f.direction === "out" ? "我赠送的亲属卡" : f.name+"的亲属卡") : draft.sender === "user" ? `${c.name} · ${c.tail}` : "对方已付款",
      tracking:
        "MIU" +
        String(now).slice(-9) +
        draft.id
          .replace(/[^a-z0-9]/gi, "")
          .slice(-4)
          .toUpperCase(),
      messageSynced: false,
    };
    if (f) familyCharge(s, f.id, q.total, {id:'pay-'+order.id, category:(draft.kind==='food'?'外卖':'购物')+' · '+q.items[0].store, orderId:order.id, note:order.note}, now);
    else if (draft.sender === "user")
      tx(
        s,
        {
          id: "pay-" + order.id,
          type: "expense",
          amount: q.total,
          category:
            (draft.kind === "food" ? "外卖" : "购物") +
            " · " +
            q.items[0].store,
          bankCardId: c.id,
          orderId: order.id,
          note: order.note,
        },
        now,
      );
    s.orders.unshift(order);
    return { state: s, order, duplicate: false };
  }
  function cancel(source, id, now = Date.now()) {
    const s = ensure(source),
      o = s.orders.find((o) => o.id === id);
    if (!o) throw Error("找不到订单");
    if (o.cancelledAt) return { state: s, order: o, duplicate: true };
    if (o.sender !== "user" && !o.familyCardId) throw Error("对方赠送的订单无法由你退款");
    if (status(o, now).index >= 2) throw Error("订单已发出，无法取消");
    const f = o.familyCardId && s.familyCards.find(f=>f.id===o.familyCardId);
    if (o.familyCardId && !f) throw Error('找不到原付款亲属卡');
    if (f && f.direction === 'in' && !f.legacyCash) {
      const paid = s.transactions.find(t=>t.id==='pay-'+o.id);
      s.transactions.unshift({...paid, id:'refund-'+o.id, type:'income', amount:o.total/100, amountCents:o.total, category:'订单退款 · '+o.items[0].store, timestamp:now, date:new Date(now).toLocaleDateString('sv-SE'), time:new Date(now).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}), note:'退回亲属卡额度'});
    } else {
    if (!s.cards.some((c) => c.id === o.paymentCardId))
      throw Error("原付款卡不存在，无法退款");
    tx(
      s,
      {
        id: "refund-" + o.id,
        type: "income",
        amount: o.total,
        category: "订单退款 · " + o.items[0].store,
        bankCardId: o.paymentCardId,
        orderId: o.id,
        note: "原路退回",
      },
      now,
    );
    }
    if (f) { f.spentCents = Math.max(0,(f.spentCents||0)-o.total); s.transactions.find(t=>t.id==='refund-'+o.id).relativeCardId=f.id; }
    o.cancelledAt = now;
    o.messageSynced = false;
    return { state: s, order: o };
  }
  function receive(source, id, now = Date.now()) {
    const s = ensure(source),
      o = s.orders.find((o) => o.id === id);
    if (!o || o.cancelledAt) throw Error("订单不可收货");
    if (status(o, now).index < 2) throw Error("订单还未发出");
    o.deliveredAt ??= now;
    o.messageSynced = false;
    return { state: s, order: o };
  }
  function adjust(source, cardId, value, now = Date.now()) {
    const s = ensure(source),
      c = s.cards.find((c) => c.id === cardId);
    if (!c) throw Error("找不到这张卡");
    const target = cents(value);
    if (target < 0) throw Error("余额不能为负数");
    const delta = target - c.balanceCents;
    if (delta)
      tx(
        s,
        {
          id: "adjust-" + now + "-" + Math.random().toString(36).slice(2),
          type: delta > 0 ? "income" : "expense",
          amount: Math.abs(delta),
          category: "虚拟余额调整",
          bankCardId: cardId,
        },
        now,
      );
    return s;
  }
  function removeCard(source, id, now = Date.now()) {
    const s = ensure(source), c = s.cards.find((c) => c.id === id);
    if(s.familyCards.some(f=>f.bankCardId===id&&f.direction==='out'&&f.status!=='refunded'))throw Error('这张付款卡关联了亲属卡，请先退还亲属卡');
    if (!c) throw Error("找不到这张卡");
    if (s.cards.length < 2) throw Error("钱包至少保留一张卡");
    if (c.balanceCents !== 0) throw Error("请先把这张卡的虚拟余额调整为 0");
    if (
      s.orders.some(
        (o) =>
          o.paymentCardId === id && !o.cancelledAt && status(o, now).index < 3,
      )
    )
      throw Error("这张卡仍有关联中的订单");
    s.cards = s.cards.filter((c) => c.id !== id);
    if (s.defaultCardId === id) s.defaultCardId = s.cards[0].id;
    return ensure(s);
  }
  function ordersFor(
    source,
    { kind, chatId, filter = "all" } = {},
    now = Date.now(),
  ) {
    return ensure(source).orders.filter((o) => {
      if (kind && o.kind !== kind) return false;
      if (chatId != null && o.chatId !== String(chatId)) return false;
      if (filter === "gifts") return o.sender === "ai";
      if (["food", "shop"].includes(filter)) return o.kind === filter;
      const stage = status(o, now).index;
      if (filter === "active") return stage >= 0 && stage < 3;
      if (filter === "complete") return stage === 3;
      if (filter === "cancelled") return stage === -1;
      return true;
    });
  }
  function pinAttempt(source, expectedHash, matches, now = Date.now()) {
    const s = ensure(source);
    if (s.security.hash !== expectedHash)
      throw Error("支付密码已更新，请重新验证");
    if ((s.security.lockedUntil || 0) > now)
      throw Error("尝试次数较多，请稍后再试");
    if (matches) {
      s.security.failures = 0;
      s.security.lockedUntil = 0;
    } else {
      s.security.failures = (s.security.failures || 0) + 1;
      if (s.security.failures >= 5) {
        s.security.failures = 0;
        s.security.lockedUntil = now + 30000;
      }
    }
    return { state: s, valid: !!matches };
  }
  return {
    familyActivity,
    familyUpdate,
    familyRemaining,
    familyCharge,
    catalog,
    ordersFor,
    pinAttempt,
    clone,
    cents,
    money,
    ensure,
    tx,
    quote,
    status,
    timeline,
    purchase,
    cancel,
    receive,
    adjust,
    removeCard,
  };
});
