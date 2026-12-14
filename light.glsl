uniform sampler2D lamps,base,factor;
uniform vec2 grid, span;
uniform mat3 viewToWall;
uniform float depth;
varying vec2 vUv;
vec3 lightAt(vec2 id){return texture2D(lamps,(id+.5)/grid).rgb;}
uniform float bloom;
vec3 film(vec3 x){
    return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
}
uniform float gloss;
uniform vec3 musicLight,aim;
uniform sampler2D surfaceRay;
float gauss(float x){return exp2(-x*x);}
// A strip light with a broad diffuser and a narrow bright core. Evaluate
// along the front reflection so ripples and rolled rims bend the image.
vec3 musicGlint(vec2 direction){
    vec2 d=direction-musicLight.xy;
    float axis=d.x+.23*d.y;
    float strip=(.82*gauss(axis/.015)+.13*gauss(axis/.063))*gauss(d.y/.155);
    float rim=.56*gauss((axis-.054)/.008)*gauss((d.y-.035)/.085);
    return vec3(.83,.93,1.)*(strip+rim);
}
#ifdef LIGHTWEIGHT
uniform vec2 eye;
uniform sampler2D courtyard;
float sat(float x){return clamp(x,0.,1.);}
float strip(float x,float w,float blur){return 1.-smoothstep(w-blur,w+blur,abs(x));}
vec3 highlights(vec2 R){
    vec3 spec=vec3(0.);
    float spot=gauss((R.x-.364-.077*R.y)/.013)*gauss((R.y-.14)/.19);
    spec+=vec3(.87,.91,1.)*(spot*.39+gauss((R.x-.275-.077*R.y)/.048)*gauss((R.y-.12)/.12)*.11);
    spec+=vec3(.85,.93,1.)*gauss((R.y-.42-.035*R.x)/.009)*gauss((R.x+.16)/.14)*1.26;
    spec+=vec3(.76,.9,1.)*gauss((R.x+.41+.06*R.y)/.007)*gauss((R.y-.02)/.14)*.78;
    // A bank of tall industrial windows in the specular lobe
    vec2 win=R.xy+vec2(.34,-.073);
    win.x+=win.y*.082;
    float panes=strip(win.x,.115,.011)*strip(win.y,.24,.009);
    vec2 frame=abs(fract(win*vec2(13.,7.)+.48)-.5);
    float sash=smoothstep(.385,.48,max(frame.x,frame.y));
    float glare=panes*(1.-.87*sash)*sat(.16+1.68*win.y);
    glare+=.65*gauss((win.x-.102)/.011)*strip(win.y-.12,.125,.02);
    spec+=vec3(.64,.79,1.)*(.165*glare+.007*panes);
    return spec;
}
#endif
void main(){
   vec2 view=(vUv-.5)*span;
   vec3 plane=viewToWall*vec3(view,1.);
   vec2 cell=plane.xy/plane.z+.5*grid;
   vec2 id=floor(cell);
   vec2 p=fract(cell)-.5;
   vec3 L=lightAt(id);
   vec3 a=lightAt(id+vec2(0,sign(p.y)));
   vec3 b=lightAt(id+vec2(sign(p.x),0));
   vec3 neighbor=mix(a,b,smoothstep(-.12,.12,abs(p.x)-abs(p.y)));
   vec4 bg=texture2D(base,vUv);
   vec2 rayUv=vUv;
   vec4 ray=texture2D(surfaceRay,vUv);
   vec2 reflected=ray.rg*2.-1.;
#ifdef LIGHTWEIGHT
   reflected-=eye/depth;
   rayUv+=ray.b*eye/depth*.19/span;
#endif
   vec3 t=texture2D(factor,rayUv).rgb;
   vec3 c=4.*bg.rgb*bg.rgb+L*t*t/.1225+neighbor*bg.a/6.*smoothstep(.08,.34,max(abs(p.x),abs(p.y)));
#ifdef LIGHTWEIGHT
   vec3 dir=normalize(vec3(reflected+(cell-.5*grid)*.024,sqrt(max(.01,1.-dot(reflected,reflected)))));
   vec2 at=vec2(atan(dir.x,dir.z)*.15915494+.614,.5+asin(clamp(dir.y,-1.,1.))*.31830989);
   vec3 hdr=(exp2(textureLod(courtyard,at,1.).rgb*14.)-1.)/24.;
   c+=gloss*ray.b*.01974*min(vec3(49.),hdr);
   c+=gloss*.24*ray.a*highlights(reflected);
#endif
   if(musicLight.z>.001){
      vec2 direction=reflected-aim.xy+(cell-.5*grid)*.016;
      c+=gloss*musicLight.z*ray.a*musicGlint(direction);
   }
   c+=(a*abs(p.y)+b*abs(p.x))*.023;
   vec2 w=smoothstep(vec2(.1),vec2(.58),abs(p))*.46;
   vec3 haze=mix(mix(L,a,w.y),b,w.x);
   vec3 glow=(.049+.89*exp2(-dot(p,p)*12.))*haze+vec3(.011);
   c+=bloom*glow;
   vec2 v=vUv-.5;
   c*=1.-1.36*dot(v,v);
   c=pow(film(c),vec3(.4545));
   c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.027;
   gl_FragColor=vec4(c,1.);
}
