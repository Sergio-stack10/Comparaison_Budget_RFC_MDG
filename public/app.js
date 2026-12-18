const $=i=>document.getElementById(i);
const M={ca:['💶','CA total','€'],h:['⏱️','Heures travaillées','h'],fte:['👥','FTE',''],cah:['⚡','CA par heure','€/h']};
const G={I:'Effectif',K:'Heures du mois',AB:'Taux',AE:'Volumes du mois',AK:'Prix et revenus'};
const PCT=['AB','AC','AD','AH','AI'],AVG=[...PCT,'AK','AL'];
const FIL={m:['Tous les mois','m'],site:['Tous les sites','site'],c:['Tous les clients','c'],p:['Tous les projets','p'],ra:['Tous les RA / chefs','ra']};
let D=[],C=[],met='ca',open=null;
const f=(v,d=0)=>v.toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
const s=(v,d=0)=>(v>0?'+':'')+f(v,d),dec=m=>m=='fte'||m=='cah'?2:0;
const val=(o,m)=>m=='cah'?(o.h?o.ca/o.h:0):o[m];
const tot=(L,k)=>L.reduce((a,x)=>{for(const i of['ca','h','fte'])a[i]+=x[k][i];return a},{ca:0,h:0,fte:0});
/* mise en forme conditionnelle : hausse, stable (< 1 %), baisse */
function badge(b,r){if(!b)return'<span class="tag">n.d.</span>';const p=(r/b-1)*100,c=p>=1?'up':p<=-1?'down':'flat';return`<span class="tag ${c}">${{up:'▲',down:'▼',flat:'●'}[c]} ${s(p,1)} %</span>`}
function cols(L){return`<table><tr><th>Colonne</th><th>Budget</th><th>RFC</th><th>Écart</th></tr>${C.map(([c,n],i)=>{
const g=k=>{const v=L.map(x=>x[k].all[i]).filter(v=>v!=null);if(!v.length)return null;const t=v.reduce((a,b)=>a+b,0);return AVG.includes(c)?t/v.length*(PCT.includes(c)?100:1):t};
const b=g('b'),r=g('r'),u=PCT.includes(c)?' %':'',d=AVG.includes(c)||c=='J'?2:0,sh=v=>v==null?'–':f(v,d)+u;
const e=(b==null&&r==null)||!D.some(x=>x.b.all[i]!=null)||(AVG.includes(c)&&(b==null||r==null))?null:(r||0)-(b||0);
return(G[c]?`<tr class="g2"><td colspan="4">${G[c]}</td></tr>`:'')+`<tr><td>${n}</td><td>${sh(b)}</td><td>${sh(r)}</td><td class="${e<0?'neg':e>0?'pos':''}">${e==null?'–':s(e,d)+(u?' pt':'')}</td></tr>`}).join('')}</table>`}
function draw(){
const S=D.filter(x=>Object.entries(FIL).every(([id,[,k]])=>!$(id).value||x[k]==$(id).value));
const B=tot(S,'b'),R=tot(S,'r'),e0=R.ca-B.ca,d=dec(met),so=$('so').value;
$('t').textContent=`RFC ${e0<0?'sous le':'au-dessus du'} Budget de ${f(Math.abs(e0))} €`;
$('kp').innerHTML=Object.entries(M).map(([k,[ic,n,u]])=>{const b=val(B,k),r=val(R,k),q=dec(k),mx=Math.max(b,r)||1;
return`<div><span class="ic">${ic}</span>${n}<b data-v="${r}" data-d="${q}" data-u="${u}">${f(r,q)} ${u}</b>${badge(b,r)} <span class="${r<b?'neg':'pos'}">${s(r-b,q)}</span><p>Budget : ${f(b,q)}</p><i style="width:${b/mx*100}%"></i><i class="r" style="width:${r/mx*100}%"></i></div>`}).join('');
const L=S.map(x=>({x,b:val(x.b,met),r:val(x.r,met)})).map(o=>(o.e=o.r-o.b,o));
L.sort((a,b)=>so=='az'?a.x.p.localeCompare(b.x.p):so=='up'?a.e-b.e:so=='down'?b.e-a.e:Math.abs(b.e)-Math.abs(a.e));
const mx=Math.max(...L.map(o=>Math.abs(o.e)),1e-9);
$('tb').innerHTML=L.map(({x,b,r,e},n)=>{const i=D.indexOf(x),w=Math.abs(e)/mx*50;
return`<tr class="row" tabindex="0" data-i="${i}" aria-expanded="${open===i}" style="animation-delay:${n*20}ms"><td>${open===i?'▾':'▸'} ${x.p}${x.note?' 💬':''}</td><td>${x.ra}</td><td>${f(b,d)}</td><td>${f(r,d)}</td><td class="${e<0?'neg':e>0?'pos':''}">${s(e,d)}</td><td>${badge(b,r)}</td><td><div class="g"><i class="${e<0?'d':''}" style="width:${w}%;left:${e<0?50-w:50}%"></i></div></td></tr>`+(open===i?`<tr class="det"><td colspan="7"><p class="det-n"><b>💬 Commentaire RFC</b><br>${x.note||'Aucun commentaire saisi.'}</p>${cols([x])}</td></tr>`:'')}).join('')||'<tr><td colspan="7">Aucun projet pour ces filtres. Cliquez sur Réinitialiser.</td></tr>';
const b=val(B,met),r=val(R,met);
$('tf').innerHTML=`<tr><td>Total (${S.length} projets)</td><td></td><td>${f(b,d)}</td><td>${f(r,d)}</td><td>${s(r-b,d)}</td><td>${badge(b,r)}</td><td></td></tr>`;
$('all').innerHTML=cols(S);
$('com').innerHTML=L.map(({x,e})=>`<h3>${x.p} <span class="${e<0?'neg':'pos'}">${s(e,d)}</span></h3><p>${x.note||'Aucun commentaire saisi.'}</p>`).join('');
$('met').innerHTML=Object.entries(M).map(([k,[ic,n]])=>`<button data-m="${k}" aria-pressed="${k==met}">${ic} ${n}</button>`).join('')}
function show(data){D=data.D;C=data.C;open=null;
for(const[id,[all,k]]of Object.entries(FIL))$(id).innerHTML=`<option value="">${all}</option>`+[...new Set(D.map(x=>x[k]).filter(Boolean))].sort().map(v=>`<option>${v}</option>`).join('');
$('app').hidden=false;$('sub').textContent=`${data.name}, chargé le ${data.at}`;$('msg').textContent='';draw()}
function parse(buf){
const wb=XLSX.read(buf,{type:'array'});
if(!wb.Sheets.Budget||!wb.Sheets.RFC)throw Error('Les feuilles « Budget » et « RFC » sont introuvables.');
const F={fte:'J',h:'N',ca:'AV'},ids=[];for(let i=8;i<48;i++)ids.push(XLSX.utils.encode_col(i));
const val=(w,a)=>w[a]?.v,clean=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').trim();
const cols=ids.map(c=>[c,clean(val(wb.Sheets.RFC,c+4)).replace(/\s+/g,' ')]);
const read=n=>{const w=wb.Sheets[n],o=new Map(),last=XLSX.utils.decode_range(w['!ref']).e.r+1;
for(let r=5;r<=last;r++){const t=a=>clean(val(w,a+r));if(!t('E'))continue;
const d={all:ids.map(c=>typeof val(w,c+r)=='number'?val(w,c+r):null)};for(const k in F)d[k]=+val(w,F[k]+r)||0;
o.set([t('C'),t('E'),t('H')].join('|'),{d,site:t('A'),c:t('B'),p:t('E'),ra:t('G'),m:t('H'),note:n=='RFC'?t('AZ'):''})}return o};
const b=read('Budget'),r=read('RFC'),none={all:ids.map(()=>null),fte:0,h:0,ca:0};
const list=[...new Set([...r.keys(),...b.keys()])].map(k=>{const x=r.get(k)||b.get(k);return{...x,b:b.get(k)?.d||none,r:r.get(k)?.d||none}});
if(!list.length)throw Error('Aucun projet trouvé à partir de la ligne 5.');return{D:list,C:cols}}
async function load(file){try{$('msg').textContent='⏳ Lecture de '+file.name+'…';
const data={...parse(await file.arrayBuffer()),name:file.name.replace(/</g,'&lt;'),at:new Date().toLocaleString('fr-FR')};
show(data);$('msg').textContent='⏳ Publication…';
const res=await api('PUT',JSON.stringify(data));
$('del').hidden=!res.ok;$('msg').textContent=res.ok?'✅ Données publiées. Les autres les verront en ouvrant ou actualisant la page.':'⚠️ Affichées chez vous seulement : publication refusée ('+res.status+').'
}catch(e){$('msg').textContent='⚠️ Impossible de lire ce fichier. '+e.message}}
$('bf').onclick=()=>$('file').click();
$('file').onchange=e=>{if(e.target.files[0])load(e.target.files[0]);e.target.value=''};
$('bd').onclick=async()=>{try{let best=null;for await(const h of(await showDirectoryPicker()).values()){if(h.kind!='file'||!/budget.*rfc.*\.xls[xm]$/i.test(h.name)||h.name.startsWith('~$'))continue;const x=await h.getFile();if(!best||x.lastModified>best.lastModified)best=x}
best?load(best):$('msg').textContent='Aucun classeur « Budget RFC » dans ce dossier.'}catch(e){if(e.name!='AbortError')$('msg').textContent='Dossier inaccessible. '+e.message}};
$('del').onclick=async()=>{if($('del').dataset.sure!='1'){$('del').dataset.sure='1';$('del').textContent='Confirmer l’effacement ?';return}
if((await api('DELETE')).ok)location.reload();else $('msg').textContent='⚠️ Effacement refusé.'};
for(const id of[...Object.keys(FIL),'so'])$(id).onchange=()=>{open=null;draw()};
$('reset').onclick=()=>{for(const id of Object.keys(FIL))$(id).value='';open=null;draw()};
$('met').onclick=e=>{const m=e.target.dataset.m;if(m){met=m;draw()}};
const tog=e=>{const t=e.target.closest('tr.row');if(t){open=open===+t.dataset.i?null:+t.dataset.i;draw()}};
$('tb').onclick=tog;$('tb').onkeydown=e=>{if(e.key=='Enter')tog(e)};
/* connexion : Utilisateur en un clic, Admin avec le code */
let code='',role='';try{role=sessionStorage.getItem('role')||'';code=sessionStorage.getItem('code')||''}catch{}
const api=(method,body)=>fetch('/api/data',{method,body,headers:{'x-code':encodeURIComponent(code)}});
const pick=r=>{role=r;document.querySelectorAll('.role').forEach(x=>x.setAttribute('aria-pressed',x.dataset.r==r));
$('code').hidden=r!='admin';$('code').placeholder='Code administrateur';$('lmsg').textContent='';if(r=='admin')$('code').focus()};
document.querySelectorAll('.role').forEach(b=>b.onclick=()=>pick(b.dataset.r));
async function connect(){$('lmsg').textContent='⏳ Connexion…';
try{const res=await api('GET'),j=await res.json();
if(res.status==401&&role=='user'){$('code').hidden=false;$('code').placeholder='Code d’accès';throw Error(code?'Code incorrect.':'Un code d’accès est demandé.')}
if(!res.ok)throw Error(j.error||'Connexion impossible.');
if(role=='admin'&&!j.admin)throw Error('Code administrateur incorrect.');
try{sessionStorage.setItem('role',role);sessionStorage.setItem('code',code)}catch{}
$('login').hidden=true;$('out').hidden=false;$('bf').hidden=!j.admin;$('bd').hidden=!j.admin||!window.showDirectoryPicker;
$('msg').textContent='';if(j.data){show(j.data);$('del').hidden=!j.admin}else $('msg').textContent=j.admin?'Choisissez le classeur Budget RFC à publier.':'Aucune donnée publiée pour le moment.'}
catch(e){$('login').hidden=false;$('lmsg').textContent='⚠️ '+e.message}}
$('go').onclick=()=>{if(!role)role='user';code=$('code').hidden?'':$('code').value;connect()};
$('code').onkeydown=e=>{if(e.key=='Enter')$('go').click()};
$('out').onclick=()=>{try{sessionStorage.clear()}catch{}location.reload()};
if(role)connect();else{$('login').hidden=false;pick('user')}
