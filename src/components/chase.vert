#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float finish;
uniform mat3 attitude;
uniform mat3 sunView;
uniform vec3 relative;
uniform float radius;
uniform vec4 view;
uniform bool shadowPass;
out vec3 local, N, eye, shadow;
flat out float alloy;

void main(){
  vec3 p=attitude*point;
  vec3 s=sunView*p*.55;
  if (shadowPass) {
    gl_Position=vec4(s,1.);
    return;
  }
  shadow=.5+.5*s;
  vec3 v=relative+p*radius;
  local=point;
  N=attitude*normal;
  eye=-v;
  alloy=finish;
  float d=-v.z;
  gl_Position=vec4(v.xy*view.zw+view.xy*d,1.0014*d-.140098,d);
}
