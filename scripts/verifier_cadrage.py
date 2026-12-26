# Vérifie que chaque monstre est visible : part cachée par son panneau de vie ou hors de l'écran, seul, en groupe et en boss, à plusieurs niveaux.
#   python3 -m http.server 8765        (à la racine du dépôt, dans une autre fenêtre)
#   python3 scripts/verifier_cadrage.py 1920 1080
import sys, os
from playwright.sync_api import sync_playwright
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def ouvrir(p, larg=1280, haut=780, sauvegarde=None):
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_page(viewport={'width': larg, 'height': haut}); g.erreurs = []
    g.on('pageerror', lambda e: (g.erreurs.append(str(e)), print('ERREUR', e))); g.set_default_timeout(150000)
    g.route('**/combat-3d/index.html', lambda r: r.fulfill(content_type='text/html; charset=utf-8', body=open(RACINE + '/combat-3d/index.html', encoding='utf-8').read().replace('window.__jeu =', 'window.__ev = s => eval(s); window.__jeu =', 1)))
    g.goto('http://localhost:8765/combat-3d/index.html'); g.wait_for_function('window.__jeu'); g.keyboard.press('Enter'); g.wait_for_timeout(1200); g.fill('#nomProfil', 'Test'); g.keyboard.press('Enter'); g.wait_for_timeout(2500); return b, g
W,H=int(sys.argv[1]),int(sys.argv[2])
with sync_playwright() as p:
    b,g=ouvrir(p,W,H)
    g.evaluate("()=>{ __ev('compo').render=()=>{}; const e=__ev('etat'); e.niveauDebloque=11; __ev('afficherVue')('aventure');}"); g.wait_for_timeout(3000)
    R=g.evaluate("""async()=>{ const ev=__ev,T=__jeu.THREE,res=[],REG=ev('REGIONS'),cam=__jeu.camera; ev('enCours=false; fini=true; phase="pause"'); ev('cacherMessage')();
      const zone=document.getElementById('scene'), bloc=document.querySelector('.bloc.d'); window.__stop=1;
      const V=ev('VUES').combat; cam.position.copy(V.pos); cam.lookAt(V.cible); cam.updateMatrixWorld();
      const v=new T.Vector3();
      for (const [id,r] of Object.entries(REG)) { await ev('assurer')(ev('modelesRegion')(id)); ev('regionId='+JSON.stringify(id));
        const w=r.monde||1, nivs=w===1?[1,4,10]:w===2?[5,9,10]:[10];
        for (const L of nivs) { ev('niveauAv='+L);
          const listes=[]; for (let k=1;k<=4;k++) { ev('kRegion='+k); listes.push(['k'+k,ev('groupeDuCombat')(k+(w===1?0:5))]); }
          for (const bo of r.boss) { ev('kRegion=5'); const st=ev('etat').stats, sv=st.vaincus; st.vaincus=Object.fromEntries(r.boss.filter(x=>x!==bo).map(x=>[x.nom,1])); listes.push(['boss',ev('groupeDuCombat')(5)]); st.vaincus=sv; }
          for (const m of r.monstres) listes.push(['seul',[ev('statsMonstre')(m,3)]]);
          for (const [quoi,l] of listes) { ev('installerGroupe')(l); ev('majBarres')(); const rz=zone.getBoundingClientRect(), rb=bloc.getBoundingClientRect(), bx=[(rb.left-rz.left)/rz.width,(rb.right-rz.left)/rz.width,(rb.top-rz.top)/rz.height,(rb.bottom-rz.top)/rz.height];
            for (const a of ev('groupe')) { a.mixer.update(.6); a.racine.updateMatrixWorld(true); let n=0,c=0,hy=9,hx=0,out_=0,tn=0,tc=0; const pts=[];
              a.racine.traverse(o=>{ if(!o.isMesh) return; const N=o.geometry.attributes.position.count; if(o.isSkinnedMesh) o.skeleton.update(); for(let i=0;i<N;i+=Math.max(1,Math.floor(N/900))) { o.getVertexPosition(i,v); v.applyMatrix4(o.matrixWorld).project(cam); pts.push([(v.x+1)/2,(1-v.y)/2]); } });
              const ys=pts.map(q=>q[1]).sort((x,y)=>x-y), y0=ys[0], y1=ys[ys.length-1], tete=y0+(y1-y0)*.4;
              for (const [x,y] of pts) { n++; const cach=x>bx[0]&&x<bx[1]&&y>bx[2]&&y<bx[3]; if(cach) c++; if(y<0||x>1) out_++; if(y<tete){tn++; if(cach) tc++;} }
              res.push({region:id,niv:L,quoi,nom:a.m.base,m:a.m.m,boss:!!a.m.boss,cache:+(c/n).toFixed(2),tete:+(tc/tn).toFixed(2),dehors:+(out_/n).toFixed(2),haut:+y0.toFixed(3),bas:+y1.toFixed(3),bloc:+bx[3].toFixed(3),ech:+a.m.echelle.toFixed(2)}); } } } }
      return {res,scene:[zone.clientWidth,zone.clientHeight]}; }""")
    print('scène',R['scene'],len(R['res']),'cas, erreurs',g.erreurs)
    best={}
    for r in R['res']:
        k=(r['quoi'] if r['quoi'] in('boss','seul') else 'groupe',r['nom'],r['boss'],r['m']); 
        if k not in best or r['tete']>best[k]['tete']: best[k]=r
    n=0
    for k,r in sorted(best.items(),key=lambda kv:-kv[1]['tete']):
        if r['tete']<.05 and r['dehors']<.05: continue
        n+=1; print(f"{k[0]:7s}{'BOSS ' if r['boss'] else ''}{r['nom']:26s}{r['m']:20s} niv {r['niv']:2d} caché {r['cache']:.0%} tête {r['tete']:.0%} dehors {r['dehors']:.0%} haut {r['haut']} bloc {r['bloc']}")
    print(n,'problèmes sur',len(best)); b.close()
