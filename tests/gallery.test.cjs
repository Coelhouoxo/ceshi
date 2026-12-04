const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
function setup() {
  const ctx = vm.createContext({
    console,
    window: {},
    document: { getElementById: () => null },
    saveData: () => {},
    chatList: [
      {
        id: 1,
        name: "林予",
        gallery: [
          {
            id: 1700000000000,
            url: "https://example.com/a.jpg",
            description: "湖边",
            favorite: true,
          },
          {
            id: 1700000000001,
            url: "https://example.com/b.jpg",
            description: "咖啡",
          },
        ],
        messages: [],
      },
      {
        id: 2,
        name: "夏宁",
        gallery: [
          {
            id: 1700000000000,
            url: "https://example.com/c.jpg",
            description: "海边",
          },
        ],
        messages: [],
      },
    ],
  });
  vm.runInContext(
    fs.readFileSync(require.resolve("../gallery_app.js"), "utf8"),
    ctx,
  );
  return { ctx, run: (code) => vm.runInContext(code, ctx) };
}
test("library filters search descriptions across roles and retain ownership with duplicate legacy IDs", () => {
  const { run } = setup();
  assert.equal(run("galVisible().length"), 3);
  assert.equal(run("galState.query='海边';galVisible()[0].chat.id"), 2);
  assert.equal(
    run("galState.query='';currentGalleryCharId=1;galVisible().length"),
    2,
  );
  assert.equal(
    run(
      "currentGalleryCharId=null;galState.filter='favorites';galVisible().length",
    ),
    1,
  );
  assert.equal(
    run(
      "galKey(galChats()[0],galChats()[0].gallery[0])===galKey(galChats()[1],galChats()[1].gallery[0])",
    ),
    false,
  );
});
test("delete and restore move the selected role photo without removing another role photo", () => {
  const { run } = setup();
  run(
    "renderGalInterface=()=>{};galMove([galKey(galChats()[0],galChats()[0].gallery[0])])",
  );
  assert.equal(run("galChats()[0].gallery.length"), 1);
  assert.equal(run("galChats()[1].gallery.length"), 1);
  assert.equal(run("galChats()[0].galleryDeleted[0].description"), "湖边");
  run("galMove([galKey(galChats()[0],galChats()[0].galleryDeleted[0])],true)");
  assert.equal(run("galChats()[0].gallery.length"), 2);
  assert.equal(run("galChats()[0].galleryDeleted.length"), 0);
});
test("upload permits empty descriptions and creates unique numeric IDs for existing AI parser", () => {
  const { run } = setup();
  assert.equal(
    run(
      "processGalSave('https://example.com/new.jpg','',galChats()[1],'new.jpg')",
    ),
    true,
  );
  run("processGalSave('https://example.com/next.jpg','新照片',galChats()[1])");
  assert.equal(run("galChats()[1].gallery.length"), 3);
  assert.equal(run("typeof galChats()[1].gallery[1].id"), "number");
  assert.equal(run("new Set(galChats()[1].gallery.map(p=>p.id)).size"), 3);
  assert.equal(
    run(
      "/\u005b\\s*(?:SEND_IMAGE|发图)\\s*[:：]\\s*(\\d+)\\s*\u005d/i.test('[SEND_IMAGE:'+galChats()[1].gallery[1].id+']')",
    ),
    true,
  );
});
test("AI photo messages use existing role gallery and escape descriptive markup", () => {
  const { ctx, run } = setup();
  run(
    `galChats()[0].gallery[0].description='" onclick="bad <b>';window.handleGalleryCommand(galChats()[0],{action:'SEND_GALLERY_IMG',photoId:1700000000000})`,
  );
  const html = ctx.chatList[0].messages[0].text;
  assert(html.includes("&quot;"));
  assert(!html.includes("<b>"));
  assert.equal(
    run(
      "window.handleGalleryCommand(galChats()[1],{action:'SEND_GALLERY_IMG',photoId:1700000000001})",
    ),
    false,
  );
});
test("sort and viewed collections use actual photo metadata", () => {
  const { run } = setup();
  assert.equal(run("galVisible()[0].photo.id"), 1700000000001);
  assert.equal(
    run("galState.sort='old';galVisible()[0].photo.id"),
    1700000000000,
  );
  assert.equal(run("galState.filter='viewed';galVisible().length"), 0);
  assert.equal(
    run(
      "galChats()[1].gallery[0].lastViewedAt=Date.now();galVisible()[0].chat.id",
    ),
    2,
  );
});
test("unsafe image URLs are rejected and text is escaped", () => {
  const { run } = setup();
  assert.equal(run("galUrl('javascript:alert(1)')"), "");
  assert.equal(run("galUrl('data:text/html,<script>')"), "");
  assert.equal(
    run("processGalSave('javascript:alert(1)','test',galChats()[0])"),
    false,
  );
  assert.equal(run("galEsc('<img onerror=bad>')"), "&lt;img onerror=bad&gt;");
});
