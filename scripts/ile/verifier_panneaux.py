"""Ouvre toutes les énigmes et toutes les questions de l'île (10 niveaux, plusieurs tirages, plusieurs tailles de fenêtre)
et vérifie que rien ne dépasse et que tout se clique à la souris. À lancer après un changement dans enigmes*.js, calculs.js ou ile.css.
Usage : python3 -m http.server 8765 &   puis   python3 scripts/ile/verifier_panneaux.py [1280x720 …]   (demande playwright et chromium; environ 2 minutes)"""
import sys
from playwright.sync_api import sync_playwright
TAILLES=[(1280,720),(1979,1233),(960,620),(1366,768),(1920,1080)] if len(sys.argv)<2 else [tuple(map(int,a.split('x'))) for a in sys.argv[1:]]
p=sync_playwright().start(); nav=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']); page=nav.new_page(viewport={'width':1280,'height':720},device_scale_factor=.4); J=page.evaluate; t=page.wait_for_timeout
page.goto('http://localhost:8765/combat-3d/index.html'); page.wait_for_function('window.__jeu',timeout=90000); page.click('#jouer'); t(1200); page.fill('#nomProfil','Test'); page.keyboard.press('Enter'); t(1500)
J("async()=>{ const I=await __jeu.chargerIle(), C=I.col(); C.histoire=true; C.dompteur='dompteuse'; for(const id of ['flaminou','tortulagon','givrou']) I.P.rejoindre(C,id,10); C.equipe=['flaminou','tortulagon','givrou']; }"); page.click('#ongletIle'); page.wait_for_function('__jeu.ile.equipe3d.length===3',timeout=90000); J("()=>{const C=__jeu.ile.col(); C.sentier.feu=3; __jeu.ile.partir('feu',3); C.expedition.etape=2; __jeu.ile.reprendre()}"); page.wait_for_function("document.querySelector('#dansIle .enigme.visible')",timeout=60000); t(1200)
J("""async()=>{ const [V,E,Q]=await Promise.all([import('./ile/enigmes-vue.js'),import('./ile/enigmes.js'),import('./ile/calculs.js')]); window.__m={V,E,Q};
 const st=document.createElement('style'); st.textContent='*{transition:none!important;animation:none!important}'; document.head.append(st);
 window.__voir=(z)=>{ const s=document.querySelector('#uiIle').getBoundingClientRect(), r=z.getBoundingClientRect(), p=[], T=document.querySelector('.sentier-x'), t=T?T.getBoundingClientRect():null;
  if(z.scrollHeight>z.clientHeight+1) p.push('contenu trop haut de '+(z.scrollHeight-z.clientHeight)+' px'); if(z.scrollWidth>z.clientWidth+2) p.push('contenu trop large de '+(z.scrollWidth-z.clientWidth)+' px');
  if(r.top<s.top-1||r.bottom>s.bottom+1||r.left<s.left-1||r.right>s.right+1) p.push('panneau hors de la scène'); if(t&&r.top<t.bottom-1) p.push('panneau par-dessus le sentier');
  for(const e of z.querySelectorAll('*')){ if(e.closest('svg')&&e.tagName!=='svg') continue; const R=e.getBoundingClientRect(); if(!R.width||!R.height) continue; if(R.bottom>r.bottom+2||R.top<r.top-2||R.right>r.right+2||R.left<r.left-2){ p.push('sort du panneau : '+e.tagName.toLowerCase()+'.'+(e.className.baseVal??e.className)); break; } }
  for(const e of z.querySelectorAll('button:not(:disabled),.ciel i,svg.mer,.champ')){ const R=e.getBoundingClientRect(), h=document.elementFromPoint(R.x+R.width/2,R.y+R.height/2); if(!(h&&(h===e||e.contains(h)))){ p.push('pas cliquable : '+e.tagName.toLowerCase()+'.'+(e.className.baseVal??e.className).split(' ')[0]); break; } }
  return p; };
 const el=(t,c,h)=>{const x=document.createElement(t); if(c)x.className=c; if(h!==undefined)x.innerHTML=h; return x}, bt=(h,c,f)=>{const b=el('button',c,h); b.type='button'; b.onclick=f; return b}, att=()=>new Promise(r=>setTimeout(r));
 window.__enigmes=async(f,n,N)=>{ {const x=document.querySelector('#dansIle .question-ile'); x&&x.classList.remove('visible');} const z=document.querySelector('#dansIle .enigme'), out={}; let k=0, reduit=0; const note=(w,q)=>{ for(const p of __voir(z)){ const c=f+' niv. '+n+' ('+w+') : '+p; out[c]=out[c]||[0,q]; out[c][0]++; } k++; if(z.style.fontSize) reduit=Math.min(reduit||9,parseFloat(z.style.fontSize)); };
  for(let i=0;i<N;i++){ const e=E.enigme(f,n); V.jouerEnigme({el,bt,son(){},boite:z,F:{couleur:'#c79cff',icone:'⭐'},tween:async()=>{},clavier(){}},e,i%3,[true,false]); await att(); await att(); note('question',e.texte+' '+(e.total||'')); 
   if(f==='plante') [...z.querySelectorAll('button')].find(b=>/Montre/.test(b.innerText)).click(); else for(let t=0;t<2;t++){ if(t===0&&(f==='feu'||f==='glace')) z.querySelector('.braise,.poussee-c').click(); if(z.querySelector('.bravo-t')) break; z.querySelector('.e-ok').click(); await att(); await att(); if(t===0&&!z.querySelector('.bravo-t')) note('indice',e.texte); }
   await att(); if(!z.querySelector('.bravo-t')) note('solution',e.texte); } return [k,out,reduit]; };
 window.__questions=async(f,n,N)=>{ document.querySelector('#dansIle .enigme').classList.remove('visible'); const out={}; let k=0; const z=()=>document.querySelector('#dansIle .question-ile'); const note=(w,q)=>{ if(f==='camp') z().classList.add('probleme'); for(const p of __voir(z())){ const c=f+' niv. '+n+' ('+w+') : '+p; out[c]=out[c]||[0,q.texte]; out[c][0]++; } k++; };
  for(let i=0;i<N;i++){ const q=f==='camp'?E.probleme(n):Q.question(f,n); __jeu.ile.poser(q,{titre:'Chandelou · Une question assez longue',annulable:true}); note('question',q); const v=q.rep.type==='choix'?[(q.rep.bonne+1)%q.rep.options.length]:q.rep.type==='fraction'?[97,98]:[98765]; __jeu.ile.Q.fin(q.rep.type==='choix'?v[0]:v); await att(); if(z().classList.contains('corr')) note('correction',q); } return [k,out]; }; }""")
J('()=>{window.requestAnimationFrame=()=>0}'); t(800)
tot=0; pb={}
for w,h in TAILLES:
    page.set_viewport_size({'width':w,'height':h}); t(1500); n0=tot; red={}
    for f in ('feu','eau','plante','glace','etoile'):
        for n in range(1,11):
            k,o,r=J("([f,n,N])=>__enigmes(f,n,N)",[f,n,10]); tot+=k
            if r: red[f+str(n)]=r
            for c,(x,ex) in o.items(): pb.setdefault(c,[]).append((w,h,x,ex))
    for f in ('feu','eau','plante','glace','etoile','vapeur','maree','comete','perceneige','camp'):
        for n in range(1,11):
            k,o=J("([f,n,N])=>__questions(f,n,N)",[f,n,8]); tot+=k
            for c,(x,ex) in o.items(): pb.setdefault(c,[]).append((w,h,x,ex))
print('TOTAL',tot,'écrans ·',len(pb),'sortes de problèmes')
for c,l in list(pb.items())[:60]: print(' ',c,'·',', '.join('%dx%d ×%d'%(a,b,x) for a,b,x,_ in l),'· ex. :',l[0][3][:110])
nav.close(); p.stop(); sys.exit(bool(pb))
