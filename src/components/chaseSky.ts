import type { JumpFrame } from './chaseCamera';
import { makeProgram } from './program';

const backdrop = `#version 300 es
precision highp float;
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.);
  gl_Position=vec4(uv,1.,1.);
}`;
const atmosphere = `#version 300 es
precision highp float;
in vec2 uv;
uniform vec2 center;
uniform float aspect, speed, sky, arrival, flash;
out vec4 color;
void main(){
  vec2 ray=(uv-center)*vec2(aspect,1.);
  float r=length(ray);
  float mist=1./(1.+r*r*2.7);
  float overdrive=speed*speed;
  float belt=1./(1.+7.*abs(ray.y-.28*ray.x+.085));
  vec3 deep=vec3(.006,.011,.034)+mist*vec3(.023,.064,.132)+belt*vec3(.029,.034,.075);
  deep+=vec3(.038,.109,.27)*overdrive*mist;
  deep+=vec3(.066,.22,.40)*flash*mist;
  deep=mix(deep,vec3(.006,.011,.034)+mist*vec3(.028,.043,.075),arrival);
  color=vec4(deep*sky,sky);
}`;

// Each instance follows a fixed ray. Integrate the acceleration so that
// slowing down contracts the shutter streaks without rewinding the stars.
const stars = `#version 300 es
precision highp float;
uniform vec2 center;
uniform float aspect, speed, sky, travel, pan, pixel, arrival;
out vec2 uv;
out vec3 tone;
out float energy, stretch;
float random(uint value) {
  value^=value>>16;value*=0x7feb352du;value^=value>>15;
  value*=0x846ca68bu;value^=value>>16;
  return float(value)/4294967296.;
}
void main(){
  uint i=uint(gl_InstanceID)*5u+1u;
  float a=random(i)*6.2831853;
  vec2 dir=vec2(cos(a),sin(a));
  vec2 normal=vec2(-dir.y,dir.x);
  float offset=.023+random(i+1u)*1.51;
  float hot=random(i+3u);
  float layer=random(i+4u);
  float progress=fract(random(i+2u)+travel*(.23+.51*layer));
  float z=1.07-progress;
  float head=offset/z;
  float tail=offset/(z+speed*speed*(.15+.88*layer));
  float width=pixel*(.61+hot*1.73+speed*(.54+layer*.87));
  float side=(gl_VertexID%2==0?-1.:1.);
  float end=(gl_VertexID<2?-1.:1.);
  float r=mix(tail-width,head+width,end*.5+.5);
  vec2 p=dir*r+normal*side*width;
  p.x-=pan*(.07+.11*layer);
  p.y+=arrival*.034*layer;
  gl_Position=vec4(center+p/vec2(aspect,1.),1.,1.);
  uv=vec2(side,end);
  stretch=smoothstep(.0,width*6.,head-tail);
  energy=sky*(.075+.68*hot*hot+.105*speed)*smoothstep(.0,.14,progress)*(1.-smoothstep(.86,1.,progress));
  energy*=1.-arrival*.44;
  tone=mix(vec3(.18,.45,1.),vec3(.96,.98,1.),layer);
  if(layer<.14) tone=vec3(.59,.48,.95);
}`;
const streaks = `#version 300 es
precision highp float;
in vec2 uv;
in vec3 tone;
in float energy,stretch;
out vec4 color;
void main(){
  float r=length(uv);
  float star=1.-smoothstep(.18,1.,r);
  float line=(1.-smoothstep(.06,1.,abs(uv.x)))*(.18+.82*smoothstep(-1.,.7,uv.y))*(1.-smoothstep(.85,1.,uv.y));
  float luminance=mix(star,line,stretch)*energy;
  color=vec4(tone*luminance,0.);
}`;

function distance(a: number,b: number,ms: number) {
  const t=Math.min(1,Math.max(0,(ms-a)/(b-a)));
  return (b-a)*t**3*(1-t*.5)+Math.max(0,ms-b);
}
export function createSky(gl: WebGL2RenderingContext) {
  const cloud=makeProgram(gl,backdrop,atmosphere);
  const points=makeProgram(gl,stars,streaks);
  return {
    draw(frame: JumpFrame, ms: number) {
      if (!frame.sky) return;
      const { speed,sky,view,reveal,pose }=frame;
      const aspect=gl.drawingBufferWidth/gl.drawingBufferHeight;
      const travel=ms*.000031+.00192*(distance(300,1210,ms)-distance(2650,3190,ms));
      function align(p: typeof points) {
        gl.useProgram(p.program);
        gl.uniform2f(p.at('center'),view[0]*(1-reveal),view[1]);
        gl.uniform1f(p.at('aspect'),aspect);
        gl.uniform1f(p.at('speed'),speed);
        gl.uniform1f(p.at('sky'),sky);
        gl.uniform1f(p.at('arrival'),reveal);
      }
      gl.disable(gl.DEPTH_TEST);
      align(cloud);
      gl.uniform1f(cloud.at('flash'),Math.exp(-(((ms-2900)/243)**2)));
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      align(points);
      gl.uniform1f(points.at('travel'),travel);
      gl.uniform1f(points.at('pan'),pose.position[0]*reveal);
      gl.uniform1f(points.at('pixel'),2/(gl.canvas as HTMLCanvasElement).clientHeight);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,aspect<1?1480:2100);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
    },
    dispose() {
      gl.deleteProgram(cloud.program);
      gl.deleteProgram(points.program);
    },
  };
}
