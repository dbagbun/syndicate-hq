// ═══════════════════════════════════════════════
// PHONE APP — on the website the game can be added to a home screen and played
// offline (manifest.webmanifest and sw.js sit beside it). A copy opened as a
// file on a computer does none of this.
// ═══════════════════════════════════════════════
const appOnWeb=()=>/^https?:$/.test(location.protocol);
const appInstalled=()=>!!((window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone);
const appIsIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
let appPrompt=null;   // Android and desktop Chrome hand us the install button
function appHeadTags(){
  if(!appOnWeb())return;
  const add=(tag,attrs)=>{const el=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));document.head.appendChild(el);};
  add('link',{rel:'manifest',href:'manifest.webmanifest'});
  add('link',{rel:'apple-touch-icon',href:'icons/apple-touch-icon.png'});
  add('link',{rel:'icon',href:'icons/icon-192.png'});
  add('meta',{name:'theme-color',content:'#12100e'});
  add('meta',{name:'mobile-web-app-capable',content:'yes'});
  add('meta',{name:'apple-mobile-web-app-capable',content:'yes'});
  add('meta',{name:'apple-mobile-web-app-title',content:'Syndicate HQ'});
}
// the Settings entry: how to install, or that you already have
function appSettingsHTML(){
  if(!appOnWeb())return '';
  const note=t=>`<div style="font-size:calc(13px * var(--fs,1));color:var(--dim2);line-height:1.5">${t}</div>`;
  if(appInstalled())return note('✓ Running as an app. It works with no connection.');
  const how=appPrompt?'<button class="btn g" id="st-install" style="min-width:160px;margin-bottom:6px">📲 Install app</button>'
    :appIsIOS()?note('In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.')
    :note('In your browser\'s menu, choose <b>Install app</b> or <b>Add to Home screen</b>.');
  return how+note('It opens full screen and works with no connection.'+(appIsIOS()
    ?' <b>The iPhone app keeps its own saves:</b> to bring this career, first copy its save code in Backup &amp; transfer, then paste it when the app opens.':''));
}
function appSettingsWire(body){
  const b=body.querySelector('#st-install');if(!b)return;
  b.onclick=()=>{const p=appPrompt;if(!p)return;appPrompt=null;p.prompt();if(p.userChoice)p.userChoice.then(()=>openSettings());};
}
appHeadTags();
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();appPrompt=e;});
if(appOnWeb()&&navigator.serviceWorker)window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});});
