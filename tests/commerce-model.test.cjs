const { test } = require("node:test");
const assert = require("node:assert/strict");
const M = require("../commerce-model.js");
const now = 1700000000000;
const seed = () =>
  M.ensure({
    netAsset: 1000,
    cards: [
      { id: "a", name: "Daily", tail: "1001" },
      { id: "b", name: "Gift", tail: "1002" },
    ],
    transactions: [],
  });
const draft = (id = "one", sender = "user", kind = "food") => ({
  id,
  chatId: "char-1",
  kind,
  sender,
  lines: [{ productId: kind === "food" ? "coffee-oat" : "headphones", qty: 2 }],
  address: { name: "Alex", line: "Fictional address" },
  recipientName: "Alex",
  note: "Enjoy",
});
test("legacy funds migrate once and aggregate is preserved", () => {
  const s = seed();
  assert.equal(s.cards[0].balanceCents, 100000);
  assert.equal(s.cards[1].balanceCents, 0);
  s.cards[1].balanceCents = 123;
  assert.equal(M.ensure(s).netAsset, 1001.23);
  assert.equal(M.ensure(s).cards[1].balanceCents, 123);
});
test("decimal cents and invalid amounts", () => {
  assert.equal(M.cents("0.29"), 29);
  assert.equal(M.cents("899.99"), 89999);
  for (const v of ["1.001", "NaN", "Infinity", "1e3", "", null])
    assert.throws(() => M.cents(v));
});
test("quote calculates item, delivery and service costs once", () => {
  const q = M.quote("food", [
    { productId: "coffee-oat", qty: 2 },
    { productId: "coffee-croissant", qty: 1 },
  ]);
  assert.equal(q.total, 8200);
  assert.equal(q.delivery, 300);
  assert.equal(q.service, 100);
});
test("cross restaurant carts, invalid quantities and products rejected", () => {
  for (const lines of [
    [
      { productId: "coffee-oat", qty: 1 },
      { productId: "burger-classic", qty: 1 },
    ],
    [{ productId: "coffee-oat", qty: -1 }],
    [{ productId: "headphones", qty: 1 }],
    [{ productId: "coffee-oat", qty: 21 }],
    [{ productId: "coffee-oat", qty: 1.5 }],
  ])
    assert.throws(() => M.quote("food", lines));
});
test("price and options cannot be supplied by the checkout", () => {
  const q = M.quote("shop", [
    { productId: "headphones", qty: 1, price: 1, option: "unlisted" },
  ]);
  assert.equal(q.total, 89900);
  assert.equal(q.items[0].option, "石墨黑");
});
test("selected card is debited with one linked expense", () => {
  let s = M.adjust(seed(), "b", "200");
  const r = M.purchase(s, draft(), "b", now);
  assert.equal(r.state.cards[1].balanceCents, 14000);
  assert.equal(r.state.cards[0].balanceCents, 100000);
  assert.equal(r.state.transactions[0].amountCents, 6000);
  assert.equal(r.state.transactions[0].bankCardId, "b");
  assert.equal(r.state.transactions[0].orderId, "one");
  assert.equal(r.order.total, 6000);
});
test("insufficient balance is rejected without changing input state", () => {
  const s = seed(),
    copy = JSON.stringify(s);
  assert.throws(() => M.purchase(s, draft(), "b", now), /余额不足/);
  assert.equal(JSON.stringify(s), copy);
});
test("duplicate submit is idempotent", () => {
  const one = M.purchase(seed(), draft(), "a", now);
  const two = M.purchase(one.state, draft(), "a", now);
  assert.equal(two.state.orders.length, 1);
  assert.equal(two.state.transactions.length, 1);
  assert.equal(two.state.cards[0].balanceCents, 94000);
  assert.equal(two.duplicate, true);
});
test("AI gift creates no user expense or incoming cash", () => {
  const s = seed(),
    r = M.purchase(s, draft("gift", "ai", "shop"), null, now);
  assert.equal(r.state.netAsset, 1000);
  assert.equal(r.state.transactions.length, 0);
  assert.equal(r.order.paymentCardId, null);
  assert.equal(r.order.sender, "ai");
});
test("cancel refunds the same card exactly once", () => {
  let s = M.adjust(seed(), "b", "200");
  s = M.purchase(s, draft(), "b", now).state;
  const r = M.cancel(s, "one", now + 100);
  assert.equal(r.state.cards[1].balanceCents, 20000);
  assert.equal(r.state.cards[0].balanceCents, 100000);
  assert.equal(r.state.transactions[0].amountCents, 6000);
  const twice = M.cancel(r.state, "one", now + 200);
  assert.equal(twice.state.transactions.length, r.state.transactions.length);
  assert.equal(twice.duplicate, true);
});
test("cannot refund orders in delivery or AI funded orders", () => {
  const a = M.purchase(seed(), draft(), "a", now);
  assert.throws(() => M.cancel(a.state, "one", now + 900001), /已发出/);
  const b = M.purchase(seed(), draft("gift", "ai"), null, now);
  assert.throws(() => M.cancel(b.state, "gift", now + 1), /对方赠送/);
});
test("tracking and receipt survive reload using stored timestamps", () => {
  let r = M.purchase(seed(), draft(), "a", now);
  assert.equal(M.status(r.order, now + 120000).index, 1);
  assert.equal(M.status(r.order, now + 900000).index, 2);
  assert.equal(M.status(r.order, now + 1800000).index, 3);
  r = M.receive(r.state, "one", now + 900000);
  assert.equal(M.status(r.order, now + 1).index, 3);
  assert.equal(M.status(M.ensure(r.state).orders[0], now).index, 3);
});
test("cannot confirm before dispatch or after cancellation", () => {
  const r = M.purchase(seed(), draft(), "a", now);
  assert.throws(() => M.receive(r.state, "one", now), /未发出/);
  const c = M.cancel(r.state, "one", now + 100);
  assert.throws(() => M.receive(c.state, "one", now + 900000), /不可收货/);
});
test("balance adjustment is recorded and never silently resets cards", () => {
  const s = M.adjust(seed(), "b", "18.29", now);
  assert.equal(s.cards[1].balanceCents, 1829);
  assert.equal(s.cards[0].balanceCents, 100000);
  assert.equal(s.transactions[0].amount, 18.29);
  assert.equal(s.netAsset, 1018.29);
  assert.throws(() => M.adjust(s, "b", "-1"));
});
test("order input is immutable; canonical snapshot survives catalog price changes", () => {
  const d = draft(),
    original = JSON.stringify(d),
    s = seed();
  const r = M.purchase(s, d, "a", now);
  assert.equal(JSON.stringify(d), original);
  assert.equal(s.orders.length, 0);
  assert.equal(r.order.items[0].price, 2800);
  assert.equal(M.ensure(r.state).orders[0].total, 6000);
});
test("address and sender are required", () => {
  const d = draft();
  d.address.line = " ";
  assert.throws(() => M.purchase(seed(), d, "a", now));
  d.address.line = "test";
  d.sender = "unknown";
  assert.throws(() => M.purchase(seed(), d, "a", now));
});

test("removing a card cannot discard funds or the last remaining card", () => {
  assert.throws(() => M.removeCard(seed(), "a"), /余额/);
  const s = M.removeCard(seed(), "b");
  assert.equal(s.cards.length, 1);
  assert.throws(() => M.removeCard(s, "a"), /至少/);
});
test("receipts retain card identity even after card removal", () => {
  let s = M.adjust(seed(), "b", "60", now);
  s = M.purchase(s, draft(), "b", now).state;
  assert.equal(s.transactions[0].bankCardName, "Gift · 1002");
  assert.throws(() => M.removeCard(s, "b", now), /订单/);
  s.orders[0].deliveredAt = now + 1800000;
  s = M.removeCard(s, "b");
  assert.equal(s.transactions[0].bankCardName, "Gift · 1002");
});

test('ledger rejects invalid types and overdrafts without changing balances',()=>{const s=seed(),n=s.cards[0].balanceCents;assert.throws(()=>M.tx(s,{id:'bad',type:'invalid',amount:1,bankCardId:'a'}),/类型/);assert.throws(()=>M.tx(s,{id:'bad',type:'expense',amount:n+1,bankCardId:'a'}),/余额/);assert.equal(s.cards[0].balanceCents,n);assert.equal(s.transactions.length,0);});
test('food and shopping order lists stay scoped to the recipient',()=>{let s=seed();s=M.purchase(s,draft('a1','ai','food'),null,now).state;s=M.purchase(s,{...draft('b1','ai','food'),chatId:'char-2'},null,now).state;s=M.purchase(s,draft('s1','ai','shop'),null,now).state;assert.deepEqual(M.ordersFor(s,{kind:'food',chatId:'char-1'}).map(o=>o.id),['a1']);assert.equal(M.ordersFor(s).length,3);assert.equal(M.ordersFor(s,{filter:'shop'}).length,1);});
test('order state changes persist an outbox entry until chat sync succeeds',()=>{let s=M.purchase(seed(),draft(),'a',now).state;s.orders[0].messageSynced=true;const cancelled=M.cancel(s,'one',now+100);assert.equal(cancelled.order.messageSynced,false);s.orders[0].messageSynced=true;const received=M.receive(s,'one',now+900000);assert.equal(received.order.messageSynced,false);});
test('duplicate order ids cannot be reused across recipients or apps',()=>{const r=M.purchase(seed(),draft(),'a',now);assert.throws(()=>M.purchase(r.state,{...draft(),chatId:'char-2'},'a',now),/编号/);assert.throws(()=>M.purchase(r.state,draft('one','ai','shop'),null,now),/编号/);});
test('PIN attempts persist failures, lock at five failures and allow retry after timeout',()=>{let s=seed();s.security={hash:'original',salt:'salt'};for(let i=0;i<5;i++)s=M.pinAttempt(s,'original',false,now).state;assert.equal(s.security.lockedUntil,now+30000);assert.throws(()=>M.pinAttempt(s,'original',true,now+1),/稍后/);s=M.pinAttempt(s,'original',true,now+30001).state;assert.equal(s.security.failures,0);assert.equal(s.security.lockedUntil,0);});
test('a changed PIN invalidates a verification already in progress',()=>{const s=seed();s.security={hash:'new',salt:'salt',failures:3};assert.throws(()=>M.pinAttempt(s,'old',true,now),/已更新/);assert.equal(s.security.failures,3);assert.equal(s.security.hash,'new');});
test('legacy receipts without a bank id migrate onto the original funded card once',()=>{const s=M.ensure({netAsset:10,cards:[{id:'legacy',name:'Old card',tail:'1122'}],transactions:[{id:1,type:'income',amount:10}]});assert.equal(s.transactions[0].bankCardId,'legacy');assert.equal(s.transactions[0].bankCardName,'Old card · 1122');assert.equal(M.ensure(s).transactions.length,1);});
