/* Add a small Android clearance without replacing the browser's safe area. */
(function(root){'use strict';
const topOffset=agent=>/Android/i.test(String(agent))?12:0;
const api={topOffset};if(typeof module!=='undefined')module.exports=api;
if(!root.document)return;const px=topOffset(root.navigator?.userAgent),html=root.document.documentElement;html.style.setProperty('--android-top-offset',px+'px');html.dataset.platform=px?'android':'other';root.MiuPlatformLayout=api;
})(typeof window==='undefined'?globalThis:window);
