// Shared by all Petals designs: turns a form[data-req] into a ready-to-send email.
{
const EMAIL='info@petalsfloraldesigns.com', d=new Date();
const today=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
document.querySelectorAll('input[type=date]').forEach(i=>i.min=today);
document.querySelectorAll('[data-o]').forEach(a=>a.addEventListener('click',()=>{const s=document.querySelector('[name=Occasion]');if(s)s.value=a.dataset.o}));
document.querySelectorAll('form[data-req]').forEach(f=>f.addEventListener('submit',e=>{
  e.preventDefault();
  const v=Object.fromEntries(new FormData(f)), k='Date needed';
  if(v[k]){const[y,m,n]=v[k].split('-');v[k]=new Date(y,m-1,n).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})}
  const body=Object.entries(v).filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join('\n');
  location.href=`mailto:${EMAIL}?subject=${encodeURIComponent('Flower request'+(v.Occasion?': '+v.Occasion:''))}&body=${encodeURIComponent(body)}`;
  f.querySelector('[role=status]').textContent=`Your email should now be open. Press send there to reach us. If nothing opened, write to ${EMAIL}.`;
}));
}
