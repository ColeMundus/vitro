import numpy as np,wave
rng=np.random.default_rng(8)
sr=44100
beat=60/112
n=round(64*beat*sr)
music=np.zeros((n,2));bass=music.copy();drums=music.copy();lead=music.copy()
def t(b):return np.arange(round(b*beat*sr))/sr
def note(buf,b,x,pan=0):
 i=round(b*beat*sr)%n
 stereo=x[:,None]*np.sqrt([1-pan,1+pan])
 k=min(n-i,len(x))
 buf[i:i+k]+=stereo[:k]
 if k<len(x):buf[:len(x)-k]+=stereo[k:]
def f(key):return 440*2**((key-69)/12)
def sin(h,z):return np.sin(2*np.pi*h*z)
def env(z,a,d):return (1-np.exp(-z/a))*np.exp(-z/d)*np.minimum(1,(z[-1]-z)*34)
# broken minor ninth voicings
chords=[[38,53,57,60,64,69],[34,53,57,62,65,69],[41,53,57,60,64,67],[36,52,55,58,62,67],
        [38,53,57,60,64,69],[34,53,57,60,62,65],[33,52,55,60,64,67],[36,52,55,58,62,67]]
for bar in range(16):
 c=chords[bar%8]
 b=bar*4
 for i in range(4):
  z=t(.97)
  if not(bar in [7,15] and i>=2):
   note(drums,b+i,.72*sin(49,z+.019*(1-np.exp(-z*165))+.017*(1-np.exp(-z*24)))*env(z,.001,.153)+rng.normal(size=z.shape)*.06*env(z,.0001,.006))
  if i%2==1:
   z=t(.45)
   ns=rng.normal(size=z.shape)
   clap=ns-np.roll(ns,2)
   clap=np.convolve(clap,[.2,.4,.4,.2],'same')*(.5+.5*np.cos(440*z)*np.exp(-z*21))
   note(drums,b+i,.31*clap*env(z,.001,.066)+.11*sin(173,z)*env(z,.001,.043),-.09)
  for off in ([.5,.78] if (bar%4>0) else [.5]):
   z=t(.36)
   ns=rng.normal(size=z.shape)
   h=ns-np.roll(ns,1)
   note(drums,b+i+off,h*env(z,.0008,.043 if off==.5 else .018)*(.048 if off==.5 else .023),.28 if off==.5 else -.4)
 for pos,dur,up in [(0,.91,0),(1.25,.44,0),(1.77,.58,12),(2.5,.72,0),(3.27,.48,7),(3.77,.2,12)]:
  z=t(dur);hz=f(c[0]+up-12)
  note(bass,b+pos,.31*(sin(hz,z)+.49*sin(2*hz,z)+.18*sin(hz*3,z)*np.exp(-6*z))*env(z,.007,.48))
 for j,k in enumerate(c[1:]):
  z=t(6.1)
  for side in [-1,1]:
   hz=f(k)*(1+side*.0024)
   note(music,b+.006*j,.048*(sin(hz,z)+.29*sin(2*hz,z)+.12*sin(3*hz,z)+.11*sin(4*hz,z))*env(z,.082,.96),.75*side)
 pattern=[(0,2),(.75,4),(1.5,5),(2.5,3),(3.25,4)] if bar%2==0 else [(.5,3),(1.5,1),(2.25,2),(3,4),(3.5,5)]
 for j,(pos,k) in enumerate(pattern):
  z=t(2.1);hz=f(c[k]+(12 if bar>=8 or j in [1,3] else 0))
  fm=.204*np.exp(-z*22)*sin(2*hz,z)
  note(lead,b+pos,.146*(np.sin(6.283185*hz*z+fm)+.34*sin(hz*2.002,z))*env(z,.003,.212),.39*np.cos(bar*2+j*1.2))
for k in range(1,6):
 music+=np.roll(lead[:,::(-1 if k%2 else 1)],round(sr*beat*.75*k),axis=0)*.45**k
for x in [lead,music]:
 for ch in range(2):
  impulse=rng.normal(size=sr*2)*np.exp(-np.arange(sr*2)/sr*3.3)
  impulse[:932]=0
  x[:,ch]+=.38*np.fft.irfft(np.fft.rfft(impulse/np.linalg.norm(impulse),n)*np.fft.rfft(x[:,ch]),n)
pump=1-.89*np.exp(-((np.arange(n)/sr)%beat)*8.2)
mix=drums+music*pump[:,None]+bass*pump[:,None]+lead*.9
with wave.open('demo.wav','wb') as out:
 out.setparams((2,2,sr,0,'NONE',''))
 out.writeframes((np.tanh(mix*1.26)*30300).astype('<i2').tobytes())
