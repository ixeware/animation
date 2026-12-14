"""Calibrate camera-plane mesh vertices and diffuse lighting from measurements.
No render is generated here. The runtime has no access to the photograph.
Usage: python tools/fit45.py path-to-layout.png build/plate45/neutral.png
"""
import sys
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import sparse
from scipy.ndimage import gaussian_filter as gauss, map_coordinates
from scipy.sparse.linalg import spsolve
HERE=Path(__file__).resolve().parents[1]
OUT=HERE/'episodes/plate45/fit.js'
ref=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
render=np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(float)
assert ref.shape==(298,532,3) and render.shape==(1080,1920,3)
px=1920/529
grey=lambda a:a@np.array([.213,.715,.072])
def grid(tar,d):
    ny,nx=tar
    h,w=(ny-1)//d+2,(nx-1)//d+2
    v,u=np.mgrid[:ny,:nx].reshape(2,-1)/d
    i,j=v.astype(int),u.astype(int)
    a,b=v-i,u-j
    D=np.array([(1-a)*(1-b),(1-a)*b,a*(1-b),a*b])
    ids=(i*w+j)[None]+np.array([0,1,w,w+1])[:,None]
    P=sparse.csr_matrix((D.ravel(),(np.tile(np.arange(nx*ny),4),ids.ravel())),shape=(nx*ny,w*h))
    E=sparse.eye(w*h,format='csr')
    U=np.arange(w*h).reshape(h,w)
    a=U[:,:-1].ravel()
    b=U[:-1,:].ravel()
    Q=sparse.vstack((E[a]-E[a+1],E[b]-E[b+w]))
    return P,Q.T@Q,h,w
# Local registration of silhouettes. Two coupled least-squares equations per
# landmark, with penalties against both displacement and surface strain.
def fit(box,d,reg,stiff,maxstep=2.2):
    x,y,x1,y1=box
    H,W=y1-y,x1-x
    P,G,h,w=grid((H,W),d)
    Q=G*stiff+sparse.eye(h*w)*reg
    D=sparse.block_diag([Q,Q],format='csr')
    nodes=np.zeros(2*w*h)
    target=grey(ref[y:y1,x:x1])
    X=np.clip(np.int32(np.floor((x-3)*px))-20,0,1919)
    Y=np.clip(np.int32(np.floor((y-1)*px))-20,0,1079)
    src=grey(render[Y:round((y1-1)*px)+20,X:round((x1-3)*px)+20])
    yy,xx=np.mgrid[y:y1,x:x1].reshape(2,-1)
    for it,(blur,n) in enumerate([(1.1,3),(.55,4),(.02,5)]):
        t=gauss(target,blur).ravel()
        im=gauss(src,np.hypot(blur*px,1.30))
        dy,dx=np.gradient(im)
        for k in range(n):
            vx,vy=P@nodes[:w*h],P@nodes[w*h:]
            coords=[(yy+.5-1.05+vy)*px-.5-Y,(xx+.5-3+vx)*px-.5-X]
            sample=lambda m:map_coordinates(m,coords,order=1,mode='nearest')
            R=t-sample(im)
            c=1./np.sqrt(1+(R/(14+blur*10))**2)
            ax=sample(dx)*px
            ay=sample(dy)*px
            A=sparse.hstack([P.multiply(ax[:,None]),P.multiply(ay[:,None])],format='csr')
            AC=A.T.multiply(c[None,:]).tocsr()
            m=AC@A+D
            rhs=AC@R-D@nodes
            step=spsolve(m,rhs)
            nodes=np.clip(nodes+.86*step,-maxstep,maxstep)
    mesh=nodes.reshape(2,h,w)
    if d>=10:
        mesh=gauss(mesh,(0,1.1,1.05))
    if d==3:
        mesh=gauss(mesh,(0,.36,.36))
    print('registration',box,'rms',round(np.sqrt(np.mean(nodes**2)),2),'peak',round(abs(nodes).max(),2))
    return dict(x=x+.5,y=y+.5,d=d,h=h,w=w,points=np.rint(mesh.transpose(1,2,0)*100).astype(int).reshape(-1).tolist())
# An artist can reproduce or disable each patch independently.
if len(sys.argv)<4:
    fitters=[([127,137,349,298],3,34,296,2.38),
             ([214,49,334,181],5,31,415,1.1),
             ([132,1,216,157],5,28,315,1.7),
             ([337,1,532,298],10,47,105,3.8),
             ([3,1,150,297],12,60,106,3.2)]
    cages=[fit(*args) for args in fitters]
    OUT.write_text('export const cages='+json.dumps(cages,separators=(',',':'))+';\nexport const lights=[];\n',encoding='utf8')
else:
    # Fit a low-gradient three-channel lighting lattice. Ignore the UI frame and
    # give small weights to outline outliers so the lights can't draw silhouettes.
    yy,xx=np.mgrid[2:298,3:532]
    coords=[(yy+.5-1.05)*px-.5,(xx+.5-3)*px-.5]
    shade=np.array([map_coordinates(gauss(c,1.52),coords,order=1,mode='nearest') for c in render.transpose(2,0,1)]).transpose(1,2,0)
    diff=(ref[2:,3:]-shade).reshape(-1,3)
    pitch=int(sys.argv[3])
    P,G,h,w=grid(yy.shape,pitch)
    norm=sparse.eye(w*h)*.17+.37*G
    re=diff
    for _ in range(3):
        weights=1/np.sqrt(1+np.mean(re**2,axis=1)/62)
        Pt=P.T.multiply(weights[None,:]).tocsr()
        T=spsolve(Pt@P+norm,Pt@diff)
        re=diff-P@T
    # Do not let a single light alter a channel more than 22 levels.
    T=np.clip(T,-22,22)
    print('light probes',w,h,'rms',np.sqrt(np.mean(T**2)).round(2))
    arr=[dict(x=3.5,y=2.5,d=pitch,w=w,h=h,points=np.rint(T).astype(int).reshape(-1).tolist())]
    hdr=OUT.read_text().split('export const lights=')[0]
    OUT.write_text(hdr+'export const lights='+json.dumps(arr,separators=(',',':'))+';\n',encoding='utf8')
