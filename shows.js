const {sin,cos,exp,hypot,PI}=Math
const sq=x=>x*x
export const catalog={
 Spectrum:'23e5ff 505cff bc58ff ff6789 ffa33c',
 Lagoon:'042965 0071ae 00ebd0 b5fff3',
 Ember:'3d0820 a21216 ff680e ffd998',
 Aurora:'132867 38efae 2690cb 7325b1',
 Ripple:'221854 6445f6 89adff e6fffe',
 Disco:'ff003c ff7e27 b100ee 18c8ff',
 Moonlight:'101628 58637d b9ddf2 fffaff',
 Sunset:'351569 d82c85 ff6a33 ffd486',
 'Sea Glass':'0f444b 358c86 80d2b7 e3f5d9',
 Candlelight:'502009 9c4017 ef8936 ffd990 fff1c9',
 Porcelain:'314355 81a2ae c9dedf fff4e4',
 'Rose Gold':'522837 b65c61 f59e81 ffd7a4 fff4df',
 Wisteria:'342e58 725b93 a587d1 e3bbdb fbe5e7',
 'Rain Garden':'05292f 155042 7a9e5e d0d99a fdfacc',
 'Blue Hour':'101743 28458b 4982be aaaddf ffbe9b',
 Sandstone:'392326 824739 d07955 dbae84 f3dfba',
 'Ultra Violet':'190735 461080 7f25ff d051ff ffe7ff',
 'Miami Vice':'070f49 0775de 12fff3 ee1398 ff3580',
 'Acid Rain':'07221c 0a6a51 61eb31 cbff0c f8ff9a',
 'Solar Flare':'471015 f21820 ff640a ffd00a fff3ce',
 'Prism':'5504de 106dfe 09efdf 75fd50 ffcf05 ff4552 f203a5',
 'Cherry Pop':'240724 69002a d80440 ff4163 ffa0ac',
 'Deep Space':'090b30 211683 115dff 159cf9 9ffff8',
 'Fire & Ice':'135cb0 58ebff 0a1737 fd4b0f ffc64b'
}
export function tint(hex){return hex.replace('#','').match(/../g).map(s=>(parseInt(s,16)/255)**2.2)}
const palettes=Object.entries(catalog).reduce((o,[k,v])=>(o[k]=v.split(' ').map(tint),o),{})
palettes.Spectrum=[[.003,.021,.072],[.002,.115,.275],[.018,.615,.84],[.037,.26,.96],[.108,.072,.56],[.385,.068,.53],[1.12,.13,.256],[1.9,.59,.195],[1.5,.23,.064],[.68,.03,.085],[.096,.009,.088]]
export const clamp=(x,m=1)=>Math.max(0,Math.min(m,x))
export const mul=(rgb,g)=>rgb.map(v=>v*g)
export function show(name,x,y,u,v,t){
 const pal=palettes[name]
 let f=0,g=1,r=hypot(x+.5,y+.5)
 const q=sin(x*17.38+y*24.01)*387.38
 const seed=q-Math.floor(q)
 switch(name){
 case 'Spectrum':
    f=(u*8.4+.53+1.64*sin(y*1.17+x*.43+t*.49)+.92*sin(t*.39-y*.4))/10
    g=.39+.36*sin(y*1.67-x*1.05+t*.91)+.38*cos(x*2.5+y*2.7-t*.59)**2
    break
 case 'Lagoon':
    f=.54+.23*cos(x*.78-y*.48+t*.4)+.24*sin(y*1.02+t*.59+sin(x*.74))
    g=.28+.72*(.5+.5*sin(y*1.38+t*1.34+1.4*cos(x*1.5+t*.76)))**2
    break
 case 'Ember':
    f=.18+.66*(1-v)+.21*sin(t*1.7-y*1.8+1.05*sin(x*2.5+t))+.11*cos(x*2.4+t*2.2)
    g=(.19+.85*f)*(.72+.28*sin(seed*9+t*3.6))
    break
 case 'Aurora':
    f=.51+.47*sin(x*.84+v+t*.53+sin(1.9*v+t*.7))
    g=.11+.88*exp(-7*(v-.53-.34*cos(1.66*x+t*.81))**2)
    break
 case 'Ripple':
    f=.5+.5*cos(r*1.8-t*1.9)
    g=.12+.94*f**3
    break
 case 'Disco':
    f=.5+.5*sin(seed*11+Math.floor(t*2)*52.3)
    g=.04+1.16*(.5+.5*cos((t*2%1)*3.4))**2*(sin(seed*92+Math.floor(t*2)*14)>.26?1:.018)
    break
 case 'Moonlight':
    f=.58+.38*cos(2*u+v+t*.38)+.08*sin(y*1.39-t*.44)
    g=.34+.42*(.5+.5*sin(x*.57+t*.49+v*4))
    break
 case 'Sunset':
    f=.71-v*.68+.25*sin(t*.48+x*.54)+.15*cos(y*1.3-t*.4)
    g=.75+.45*cos(t*.68+u*3-y*1.6)
    break
 case 'Sea Glass':
    f=.53+.22*cos(4*u-2*v+t*.35)+.18*sin(y*1.19+t*.5+sin(x))
    g=.44+.33*(.5+.5*cos(x*1.2+.62*t+y))
    break
 case 'Candlelight':
    f=.28+.36*(1-v)+.12*cos(x*1.2-t*.72)+.15*sin(t*1.2+seed*7)
    g=.24+.72*exp(-sq(v-.27)*4)*(.84+.10*sin(seed*5+t*3.1)+.06*cos(x+y+t*7.9))
    break
 case 'Porcelain':
    f=.54+.23*v+.19*sin(x*.82+t*.26+v)
    g=.33+.39*sq(cos(2.3*u-.72*v+t*.22))
    break
 case 'Rose Gold':
    f=.22+.48*u+.23*cos(t*.44+y*.76+x*.62)+.09*seed
    g=.25+.52*sq(sin(2.2*v+x*.7-t*.43))
    break
 case 'Wisteria':
    f=.49+.35*cos(v*3.1+sin(u*5+t*.6)-t*.29)+.1*seed
    g=.22+.53*sq(cos(y*.53+seed*2.1+t*.33))
    break
 case 'Rain Garden':
    f=.44+.29*sin(t*.35+x*1.45+cos(y*.8))+.15*sin(y*.75+t*.64)
    g=.21+.81*sq(sin(seed*3+x*.7-t*.5))
    break
 case 'Blue Hour':
    f=.81-.66*v+.15*sin(u*5+t*.39)+.07*seed
    g=.38+.55*sq(sin(x*.64-t*.32+y*.37))
    break
 case 'Sandstone':
    f=.5+.2*sin(8*v+3*u+t*.26)+.23*sin(5*u-t*.36)
    g=.24+.48*sq(sin(y*.9+t*.46+cos(x)))
    break
 case 'Ultra Violet':
    f=.42+.29*cos(1.22*r-t*1.19)+.21*sin(x-y*.68+t*.73)
    g=.22+1.37*f**2
    break
 case 'Miami Vice':
    f=.52+.41*sin(4.8*u-2.3*v+1.18*cos(t*.75+y*.41))
    g=.22+.96*sq(cos(2*v+x*.73-t*1.3))
    break
 case 'Acid Rain': {
    const trail=((y*.7+3.2*sin(4.8*x)+t*2.1)%4+4)%4
    f=.12+.83*exp(-trail*.78)
    g=.19+1.42*f
    break
 }
 case 'Solar Flare':
    f=.2+.66*exp(-sq(r-1.75-1.52*sin(t*.95))*.87)+.1*cos(t*2+x)
    g=.27+.88*f
    break
 case 'Prism':
    f=.5+.5*sin(4.6*u+2*v+t*.99)
    g=.32+.66*sq(sin(y*1.48-x*.71+t*1.3))
    break
 case 'Cherry Pop':
    f=.41+.3*sin(t*1.71+x*1.43)+.19*cos(y*1.5-t*.85)
    g=.33+.94*sq(cos(PI*seed+t*1.56))
    break
 case 'Deep Space':
    f=.36+.18*sin(t*.61+y*.84-x*.54)+.47*(.5+.5*cos(t*1.11+seed*23))**7
    g=.21+1.41*f
    break
 case 'Fire & Ice':
    f=.5+.33*sin(4*u-1.9+.85*cos(t*.85+3*v))+.12*cos(y*1.77+t)
    g=.4+.71*sq(cos(x*1.55-t*1.08+y))
    break
 }
 const a=clamp(f,.99999)*(pal.length-1),i=Math.floor(a)
 return pal[i].map((c,k)=>Math.max(.0,(c+(pal[i+1][k]-c)*(a-i))*g))
}
