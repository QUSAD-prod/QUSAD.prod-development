#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 local, N, eye, shadow;
flat in float alloy;
uniform float thrust, proximity, lightMode;
uniform vec3 sun;
uniform sampler2D grain;
uniform sampler2DShadow atlas;
out vec4 color;

float belt(float x, float softness) {
  return 1.0-smoothstep(.0,softness,abs(x));
}
float surfaceShadow(vec3 q) {
  vec2 s=vec2(.00069,.00027);
  return .25*(texture(atlas,q+vec3(s,0))+texture(atlas,q-vec3(s,0))+
    texture(atlas,q+vec3(-s.y,s.x,0))+texture(atlas,q+vec3(s.y,-s.x,0)));
}
void main(){
  int m=int(alloy);
  if (m==8) {
    vec2 uv=vec2(atan(local.x,local.z)*23.,local.y*87.);
    vec2 cell=abs(fract(uv+.5)-.5);
    vec2 resolution=fwidth(uv);
    float ribs=belt(cell.x,.049)*(1.-smoothstep(.29,.9,resolution.x));
    float filaments=belt(cell.y,.17)*(1.-smoothstep(.29,.9,resolution.y));
    float intensity=1.-smoothstep(.008,.055,abs(local.y));
    vec3 ion=mix(vec3(.055,.46,.99),vec3(.86,1.04,1.18),.19+.33*thrust+.48*intensity);
    color=vec4(ion*(1.-ribs*.38-filaments*.12)*(.82+.18*thrust),1.);
    return;
  }
  if(m>=9) {
    color=vec4(m==9 ? vec3(.91,.99,1.) : m==10 ? vec3(1.,.243,.092) : vec3(1.,.59,.18),1.);
    return;
  }
  vec3 n=normalize(N), v=normalize(eye);
  vec2 st=vec2(local.x+local.y*.46,local.z-local.y*.83);
  vec4 surface=texture(grain,st*.91);
  vec4 micro=texture(grain,st*3.23);
  float dotEye=max(0.,dot(v,n));
  float fres=pow(1.-dotEye,3.);
  vec3 r=reflect(-v,normalize(n+.065*(micro.xyz-.5)));
  float l=max(0.,dot(n,sun));
  float visible=surfaceShadow(shadow-vec3(0.,0.,.00072+.0014*(1.-l)));
  float lift=.05+max(n.y,0.)*.096;
  float direct=l*visible;
  float bounce=max(0.,dot(n,vec3(.67,-.32,.66)));
  float edge=max(0.,dot(n,vec3(.67,.32,-.67)));
  float highlight=pow(max(dot(r,sun),0.),56.)*visible;
  float strip=belt(dot(r,vec3(.52,.83,.19))-.35,.13);
  float cold=belt(dot(r,vec3(.55,-.29,.79))-.61,.046);
  vec3 albedo=vec3(.62,.608,.55);
  if(m==1)albedo=vec3(.127,.137,.15);
  if(m==2)albedo=vec3(.029,.031,.038);
  if(m==3)albedo=vec3(.34,.35,.355);
  if(m==5)albedo=vec3(.40,.11,.082);
  if(m==6)albedo=vec3(.48,.34,.19);
  if(m==7)albedo=vec3(.043,.083,.112);
  // Mipmapped grains vary the specular lobe and the weathered top coat.
  vec4 stain=texture(grain,st*.071);
  float wear=.74+.235*surface.z+.12*micro.y-.151*surface.x;
  wear*=.90+.15*stain.b+.08*texture(grain,st*.026).g;
  float dust=.61+.57*fract(alloy)+.21*surface.w;
  float panels=.89+.16*surface.y+.075*micro.x;
  // Irregular service-panel seams are filtered out beyond the close pass.
  vec2 grid=vec2(local.x,local.z)*vec2(8.,11.);
  vec2 pitch=fwidth(grid);
  vec2 lines=(1.-smoothstep(vec2(.01),vec2(.014)+pitch,abs(fract(grid+.5)-.5)));
  float seam=max(lines.x,lines.y)*(1.-smoothstep(.04,.22,max(pitch.x,pitch.y)));
  if (abs(local.x)<.67 && local.z<-.82 && m!=7)
    panels*=1.-seam*.37;
  albedo*=dust*wear*panels;
  vec3 blue=vec3(.24,.52,1.);
  vec3 key=vec3(1.04,1.01,.966)*direct*1.1;
  vec3 fill=vec3(.45,.63,.99)*(lift+.11*lightMode+.18*bounce);
  vec3 rim=vec3(.46,.67,1.)*edge*(.42+.56*fres);
  vec3 chrome=vec3(.66,.69,1.)*proximity*(.2+.22*n.x+.22*strip);
  vec3 rgb=albedo*(key+fill+rim+chrome);
  float spec=(m==2?.08:m==1?.36:m==7?1.72:m==3?1.:.55);
  rgb+=spec*(vec3(.95,.95,1.)*1.18*highlight+
    vec3(.38,.57,.95)*(strip*.47+.43*cold+fres*.33)*(.45+.55*visible));
  float back=smoothstep(.41,1.08,local.z)*smoothstep(.68,1.05,length(local.xz));
  rgb+=blue*back*thrust*(.14+.5*max(0.,n.z));
  if (m==7) rgb+=vec3(.035,.13,.26)*smoothstep(.3,1.,r.y);
  color=vec4(pow(max(rgb/(1.+rgb*.34),0.),vec3(.59)),1.);
}
