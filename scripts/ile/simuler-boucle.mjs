// Durée de la boucle proposée (PLAN-ILE-PROGRESSION.md du projet) : expéditions de 6 étapes, créatures 1 à 50, dompteur 1 à 30, perles, essences, achats. node scripts/ile/simuler-boucle.mjs VIL=0 à 5 : niveau moyen des bâtiments du village.
const V=+(process.env.VIL||0), BV={force:1+.01*V,cour:1+.01*V,xp:1+.02*V,perles:1+.02*V,ess:1+.02*V};
const F=['feu','eau','plante','glace','etoile'], BAT={feu:['plante','glace'],eau:['feu','etoile'],plante:['eau','etoile'],glace:['eau','plante'],etoile:['feu','glace']};
const S={petit:{b:1,f:1,c:1},compagnon:{b:1.35,f:1.2,c:1.2},gardien:{b:2.7,f:1.45,c:1.1}};
const P={rejoue:+(process.env.REJ||.3),brume:+(process.env.BRUME||1.35),xpA:+(process.env.XPA||9),xpE:1.35,banc:.5,cour:+(process.env.COUR||1.9),repos:.4,perle:20,croit:+(process.env.CROIT||1.25),ess:6,drA:+(process.env.DRA||70),drE:1.12};
const eq=L=>1+(L-1)*9/49, xpC=L=>Math.round(P.xpA*L**P.xpE), xpD=n=>Math.round(P.drA*n**P.drE);
const med=l=>l.slice().sort((a,b)=>a-b)[l.length>>1], al=(l)=>l[Math.floor(Math.random()*l.length)];
function partie(p){
  const C={}, sent={feu:1,eau:1,plante:1,glace:1,etoile:1}, J={xp:0,n:1,perles:0,ess:0,exp:0,calc:0,enig:0,echec:0,dep:0}, log={};
  for(const f of F) for(const s of ['petit','petit2','compagnon','compagnon2','gardien']) C[f+s]={f,s:s.replace('2',''),L:1,xp:0,am:0,libre:false};
  C.feupetit.libre=true; C.feupetit.L=3;
  const amis=()=>Object.values(C).filter(c=>c.libre), ouvert=f=>f==='glace'?amis().length>=3:f==='etoile'?amis().length>=5:true;
  const EQ=[30,90,200,400,700], JO=[60,220,500], A=[...EQ.flatMap(x=>[x,x,x,x]),...JO.flatMap(x=>[x,x,x,x,x])].sort((a,b)=>a-b), H=[15,15,15,15,15,35,35,35,35,35,60,60,60,60,60]; const NAV={1:150,2:600}; let achats=0, dates=[], eveils=0, habs=0;
  const depenser=()=>{ while(A.length&&J.perles>=A[0]&&!(attend&&J.perles-A[0]<0)){J.perles-=A[0];J.dep+=A.shift();achats++;dates.push(J.exp);}
    for(const [k,c] of Object.entries(C)){const need={petit:[15,12],compagnon:[25,20],gardien:[35,30]}[c.s]; if(c.libre&&!c.ev&&c.L>=need[0]&&J.ess>=need[1]){c.ev=true;J.ess-=need[1];eveils++;dates.push(J.exp);}}
    while(H.length&&J.ess>=H[0]){J.ess-=H.shift();habs++;dates.push(J.exp);} };
  let attend=false, fini=false;
  let cercle=1; const max={1:3,2:6,3:10}, gx=(c,x)=>{c.xp+=x*BV.xp;while(c.L<50&&c.xp>=xpC(c.L)){c.xp-=xpC(c.L);c.L++;}}, dx=x=>{J.xp+=x*BV.xp;while(J.n<30&&J.xp>=xpD(J.n)){J.xp-=xpD(J.n);J.n++;}};
  const rencontre=(E,f,s,n,cour,cm)=>{ // retourne courage restant, xp
    let b=62*P.brume*S[s].b*(1+.17*(n-1))*(1+.06*(n-1)), serie=0, q=0, el=E.map(()=>0), souf=1, it='souffle';
    while(b>0&&cour>0){const deg=E.map((c,i)=>12*BV.force*S[c.s].f*(1+.14*(eq(c.L)-1))*(1+.12*(Math.min(n,sent[c.f])-1))*(BAT[c.f].includes(f)?2:1)*(1+.25*Math.min(3,el[i]))*(1+.1*Math.min(5,serie)));
      // un enfant choisit le plus fort 6 fois sur 10, sinon au hasard
      const i=Math.random()<.6?deg.indexOf(Math.max(...deg)):Math.floor(Math.random()*E.length), bon=Math.random()<p; q++; el=el.map((x,k)=>k===i?0:x+1);
      if(bon){b-=deg[i];serie++;}else serie=0; if(b<=0)break;
      cour-=15*S[s].c*(1+.1*(n-1))*({souffle:1,charge:0,rafale:1.9,repos:0})[it]*(bon?.3:1);
      it=it==='charge'?'rafale':(()=>{const a=souf>=2?.6+Math.random()*.4:Math.random();const r=a<.6?'souffle':a<.8?'charge':'repos';souf=r==='souffle'?souf+1:0;return r;})();}
    return [cour,q,b<=0]; };
  while(J.exp<400){
    const L=F.filter(ouvert), but=L.filter(f=>sent[f]<=max[cercle]);
    const faits=F.filter(f=>sent[f]>max[cercle]).length; 
    if(faits>=4&&!log['c'+cercle]){log['c'+cercle]=[J.exp,J.calc,J.n,med(amis().map(c=>c.L)),amis().length,J.perles,J.ess]; log['c'+cercle].push(achats,eveils,habs); if(cercle===3)fini=true;}
    if(log['c'+cercle]&&cercle<3){attend=true; if(J.perles>=NAV[cercle]){J.perles-=NAV[cercle];J.dep+=NAV[cercle];cercle++;attend=false;log['n'+cercle]=J.exp;continue;}}
    if(fini&&!A.length&&!H.length&&eveils>=25&&J.n>=30)break;
    let f,N; if(!but.length||fini||attend||Math.random()<P.rejoue){f=al(L);N=Math.max(1,Math.min(10,sent[f]-(Math.random()<.5?1:0),max[cercle]));}
    else {const mn=Math.min(...but.map(f=>sent[f])); f=al(but.filter(f=>sent[f]<=mn+1));N=sent[f];}
    const E=amis().sort((a,b)=>(BAT[b.f].includes(f)*8+b.L*S[b.s].f)-(BAT[a.f].includes(f)*8+a.L*S[a.s].f)).slice(0,3);
    const cm=(64+5*E.reduce((s,c)=>s+eq(c.L),0))*P.cour*BV.cour; let cour=cm, ok=true, q=0, xpT=0;
    const wild=s=>{const v=[f+s,f+s+'2'].filter(k=>C[k]); return al(v);};
    const suite=[[N,'petit'],[N,Math.random()<.5?'petit':'compagnon'],'enigme','repos',[N,'compagnon'],[N,N%5===0?'gardien':'compagnon']];
    J.exp++;
    for(const e of suite){
      if(e==='repos'){cour=Math.min(cm,cour+cm*P.repos);q+=1;continue;}
      if(e==='enigme'){q+=3;J.enig+=3;dx(3*(6+2*N));J.ess+=2;J.perles+=BV.perles*P.perle*P.croit**(N-1)*.2;continue;}
      const autre=N>=4&&Math.random()<.35?al(F.filter(x=>x!==f&&ouvert(x))):f, k=autre===f?wild(e[1]):al([autre+'petit',autre+'compagnon']), w=C[k];
      const [c2,n,g]=rencontre(E,w.f,w.s,e[0],cour,cm); cour=c2;q+=n;
      const x=n*(4+2*N)*.6+(g?(8+5*N)*S[w.s].b:0); for(const c of E)gx(c,x); for(const c of amis())if(!E.includes(c))gx(c,x*P.banc); dx(n*(4+2*N)*.8);
      if(!g){ok=false;break;}
      J.perles+=BV.perles*P.perle*P.croit**(N-1)*.12; J.ess+=BV.ess; w.am++; 
      const but={petit:2,compagnon:3,gardien:1}[w.s]; if(!w.libre&&w.am>=but){w.libre=true;w.L=Math.max(w.L,Math.round(N*4.2));}
    }
    J.calc+=q; if(ok){J.perles+=BV.perles*P.perle*P.croit**(N-1)*.32;J.ess+=2*BV.ess;dx(20+10*N);sent[f]=Math.max(sent[f],Math.min(11,N+1));}else J.echec++; if(!attend)depenser(); if(amis().length>=15&&!log.a15)log.a15=J.exp; if(amis().length>=25&&!log.a25)log.a25=J.exp; if(J.n>=30&&!log.d30)log.d30=J.exp;
  }
  return {J,log,achats,eveils,habs,A:A.length,trou:Math.max(...dates.map((d,i)=>i?d-dates[i-1]:d)),nd:new Set(dates).size,am:amis().length,niv:med(amis().map(c=>c.L)),mx:Math.max(...amis().map(c=>c.L))};
}
for(const p of [.7,.85,.95]){const R=Array.from({length:300},()=>partie(p)); const m=f=>Math.round(med(R.map(f)));
  console.log('\n'+p*100+' % :'); for(const c of ['c1','c2','c3'])console.log(' ',c,'exp',m(r=>r.log[c]?.[0]??999),'calculs',m(r=>r.log[c]?.[1]??9999),'dresseur',m(r=>r.log[c]?.[2]??0),'niv médian créatures',m(r=>r.log[c]?.[3]??0),'amis',m(r=>r.log[c]?.[4]??0),'perles',m(r=>r.log[c]?.[5]??0),'essences',m(r=>r.log[c]?.[6]??0),'| achats',m(r=>r.log[c]?.[7]??0),'éveils',m(r=>r.log[c]?.[8]??0),'habitats',m(r=>r.log[c]?.[9]??0));
  console.log('  fin : expéditions',m(r=>r.J.exp),'calculs',m(r=>r.J.calc),'échecs',m(r=>r.J.echec),'dresseur',m(r=>r.J.n),'amis',m(r=>r.am),'niv méd/max',m(r=>r.niv),m(r=>r.mx),'perles',m(r=>r.J.perles),'essences',m(r=>r.J.ess),'dépensé',m(r=>r.J.dep),'achats',m(r=>r.achats),'éveils',m(r=>r.eveils),'habs',m(r=>r.habs),'15 amis',m(r=>r.log.a15??999),'25 amis',m(r=>r.log.a25??999),'niv30',m(r=>r.log.d30??999),'plus long sans rien',m(r=>r.trou),'calculs/exp',(med(R.map(r=>r.J.calc/r.J.exp))).toFixed(1));}
