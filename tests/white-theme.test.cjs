const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const T=require('../white-theme.js');
test('neutral chrome removes pastel, dark rose and rgba pink values idempotently',()=>{
 for(const s of ['#fff2f4','#FDEFF2','#ff8e9e','#51404d','rgba(255, 182, 193, .3)','rgb(255 182 193 / 30%)','linear-gradient(120deg,#fff2f4,#f3e4e9)','hsl(350, 60%, 90%)','pink']){const n=T.neutralize(s);assert.notEqual(n,s);assert.equal(T.neutralize(n),n);}
 assert.equal(T.neutralize('#fff2f4'),'#ffffff');
});
test('semantic danger colors, neutral colors, photos and URL fragments retain their values',()=>{
 for(const s of ['#ff3b30','#007aff','#248b61','#ffffff','#222','rgba(0,0,0,.2)','url(https://example.com/pink/rose.jpg)','url("https://example.com/pink.png#face")','url(#paint)'])assert.equal(T.neutralize(s),s);
 assert.equal(T.neutralize('url(pink.jpg), linear-gradient(pink,#fff2f4)'),'url(pink.jpg), linear-gradient(#777777,#ffffff)');
});
test('desktop and dock have disjoint app entries and named launchers replace the placeholders',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');const page=html.slice(html.indexOf('id="miuPages"'),html.indexOf('<form id="miuEditor"'));
 const items=[...page.matchAll(/data-home-item="([^"]+)"/g)].map(x=>x[1]);assert.equal(items.filter(x=>x==='chat'||x==='couple').length,0);for(const k of ['dock-chat','dock-couple','dock-wallet','cloud','star'])assert.equal(items.filter(x=>x===k).length,1);
 assert(!page.includes('MiuDesktop.openElse()'));assert(!page.includes('MiuDesktop.openMusic()'));assert(page.includes('>Else</span>'));assert(page.includes('>Music</span>'));assert(page.includes('aria-label="Else 剧情模拟器"'));assert(page.includes('MiuElse.open()'));assert(page.includes('更换 Music 图标'));assert(!page.includes('(˶ᵔ ᵕ ᵔ˶)'));assert(!page.includes('(づ˘⌣˘)づ'));
});
