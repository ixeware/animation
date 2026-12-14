"""Five seconds, 30 fps. Original pitched percussion, bowed bass, arcing current, glass and air."""
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
S = 48000
N = 5*S
dir_ = Path(__file__).resolve().parents[1]/'build/violet'
dir_.mkdir(parents=True,exist_ok=True)
rng = np.random.default_rng(5748)
mix = np.zeros((N,2))
T = np.arange(N)/S
pi = np.pi
def times(d):
    return np.arange(round(d*S))/S
def sine(hz,t):
    if np.isscalar(hz):
        return np.sin(2*pi*hz*t)
    return np.sin(np.cumsum(2*pi*hz/S))
def env(t,att=.004,decay=.3):
    return (1-np.exp(-t/att))*np.exp(-t/decay)*np.clip((t[-1]-t)/.021,0,1)
def noise(t,lo,hi):
    x=sosfilt(butter(2,[lo,hi],btype='bandpass',fs=S,output='sos'),rng.normal(size=len(t)))
    return x/(1e-7+np.std(x))
def add(start,sig,gain,pan=0):
    a=int(start*S)
    if a>=N:return
    n=min(len(sig),N-a)
    p=np.clip(np.broadcast_to(pan,len(sig))[:n],-.98,.98)*.69+pi*.25
    mix[a:a+n]+=sig[:n,None]*gain*np.stack([np.cos(p),np.sin(p)],1)
def wind(start,dur,mag,pan,lo=160,hi=1950):
    t=times(dur);u=t/dur
    n=noise(t,lo,hi)*.72+noise(t,70,380)*.71+noise(t,3500,10600)*.17
    add(start,n*np.sin(pi*u)**2.55,mag,pan*(u*2-1))
def strike(start,base,amp):
    t=times(.62)
    z=sine(base+139*np.exp(-t*54)+280*np.exp(-t*250),t)*env(t,.0008,.144)
    z+=.17*noise(t,210,2800)*env(t,.0009,.019)
    add(start,np.tanh(z*2),amp)
def bell(start,pitch,amp,pan,dec=.18):
    t=times(dec*5)
    a=np.zeros_like(t)
    for i,(mul,volume) in enumerate([(1,.8),(1.995,.35),(3.018,.21),(5.36,.08)]):
        a+=sine(pitch*mul*(1+.004*np.exp(-t*25)),t)*env(t,.0011,dec/(1+i*.51))*volume
    add(start,a,amp,pan)
    add(start+.157,a,.23*amp,-pan)
    add(start+.319,a,.084*amp,pan)
def rumble(start,force,base):
    t=times(1.48)
    add(start,sine(base+48*np.exp(-18*t)+144*np.exp(-72*t),t)*env(t,.002,.43),force*.91)
    for i in [-1,1]:
        body=noise(t,41,158)*env(t,.007,.41)+noise(t,142,555)*env(t,.004,.21)*.47
        snap=noise(t,940,7600)*env(t,.001,.042)*.55
        add(start,np.tanh(2.1*(body+snap)),force*.64,i*.69)
# Score in C sharp minor, 134.5 bpm. Strike at the cut, leave an eighth-note rest before the hole.
beat=107/30/8
for i,n in enumerate([49,49,52,47,44,49,56,52,37]):
    t=times(.45 if i<8 else 1.43)
    k=440*2**((n-69)/12)
    for lr in [-1,1]:
        a=sum(sine(k*m*(1+lr*.0026),t)/m**1.16 for m in range(1,9))
        add(i*beat,a*env(t,.018,.23 if i<8 else .58),.068 if i!=4 else .04,lr*.7)
    if i in (0,2,3,5,7,8):strike(i*beat,52+i%3*6,.31)
    if i in (1,3,6):
        u=times(.24); add(i*beat,noise(u,540,8500)*env(u,.0007,.06),.084,.08)
for start,pitch,pan in [(0,659,-.46),(.222,622,.48),(.447,494,.22),(.891,415,-.31),(1.336,659,-.28),(1.558,830,.45),(1.78,988,.21),(2.674,494,.67),(2.894,415,-.52),(3.12,330,.08),(3.58,277,-.44),(4.01,415,.33),(4.46,554,.17)]:
    bell(start,pitch,.108,pan,.22 if start<3.5 else .46)
# Hand sweep and two separate ignition notes.
for lr in [-1,1]:
    add(0,noise(T,85,550)*.7+noise(T,2300,6800)*.24,.026,lr*.85)
wind(.075,.46,.085,.71)
for start,p,lr in [(.284,548,-.3),(.422,823,.56)]:
    t=times(.7)
    add(start,sine(p*(.63+1.2*np.exp(-t*25)+t*.71),t)*env(t,.003,.19),.166,lr)
    add(start,noise(t,1200,9300)*env(t,.0004,.022),.081,lr)
wind(.58,.48,.081,.64,350,1750)
t=times(.615)
for lr in [-1,1]:
    add(.47,sine((231+lr*82)*(1+2.5*t*t),t)*np.sin(pi*t/.615)**.7,.072,lr*.43)
# Convergence, then a rising unstable electrical hum.
strike(33/30,71,.47);bell(33/30,1318.52,.089,.44,.33)
t=times(1.145);u=t/t[-1]
for lr in [-1,1]:
    mod=1+.33*sine(13+u*15,t)
    sig=sine(93+90*u*u+lr*1.8,t)+sine(192+291*u**3+lr*3,t)*.49+sine(370+670*u**3,t)*.23
    add(1.073,(sig+.28*noise(t,860,3700))*mod*(1-u**27),.092,lr*.36)
for _ in range(48):
    t=times(.036)
    add(rng.uniform(1.01,2.18),noise(t,2300,11500)*env(t,.0003,.004),rng.uniform(.021,.085),rng.uniform(-.8,.8))
wind(1.86,.37,.132,.74)
mix*=np.clip(1-.82*np.exp(-((T-2.19)/.041)**2)-.84*np.exp(-((T-3.508)/.05)**2),0,1)[:,None]
# Finger snap, release, near-field pass, second pass past camera.
for f in (67,107):
    t=times(.081)
    add(f/30,(noise(t,730,8300)+.7*sine(1500*np.exp(-t*37)+415,t))*env(t,.00031,.01),.42,.03)
rumble(68/30,.53,51)
wind(2.255,.69,.189,.98)
t=times(1.24);q=t/1.24
add(2.283,(sine(266+611*np.exp(-t*6)+183*q**4,t)+.41*sine(500+1161*np.exp(-t*6)+268*q**5,t))*(1+.29*sine(32,t))*env(t,.012,.64),.189,np.tanh(t*8-1.5)*.77)
wind(2.62,.79,.157,-.84,230,2650)
wind(3.252,.296,.16,.6)
# Fracture, exit cone, pitched and unpitched glass falloff.
rumble(3.584,.98,38);rumble(3.92,.47,56)
wind(3.79,.56,.205,.98,90,1600)
t=times(.51)
add(3.86,sine(114+983*np.exp(-t*6.3),t)*env(t,.031,.18),.16,np.tanh(12*t-2)*.78)
for i in range(104):
    start=3.61+rng.random()**1.41*1.27
    lr=rng.uniform(-1,1);p=rng.uniform(1320,5320)
    t=times(.24)
    add(start,(sine(p,t)+sine(p*1.42,t)*.39+noise(t,1470,9500)*.38)*env(t,.00039,rng.uniform(.016,.064)),rng.uniform(.008,.069),lr)
for i in range(23):
    start=rng.uniform(3.632,4.927);t=times(.177)
    add(start,noise(t,72,445)*env(t,.0014,.029),rng.uniform(.043,.18),rng.uniform(-.91,.91))
# Stereo early reflections and a short diffuse tail.
for ch in (0,1):
    t=times(.61);ir=noise(t,144,7400)*env(t,.025,.118)
    ir*=.147/np.linalg.norm(ir)
    mix[:,ch]+=fftconvolve(mix[:,1-ch],ir)[:N]
mix=sosfilt(butter(2,28,'highpass',fs=S,output='sos'),mix,axis=0)
mix=np.tanh(mix*1.43)*.86
mix*=(np.clip(T/.008,0,1)*np.clip((5-T)/.108,0,1))[:,None]
with wave.open(str(dir_/'score.wav'),'wb') as h:
    h.setparams((2,2,S,N,'NONE','PCM'))
    h.writeframes(np.round(mix*32767).astype('<i2').tobytes())
print('Peak dBFS / RMS',20*np.log10(abs(mix).max()),20*np.log10(np.sqrt((mix*mix).mean())))
