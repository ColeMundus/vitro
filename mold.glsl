// Height & slope of hot glass pressed between uneven dies, in units of one block
varying vec2 vUv;
float rand(vec2 p) {
    vec3 a = fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    a += dot(a, a.yzx+33.33);
    return fract((a.x+a.y)*a.z)*2.-1.;
}
float noise(vec2 p){
    vec2 f=fract(p), i=floor(p);
    f=f*f*f*(10.+f*(6.*f-15.));
    return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),
        mix(rand(i+vec2(0,1)),rand(i+vec2(1)),f.x), f.y);
}
vec2 heightAt(vec2 p){
    vec2 q=p+ .049*vec2(noise(p*2.),noise(p*2.1+7.))+.005*vec2(noise(p*5.2+8.),noise(p*5.4+17.));
    float w=dot(q,vec2(-5.6,18.1))+1.75*sin(11.*q.x+2.8*q.y)+.4*sin(16.*q.x);
    float v=dot(q,vec2(15.,7.))+1.7*sin(q.y*11.-q.x*3.);
    float n=sin(w)+.18*sin(w*2.+1.)+.51*cos(v)+.25*sin(dot(q,vec2(21.,-9.)))+.25*noise(p*6.);
    float h=.012*n+.0012*noise(q*10.)+.00038*noise(p*20.)+.00014*noise(p*42.)+.000078*noise(p*86.);
    return vec2(h,noise(p*26.));
}
void main(){
    vec2 p=vUv*4.;
    vec2 h=heightAt(p);
    gl_FragColor=vec4(vec2(dFdx(h.x),dFdy(h.x))*512.*.51+.5,h.x*10.+.5,h.y*.5+.5);
}