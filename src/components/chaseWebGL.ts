import hullVertex from './chase.vert?raw';
import hullFragment from './chase.frag?raw';
import { EYE, passedCamera, type View, type Vec3, type Pose } from './chaseCamera';
import { makeProgram } from './program';

const haloVertex = `#version 300 es
precision highp float;
uniform mat3 attitude;
uniform vec3 relative;
uniform float radius;
uniform vec4 view;
out float across, brightness;
void main() {
  float angle=(float(gl_VertexID/2)/32.-1.)*1.105;
  across=float(gl_VertexID%2)*2.-1.;
  vec3 dir=attitude*vec3(sin(angle),0.,cos(angle));
  vec3 p=relative+radius*(dir*1.081+attitude[1]*.314*across);
  brightness=smoothstep(.01,.84,dot(normalize(-p),dir))*(1.-smoothstep(.98,1.105,abs(angle)));
  float d=-p.z;
  gl_Position=vec4(p.xy*view.zw+view.xy*d,1.0014*d-.140098,d);
}`;
const haloFragment = `#version 300 es
precision highp float;
uniform float thrust;
in float across, brightness;
out vec4 color;
void main() {
  float halo=brightness*(1.-smoothstep(.0,1.,abs(across)));
  color=vec4(vec3(.04,.39,1.)*halo*halo*(.23+.66*thrust),0.);
}`;

function attitude([yaw,pitch,bank]: Vec3) {
  const c=Math.cos(yaw), s=Math.sin(yaw);
  const u=Math.cos(pitch), v=Math.sin(pitch);
  const a=Math.cos(bank), b=Math.sin(bank);
  return [
    c*a-s*v*b, u*b, s*a+c*v*b,
    -c*b-s*v*a, u*a, -s*b+c*v*a,
    -s*u, -v, c*u,
  ];
}

function makeGrain(gl: WebGL2RenderingContext) {
  const texture=gl.createTexture();
  const size=512, noise=new Uint8Array(size*size*4);
  let seed=7819;
  function random() {
    seed=Math.imul(1664525,seed)+1013904223|0;
    return seed>>>24;
  }
  for(let i=0;i<noise.length;i++) noise[i]=random();
  // Scratched metal and mottled oxide. The same tile is read at two scales.
  for (let i=0;i<5200;i++) {
    const start=(random()*256+random())*4;
    const length=random()>>4;
    const dir=i%3===0 ? 4 : size*4;
    const value=random();
    for(let j=0;j<length;j++)noise[(start+j*dir+1)%noise.length]=value;
  }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,noise);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  return texture;
}

export function createChase(gl: WebGL2RenderingContext, mesh: Float32Array) {
  const hull=makeProgram(gl,hullVertex,hullFragment);
  const glow=makeProgram(gl,haloVertex,haloFragment);
  const shadow=makeProgram(gl,hullVertex,`#version 300 es
    precision highp float;
    void main() {}`);
  const buffer=gl.createBuffer(), vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2,1,gl.FLOAT,false,28,24);
  gl.bindVertexArray(null);
  const grain=makeGrain(gl);
  const lightMap=gl.createTexture();
  const target=gl.createFramebuffer();
  const size=1024;
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,lightMap);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,lightMap,0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.useProgram(hull.program);
  gl.uniform1i(hull.at('grain'),0);
  gl.uniform1i(hull.at('atlas'),1);
  gl.useProgram(shadow.program);
  gl.uniform1i(shadow.at('shadowPass'),1);
  return {
    draw(pose: Pose, view: View, light: boolean) {
      if (passedCamera(pose)) return;
      const rot=attitude(pose.angles);
      const [x,y,z]=pose.position;
      const s=-.58+.27*pose.proximity, t=.74, w=Math.sqrt(1-s*s-t*t);
      const length=Math.hypot(s,w), a=w/length, b=-s/length;
      function place(shader: typeof hull) {
        gl.useProgram(shader.program);
        gl.uniformMatrix3fv(shader.at('attitude'),false,rot);
        gl.uniform4fv(shader.at('view'),view);
        gl.uniform3f(shader.at('relative'),x,y,z-EYE);
        gl.uniform1f(shader.at('radius'),pose.scale);
        gl.uniform1f(shader.at('thrust'),pose.thrust);
      }
      // Orthographic key-light pass in hull space. Recesses cast shadows even
      // in extreme close-ups without depending on the full viewport size.
      const sunView=[a,b*t,-s, 0,length,-t, b,-a*t,-w];
      gl.bindVertexArray(vao);
      gl.enable(gl.CULL_FACE);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.viewport(0,0,size,size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadow.program);
      gl.uniformMatrix3fv(shadow.at('attitude'),false,rot);
      gl.uniformMatrix3fv(shadow.at('sunView'),false,sunView);
      gl.drawArrays(gl.TRIANGLES,0,mesh.length/7);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      place(hull);
      gl.uniformMatrix3fv(hull.at('sunView'),false,sunView);
      gl.uniform3f(hull.at('sun'),s,t,w);
      gl.uniform1f(hull.at('lightMode'),light?1:0);
      gl.uniform1f(hull.at('proximity'),pose.proximity);
      gl.drawArrays(gl.TRIANGLES,0,mesh.length/7);
      gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(null);
      if (rot[8] <= -.45) return;
      place(glow);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,130);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    },
    dispose() {
      gl.deleteTexture(grain);
      gl.deleteTexture(lightMap);
      gl.deleteFramebuffer(target);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(hull.program);
      gl.deleteProgram(shadow.program);
      gl.deleteProgram(glow.program);
    },
  };
}
