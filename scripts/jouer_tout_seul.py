# Joueur automatique : il joue des aventures au complet (dessin coupé, horloge accélérée) et signale les erreurs, les gestes manquants et les fichiers introuvables.
#   python3 -m http.server 8765        (à la racine du dépôt, dans une autre fenêtre)
#   python3 scripts/jouer_tout_seul.py "1:marais,champignons;2:neige,desert;6:automne,toxique;10:etoiles"     niveau:chemins préférés
#   python3 scripts/jouer_tout_seul.py "" 60                                                                   donjon jusqu'à l'étage 60
# Un seul à la fois : deux navigateurs demandent plus de 6 Go.
import sys, time, os
from playwright.sync_api import sync_playwright
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def ouvrir(p, larg=1280, haut=780, sauvegarde=None):
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_page(viewport={'width': larg, 'height': haut}); g.erreurs = []
    g.on('pageerror', lambda e: (g.erreurs.append(str(e)), print('ERREUR', e))); g.set_default_timeout(150000)
    g.route('**/combat-3d/index.html', lambda r: r.fulfill(content_type='text/html; charset=utf-8', body=open(RACINE + '/combat-3d/index.html', encoding='utf-8').read().replace('window.__jeu =', 'window.__ev = s => eval(s); window.__jeu =', 1)))
    g.goto('http://localhost:8765/combat-3d/index.html'); g.wait_for_function('window.__jeu'); g.keyboard.press('Enter'); g.wait_for_timeout(1200); g.fill('#nomProfil', 'Test'); g.keyboard.press('Enter'); g.wait_for_timeout(2500); return b, g
A=[a.split(':') for a in sys.argv[1].split(';') if a]; DON=len(sys.argv)>2 and int(sys.argv[2])
with sync_playwright() as p:
    b,g=ouvrir(p,1280,780); cons=[]
    g.on('console', lambda m: cons.append(m.text[:300]) if m.type in('error','warning') and 'GL Driver' not in m.text and 'GPU stall' not in m.text else None)
    g.on('response', lambda r: cons.append(f'{r.status} {r.url}') if r.status>=400 else None)
    g.evaluate("""()=>{ __ev('compo').render=()=>{}; __jeu.setVitesse(8);
      window.__vu={}; window.__pb=new Set(); const P=__ev('PETITS');
      window.__plan=[]; let n=0;
      setInterval(()=>{ try { const ev=__ev; if (ev('mode')!=='aventure') return; __jeu.setPvH(500);
        for (const a of __jeu.groupe) { const nom=a.m.base; const v=__vu[nom]=__vu[nom]||{m:a.m.m,anims:{},boss:!!a.m.boss}; if (a.courante) v.anims[a.courante.getClip().name]=1;
          const pp=a.racine.position; if (![pp.x,pp.y,pp.z].every(Number.isFinite)) __pb.add('NaN '+nom);
          for (const k of ['repos','course','attaque','sort','touche','mort']) if (!a.actions[a.P[k]]) __pb.add(nom+' ('+a.m.m+') sans geste '+k+' '+a.P[k]); }
        if (ev('bonusProposes')) { ev('prendreBonus(bonusProposes[0])'); return; }
        const ch=ev('cheminsProposes'); if (ch) { const v=ch.find(c=>__plan.includes(c))||ch[0]; ev('choisirChemin')(v); return; }
        if (ev('attenteSuite')) { ev('continuer()'); return; }
        const ph=__jeu.phase; if ((ph==='combat'&&!__jeu.fini)||ph==='fontaine') { n++; if (n%4) return; const r=String(__jeu.reponse); if (ph==='combat'&&n%5===0) __jeu.pvGroupe(1); for (const c of r) ev('touche')(c); }
      } catch(e) { __pb.add('bot '+e.message); } },60); }""")
    def attendre(cond,mx):
        t=time.time()
        while time.time()-t<mx:
            if g.evaluate(cond): return True
            g.wait_for_timeout(300)
        return False
    for niv,ch in A:
        g.evaluate("([n,c])=>{const e=__ev('etat'); e.niveauAventure=n; e.niveauDebloque=11; e.dernierDonjon=false; __plan=c; __ev('cacherMessage')(); __ev('afficherVue')('aventure'); if(!__ev('enCours')||__ev('donjon')||__ev('niveauAv')!==n) __ev('nouvelleAventure')();}",[int(niv),ch.split(',')])
        ok=attendre("()=>!__ev('enCours') && document.querySelector('#message').style.display==='block'",130)
        print('niveau',niv,'fini' if ok else 'PAS FINI',g.evaluate("[__ev('chemin').join('>'), __ev('combat'), __jeu.phase, document.querySelector('#message').innerText.slice(0,60)]"),flush=True)
    if DON:
        g.evaluate("()=>{__ev('cacherMessage')(); __ev('afficherVue')('aventure'); __ev('nouveauDonjon')(1); setInterval(()=>{const b=document.querySelector('#message .principal'); if(b&&document.querySelector('#message').style.display==='block') b.click();},400)}")
        t=time.time()
        while time.time()-t<150 and g.evaluate("__jeu.donjon?__jeu.donjon.etage:0")<DON: g.wait_for_timeout(500)
        print('donjon étage',g.evaluate("__jeu.donjon&&__jeu.donjon.etage"),flush=True)
    vu=g.evaluate('__vu'); print(len(vu),'monstres vus')
    print('problèmes:',g.evaluate('[...__pb]')); print('erreurs:',g.erreurs); print('console:',sorted(set(cons))[:12]); b.close()
