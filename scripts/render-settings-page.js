// Dev tool: renders the settings page headlessly for one platform: node scripts/render-settings-page.js <emery|gabbro> <out.html>
var plat=process.argv[2]||'emery', out=process.argv[3]||'page.html';
var store={LAST_PLATFORM:plat};
global.localStorage={getItem:function(k){return store.hasOwnProperty(k)?store[k]:null},setItem:function(k,v){store[k]=String(v)},removeItem:function(k){delete store[k]}};
var handlers={};
global.Pebble={addEventListener:function(n,f){handlers[n]=f},getActiveWatchInfo:function(){return {platform:plat}},
 sendAppMessage:function(){},openURL:function(u){var h=decodeURIComponent(u.replace(/^data:text\/html;charset=utf-8,/,''));require('fs').writeFileSync(out,h);console.log('wrote',out,h.length)},
 getAccountToken:function(){return 'x'},getWatchToken:function(){return 'y'},sendMessage:function(){},on:function(){},
 getTimelineToken:function(){}};
global.XMLHttpRequest=function(){};
global.navigator={geolocation:{}};
require(require('path').join(__dirname, '..', 'src', 'pkjs', 'index.js'));
handlers.showConfiguration();
setTimeout(function(){process.exit(0)},1500);
