// Preview only: bar for jumping between the Petals designs. Remove this script tag from the design that launches.
{
const names=["Blush botanical", "After dark", "Big type", "Color blocks", "Magazine cover", "Split screen", "Shop and list", "Seed packets", "Scrapbook", "Flower quiz", "Quiet gallery", "Art deco", "The Petals Post", "Open window", "Volume up", "Till receipt", "Botanical plate", "Bauhaus", "Quiet stone", "Greenhouse", "Airmail", "Calendar", "Pick a color", "Chat", "Seventies", "Retro desktop", "Blueprint", "Stained glass", "The menu", "Fine stationery", "Subway map", "Comic book", "Stories", "Two-ink print", "Paper cutouts", "Blue tiles", "Word list", "Drag the color", "Bouquet builder", "Picnic cloth", "Now showing", "Wallpaper", "Soft and sweet", "Chalkboard", "Stacking cards"];
const n=+location.pathname.match(/petals(\d+)/)[1], url=i=>`../petals${(i+names.length-1)%names.length+1}/`;
const host=document.createElement('div'), root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
nav{position:fixed;z-index:999;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;background:#111;color:#fff;border:1px solid #ffffff59;border-radius:99px;padding:3px;box-shadow:0 4px 18px #0006;font:600 16px/1 system-ui,sans-serif}
a{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#fff;text-decoration:none;font-size:20px}
select{width:196px;height:46px;border:0;border-radius:23px;background:#111;color:#fff;font:inherit;text-align:center;text-align-last:center;cursor:pointer}
a:hover,select:hover{background:#333}:focus-visible{outline:3px solid #fff;outline-offset:-4px}
@media print{nav{display:none}}</style>
<nav aria-label="Design options"><a href="${url(n-1)}" aria-label="Previous design">&larr;</a><select aria-label="Choose a design">${names.map((t,i)=>`<option value="${i+1}"${i+1===n?' selected':''}>${i+1}. ${t}</option>`).join('')}<option value="all">See all ${names.length}</option></select><a href="${url(n+1)}" aria-label="Next design">&rarr;</a></nav>`;
const s=root.querySelector('select');
s.onchange=()=>location.href=s.value==='all'?'../petals/':url(+s.value);
addEventListener('pageshow',()=>s.value=n);
document.body.append(host);
// Leave room at the end of the page so the bar never covers content.
if(n===11){const c=document.createElement('style');c.textContent='@media(max-width:760px){.nx{bottom:80px!important}.h>section{padding-bottom:150px!important}}';document.head.append(c)}
else{const e=document.querySelector('body>footer')||document.querySelector('main');e.style.paddingBottom=parseFloat(getComputedStyle(e).paddingBottom)+64+'px'}
}
