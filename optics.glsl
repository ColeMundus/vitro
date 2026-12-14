// All distances are in block pitches. Directions point from the viewer into the wall.
uniform sampler2D mold,courtyard,garden;
uniform vec2 span,grid,eye;
uniform float wave,gloss,px,depth,cavity,sun;
uniform mat3 viewToWall;
uniform vec3 aim;
varying vec2 vUv;
layout(location=0) out vec4 surface;
layout(location=1) out vec4 transmission;
#ifdef LIGHTWEIGHT
layout(location=2) out vec4 reflectDir;
#endif
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float gauss(float x){return exp2(-x*x);}
float hash(vec2 p) {
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
}
void save(vec3 refl,vec3 backlight,float scatter){
   surface=vec4(sqrt(max(refl,vec3(0.)))*.5,scatter*6.);
   transmission=vec4(sqrt(max(backlight,vec3(0.)))*.35,1.);
}
float edge(vec2 p,float width,float r){
    vec2 a=abs(p)-width+r;
    return r-min(max(a.x,a.y),0.)-length(max(a,0.));
}
vec2 outward(vec2 p,float width,float r){
    vec2 a=abs(p);
    vec2 g=max(a-width+r,0.);
    return sign(p)*(dot(g,g)>0.?normalize(g):a.x>a.y?vec2(1,0):vec2(0,1));
}
vec4 ripple(vec2 p,vec2 seed){
    return textureLod(mold,(p+1.+seed*2.)*.25,clamp(log2(px*512.)-.42,.28,3.))-.5;
}
// The embedded panoramas use a logarithmic encoding of the HDR radiance.
vec3 env(sampler2D source,vec3 r,float turn,float lod){
    vec2 coord=vec2(atan(r.x,r.z)*.15915494+turn,.5+asin(clamp(r.y,-1.,1.))*.31830989);
    return max(exp2(textureLod(source,coord,lod).rgb*14.)-1.,0.)/24.;
}
float fresnel(vec3 d,vec3 n){
    return .042+.958*pow(1.-sat(dot(-d,n)),5.);
}
vec3 reflectRoom(vec3 r,vec2 world,float lod){
    vec3 dir=normalize(r+vec3(world*.024,0.));
    vec3 daylight=env(courtyard,dir,.614,lod);
    // Narrow ceiling luminaires and a bright window jamb.
    float windows=gauss((dir.y-.34-.048*dir.x)/.008)*gauss((dir.x+.13)/.24)*12.;
    windows+=gauss((dir.y-.375-.048*dir.x)/.018)*gauss((dir.x+.13)/.24)*2.;
    windows+=gauss((dir.x+.479-.035*dir.y)/.006)*gauss((dir.y-.03)/.27)*19.;
    windows+=gauss((dir.x-.64+.086*dir.y)/.011)*gauss((dir.y-.061)/.35)*9.;
    return min(daylight,vec3(49.))*.47+windows*.87*vec3(.95,1.,1.08)*sat(r.z*5.);
}
void main(){
    vec2 v=(vUv-.5)*span;
    vec3 plane=viewToWall*vec3(v,1.);
    vec2 world=plane.xy/plane.z;
    vec2 cell=world+.5*grid;
    vec2 key=floor(cell)-grid*.5+31.;
    vec2 seed=vec2(hash(key),hash(key.yx+29.));
    vec2 p=fract(cell)-.5;
    vec4 a=ripple(p,seed);
    vec4 micro=ripple(p*1.45,seed.yx);
    p+=.004*(seed-.5)+a.xy*.0023+.00077*micro.ww;
    float d=edge(p,.478,.033);
    vec2 axis=outward(p,.478,.053);
    vec3 I=normalize(vec3(world-eye,0.)+aim*depth);
    float grain=hash(floor(vUv*span/px));
    // Recessed, granular gray cement with contact shade cast by the rounded lip.
    float pits=hash(floor(world*95.));
    float grainy=.81+.61*(grain-.5)+.32*(pits-.5)+.45*micro.w+.51*a.z;
    float ao=.16+1.15*smoothstep(-.001,.018,-d+.004*a.w);
    float light=.83+.47*dot(axis,vec2(.48,-.87))*gauss((d+.011)/.012);
    vec3 mortar=vec3(.15,.155,.165)*light*ao*grainy*(.92+.73*sun);
    float spill=.028*grainy*ao;
#ifdef LIGHTWEIGHT
    reflectDir=vec4(0.);
#endif
    if(d < -px){save(mortar,vec3(spill),spill);return;}

    // Soft roll on the exterior, then a shallow trough where the die pulls away.
    float land=smoothstep(.029,.124,d);
    float lipD=edge(p,.478,.082)+.002*micro.w+.013*a.z;
    float slope=1.85*sq(1.-smoothstep(-.016,.042,d))-.127*gauss((lipD-.053)/.018)+.052*gauss((lipD-.095)/.026);
    vec3 N=normalize(vec3(axis*slope-a.xy*(.034+.088*land*wave)-micro.xy*.019-.004*a.ww-(seed-.5)*.02,1.));
    vec3 R=reflect(I,N);
    float F=fresnel(I,N);
    vec3 refl=reflectRoom(R,world,.58)*F;
#ifdef LIGHTWEIGHT
    // Transfer the front reflection to the per-frame pass on software WebGL.
    vec3 baseDir=normalize(R+vec3(world*.024,0.));
    refl-=min(env(courtyard,baseDir,.614,.58),vec3(49.))*.47*F*land;
#endif
    vec2 lightPlane=R.xy+world*.034;
    float lintel=lightPlane.y-.106*lightPlane.x;
    float window=smoothstep(.11,.192,lintel)*(1.-smoothstep(.28,.37,lintel));
    float bars=smoothstep(.085,.19,abs(fract((lightPlane.x+.26)*6.35)-.5));
    refl+=vec3(.082,.119,.157)*window*bars*gauss((lightPlane.x-.058)/.345);
    // Glints of two long light strips on the front roll. Use two dimensions of
    // the reflected ray so the highlight doesn't outline the entire profile.
    vec2 s=R.xy+world*.019;
    float spec=gauss((s.y-.209-.07*s.x)/.006)*gauss((s.x-.05)/.093);
    spec+=gauss((s.x-.549+.06*s.y)/.005)*gauss((s.y-.075)/.067);
    spec+=.87*gauss((s.y+.30+.053*s.x)/.006)*gauss((s.x-.19)/.18);
    refl+=vec3(1.32,1.38,1.42)*spec*(.045+.78*sat(.14+4.1*a.z));
    
#ifdef LIGHTWEIGHT
    reflectDir=vec4(R.xy*.5+.5,land,1.);
#endif
    // The rippled inside face of the first pane looks into an enclosed cavity.
    vec3 front=refract(I,N,1./1.52);
    vec2 entry=p+front.xy*(.053+.046*a.z);
    vec4 b=ripple(entry.yx,seed.yx);
    float wallD=edge(entry,.428,.060)+b.z*.024+.004*a.w;
    vec2 normal=outward(entry,.428,.075);
    float curve=gauss((wallD-.019)/.029);
    vec3 N2=normalize(vec3(-b.yx*1.63*wave*smoothstep(.04,.202,d)+normal*curve*.09,1.));
    vec3 air=refract(front,N2,1.52);
    vec3 ghost=reflect(front,N2);
    refl+=reflectRoom(ghost,world,1.95)*.011;
    float tir=1.-step(.1,-air.z);
    air=mix(air,front,tir);
    vec2 ray=air.xy/max(.34,-air.z);
    float lengthZ=(.34+.022*a.z)*cavity;
    vec2 rear=entry+lengthZ*ray;
    vec4 c=ripple(-rear,seed.yx);
    float rearD=edge(rear,.417,.061)+.017*c.z+.004*b.w;
    vec2 facing=outward(rear,.417,.096);
    float incidence=dot(ray,facing);
    // Side of the hollow shell. Hit depth reveals its two pressed halves,
    // their central weld and the reflected edge of the rear pane.
    float zHit=1.+rearD/max(.012,incidence*lengthZ);
    float z=clamp(zHit,0.,1.);
    vec2 sideP=entry+ray*(z*lengthZ);
    vec4 flaw=ripple(vec2(dot(sideP,facing.yx),z*.41),seed);
    float joint=zHit+.043*flaw.w+.071*flaw.z;
    float rearMask=smoothstep(-.006,.006,rearD);
    vec2 folded=rear+2.*min(0.,rearD)*facing;
    vec3 bounced=reflect(air,normalize(vec3(facing,.037*flaw.w)));
    vec3 arrive=mix(bounced,air,rearMask);
    vec4 e=ripple(-folded,seed.yx);
    float roll=gauss((abs(rearD)-.017)/.022);
    vec3 N3=normalize(vec3(e.xy*1.68*wave+facing*.49*roll,1.));
    vec3 back=refract(arrive,N3,1./1.52);
    vec2 exitP=folded+back.xy*.061;
    vec4 f=ripple(exitP.yx,1.-seed);
    vec3 N4=normalize(vec3(-f.yx*.51*wave,1.));
    vec3 outRay=refract(back,N4,1.52);
    if(outRay.z>-.08)outRay=back;
    vec2 hit=exitP+.49*outRay.xy/max(.36,-outRay.z);
    vec3 outside=env(garden,normalize(vec3(outRay.xy+world*.024+vec2(0.,.144),-outRay.z)),.558,1.13);
    float luma=dot(outside,vec3(.23,.68,.09));
    vec3 silver=vec3(.76,.93,1.);
    refl+=reflectRoom(reflect(arrive,N3),world,1.65)*.009;
    // A lamp under frosted acrylic throws a pool of light onto the back pane.
    float radius=length(hit);
    float stop=max(abs(hit.x),abs(hit.y));
    float ambient=.042+.77/sq(1.+4.6*radius*radius);
    float flux=ambient*(.41+1.14*sqrt(min(luma,2.7)));
    flux+=.22*gauss((stop-.46)/.022)+.59*gauss((stop-.53)/.028);
    flux*=1.-.47*gauss((stop-.396)/.018);
    vec3 focus=radius*vec3(.985,1.,1.014);
    vec3 core=5.75*exp2(-focus*focus*98.);
    float aperture=gauss((radius-.201)/.013)+.68*gauss((radius-.348)/.019);
    core+=.32*aperture*sat(.8+3.*f.z);
    vec3 ring=(focus-.092)/.022;
    core+=.94*exp2(-ring*ring);
    // Split caustic along the rim of the diffuser, with subtle dispersion.
    vec3 caustic=(focus-.258)/.007;
    core+=.72*exp2(-caustic*caustic)*sat(.47+3.3*b.z);
    vec3 transmitted=(flux+core)*vec3(.83,1.,.981);
    vec3 day=min(outside,vec3(7.))*sun*vec3(.86,.99,1.);
    float rim=1.-smoothstep(.002,.031,wallD);
    float band=rearD+.004*flaw.w;
    float sparkle=1.45*gauss((band-.008)/.003)+.44*gauss((band-.033)/.008);
    float shadow=1.-.96*gauss((band-.023)/.007)-.45*gauss((band-.046)/.006);
    transmitted=transmitted*shadow+sparkle;
    day*=shadow;
    float wallLight=.012+.22*sq(z)+.037*flaw.w;
    float weld=gauss((joint-.061)/.022)+.46*gauss((joint-.34)/.082);
    wallLight+=.32*weld;
    float fissure=gauss((joint-.58)/.04)+gauss((joint-.285)/.042);
    wallLight*=1.-.92*fissure;
    wallLight+=2.21*gauss((joint-.49)/.032)+.38*gauss((joint-.42)/.012)+.84*gauss((joint-.956)/.037);
    float bounce=.07+.41*pow(1.-sat(abs(incidence)),3.);
    // The outer wall of the cavity is silvered by light grazing the joint.
    float shade=.70+.19*dot(facing,vec2(-.45,.89))+.17*flaw.w;
    vec3 side=vec3(.56,.79,.81)*wallLight*shade+transmitted*bounce;
    side+=vec3(.11,.19,.208)*shade*(.35+.65*gauss((joint-.62)/.38));
    transmitted=mix(side,transmitted,rearMask);
    day=mix(vec3(.25,.43,.48)*wallLight*sun+day*bounce,day,rearMask);
    refl+=silver*(1.-rearMask)*(.010+.015*grain+.41*gauss((joint-.535)/.017)+.17*weld)*(.88+.33*facing.y);
    float seam=wallD+.01*dot(b.xy,normal);
    float shell=.004+.16*gauss((seam+.033)/.009)+2.36*gauss((seam+.016)/.004)
      +.76*gauss((seam-.001)/.005)+.31*gauss((seam-.023)/.009);
    float edgePad=gauss((seam+.035)/.021);
    vec3 edgeTint=vec3(.55,.84,.86)*(.84+.16*axis.y);
    transmitted=mix(transmitted,edgeTint*shell,rim*.94);
    day=mix(day,edgeTint*(.16+shell*.36)*sun,rim*.952);
    float fleck=gauss((d-.013+.002*micro.w)/.0027);
    float dist=abs(a.z*.55+b.z);
    refl+=vec3(1.52,1.71,1.82)*fleck*sat((dist-.18)*6.)*edgePad;
    refl+=vec3(.038,.052,.062)*(1.-rearMask)*shade*(1.-fissure);
    float inn=lipD+.014*b.z+.012*dot(I.xy,axis);
    float stripe=.36*gauss((inn-.023)/.003)+1.93*gauss((inn-.045)/.002);
    transmitted+=stripe*edgeTint;
    refl+=silver*(.045*stripe+.48*gauss((lipD-.034-.019*dot(I.xy,axis))/.002)*sat(.38+a.z*2.+.23*axis.y));
    refl+=silver*rim*(.004+.012*grain+.65*gauss((seam-.006)/.003)*sat(.46+2.3*b.z));
    refl+=vec3(.84,.95,1.)*(.49*gauss((d-.007+.001*micro.w)/.0025)+.18*gauss((d-.022+.009*b.z)/.0025))*sat(.36+2.4*a.z+.4*axis.y);
    refl*=1.-.60*gauss((seam+.009)/.003);
    float occlusion=(1.-.93*gauss((seam+.023)/.005))*(1.-.91*gauss((d-.016)/.0045));
    float reflectedEdge=lipD+.014*micro.z+.024*dot(axis,I.xy);
    float line1=gauss((reflectedEdge-.041)/.0032);
    float line2=gauss((lipD-.072+.022*b.z)/.0026);
    float sideFade=1.-smoothstep(.021,.087,d);
    float shine=sat(.63+2.*b.z+.27*normal.y);
    refl+=silver*(2.3*line1+.64*line2)*shine*shine;
    float fold=lipD+.045*dot(axis,I.xy)+.009*dot(normal,b.xy);
    float chamfer=gauss((fold-.032)/.0021)+.39*gauss((fold-.027)/.0055);
    transmitted+=.55*chamfer;
    float glint=sat(.13+axis.y*.36-axis.x*.47+3.5*micro.z);
    refl+=vec3(2.7,2.75,2.8)*chamfer*glint;
    float cut=1.-.89*gauss((lipD-.052+.025*dot(I.xy,axis))/.0055);
    transmitted*=cut;
    refl*=cut;
    float sky=gauss((R.y-.425)/.067)*gauss((R.x-.068)/.36);
    refl+=vec3(1.,.97,.88)*sky*sideFade;
    transmitted+=line2*.83*shine;
    occlusion*=1.-.89*gauss((lipD-.030)/.005);
    
    refl*=occlusion*(1.-.78*gauss((inn-.039)/.004));
    transmitted*=occlusion*(1.-.68*F)*(1.-.66*tir);
    // Sub-millimeter trapped gas and fine defects around the fused perimeter.
    vec2 loc=(world+vec2(.51,0.))*10.;
    vec2 ix=floor(loc);
    vec2 mid=vec2(hash(ix+.4),hash(ix.yx+7.48));
    vec2 delta=fract(loc)-.29-.42*mid;
    float dust=gauss((length(delta)-.015-.056*pow(mid.y,6.))/.018)*smoothstep(.83,.99,mid.x);
    refl+=dust*sat(.45+delta.y*23.)*silver;
    transmitted*=1.-.8*dust;
    transmitted*=1.+rim*((grain-.5)*.24+.34*a.w);
    vec3 col=refl*gloss+day+vec3(.0014,.002,.0035);
    float passLight=.009+.037*rim+.039*(1.-rearMask);
    float mask=smoothstep(-px*.56,px*.56,d);
    save(mix(mortar,col,mask),mix(vec3(spill),transmitted,mask),mix(spill,passLight,mask));
}
