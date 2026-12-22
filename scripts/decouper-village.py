import cv2, numpy as np, os
U='/mnt/user-data/uploads/'; S='/home/claude/jeu_de_maths/combat-3d/village/'; os.makedirs(S,exist_ok=True)
HALOS={'6dfa9b63':[(2000,505,2245,690)],'cf54a164':[(1780,930,1895,1110),(2300,930,2430,1110)],'43a8f4dc':[(620,720,980,1020)],'e46eadb5':[(1725,760,1800,870),(2440,760,2520,960)],'08e4ac00':[(1715,570,1785,680),(2450,570,2520,680)]}
ROUGES={'7f8b0031':[(2390,800,2460,875)],'dfe6e544':[(2390,800,2460,875)],'08e4ac00':[(1805,705,1870,775),(2380,705,2440,775)]}
def cle(f):
    im=cv2.imread(f if f[0]=='/' else U+f).astype(np.float32); bg=np.median(im[:60].reshape(-1,3),axis=0); b,g,r=im[...,0],im[...,1],im[...,2]
    d=np.linalg.norm(im-bg,axis=2)
    sombre=(r>95)&(g<.42*r)&((b-g)>.17*r)&(b<.8*r)
    sombre=cv2.morphologyEx(sombre.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2)))>0
    fond=((d<60)|sombre).astype(np.uint8)
    a=np.clip((d-45)/105,0,1); loin=cv2.distanceTransform(1-fond,cv2.DIST_L2,5)
    a=np.where(loin>5,1,a); a=np.where(sombre,0,a)
    F=np.where(a[...,None]>.02,(im-(1-a[...,None])*bg)/np.maximum(a[...,None],.02),0); F=np.clip(F,0,255); pres=loin<9
    ex=np.clip(np.minimum(F[...,2],F[...,0])-F[...,1],0,None); exR=np.clip(F[...,2]-F[...,1]*1.55-12,0,None)
    F[...,0]=np.where(pres,F[...,0]-ex,F[...,0]); F[...,2]=np.where(pres,F[...,2]-np.maximum(ex,exR),F[...,2])
    k=im.shape[1]/2576; id_=f[:8]
    for x0,y0,x1,y1 in HALOS.get(id_,[]): # halo d'une lanterne sur le magenta : devient une lueur chaude transparente
        w=(slice(int(y0*k),int(y1*k)),slice(int(x0*k),int(x1*k))); B,G,R=b[w],g[w],r[w]
        h=(R>200)&(G<165)&(B>62)&(B<150)&(B>.42*G)
        t=np.clip((G-bg[1])/(195-bg[1]),0,1); aa=a[w]; FF=F[w]; aa[h]=(.62*t)[h]; FF[h]=(105,205,255); a[w]=aa; F[w]=FF
    for x0,y0,x1,y1 in ROUGES.get(id_,[]):
        w=(slice(int(y0*k),int(y1*k)),slice(int(x0*k),int(x1*k))); FF=F[w]; h=(FF[...,2]>90)&(FF[...,1]<.5*FF[...,2]); FF[h]=(28,42,66); F[w]=FF
    return F,(a*255).astype(np.uint8)
def ecrire(nom,F,A,ech,q=86):
    sub=np.dstack([F,A.astype(np.float32)]); al=sub[...,3:]/255; pm=np.dstack([sub[...,:3]*al,sub[...,3:]])
    pm=cv2.resize(pm,None,fx=ech,fy=ech,interpolation=cv2.INTER_AREA); al=np.maximum(pm[...,3:]/255,1e-3)
    o=np.clip(np.dstack([np.clip(pm[...,:3]/al,0,255),pm[...,3:]]),0,255).astype(np.uint8); cv2.imwrite(S+nom+'.webp',o,[cv2.IMWRITE_WEBP_QUALITY,q]); print(nom,o.shape[1],o.shape[0],os.path.getsize(S+nom+'.webp')//1024,'ko')
def pieces(F,A,n,noms,ech,commun=True,rang=False):
    k,lab,st,_=cv2.connectedComponentsWithStats((A>60).astype(np.uint8),connectivity=8)
    gros=sorted(range(1,k),key=lambda i:-st[i,4])[:n]
    cx=lambda i:st[i,0]+st[i,2]/2; cy=lambda i:st[i,1]+st[i,3]/2
    gros=sorted(gros,key=lambda i:((cy(i)>A.shape[0]*.52) if rang else 0,cx(i)))
    ec=lambda i,G:max(st[G,0]-st[i,0]-st[i,2],st[i,0]-st[G,0]-st[G,2],0)+max(st[G,1]-st[i,1]-st[i,3],st[i,1]-st[G,1]-st[G,3],0)
    app=np.zeros(k,int)
    for i in range(1,k):
        if i in gros: app[i]=gros.index(i)+1
        elif st[i,4]>=12: app[i]=1+min(range(n),key=lambda j:ec(i,gros[j]))
    z=app[lab]; H,W=A.shape
    bas=max(st[i,1]+st[i,3] for i in gros)
    for j,nom in enumerate(noms,1):
        Z=cv2.dilate((z==j).astype(np.uint8),np.ones((5,5))); Ai=np.where((Z>0)&((z==j)|(z==0)),A,0)
        ys,xs=np.where(Ai>30); x0,x1,y0=max(0,xs.min()-4),min(W,xs.max()+5),max(0,ys.min()-4); y1=min(H,ys.max()+5)
        ecrire(nom,F[y0:y1,x0:x1],Ai[y0:y1,x0:x1],ech)
E=.68
if __name__=='__main__':
    for nom,f in dict(taverne='7f8b0031',jardin='e46eadb5',forge='17deb605',marche='08e4ac00',tour='6dfa9b63').items():
        pieces(*cle(f+'-image.jpg'),3,[f'{nom}-{i}' for i in(1,2,3)],E)
    pieces(*cle('/home/claude/village/zip/Gemini_Generated_Image_7fe4fda1be2ea735.jpeg'),3,[f'ecole-{i}' for i in(1,2,3)],E) # nouvelle ecole en pierre (0.55.2)
    pieces(*cle('cf54a164-image.jpg'),3,[f'statue-{i}' for i in(1,2,3)],.5)
    pieces(*cle('43a8f4dc-image.jpg'),10,['echafaudage','planches','pierres','brouette','caisse','fanions','lanterne','bac','tonneau','banniere'],.45,rang=True)
    D='/home/claude/jeu_de_maths/combat-3d/decors/'
    im=cv2.imread(U+'4fcf657d-image.jpg'); cv2.imwrite(D+'village-loin.webp',cv2.resize(im,(1344,756),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,86])
    S0=S; S=D
    for n,f in(('village-moyen','88d2ddcf'),('village-proche','0298dbe6')): F,A=cle(f+'-image.jpg'); ecrire(n,F,A,1344/A.shape[1])
