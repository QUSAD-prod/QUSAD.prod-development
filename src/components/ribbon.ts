import vertexSource from './ribbon.vert?raw';
import fragmentSource from './ribbon.frag?raw';
import { JUMP_DURATION, galleryView, jumpFrame, passedCamera, type JumpFrame } from './chaseCamera';
import { createChase } from './chaseWebGL';
import { createSky } from './chaseSky';
import { makeChaseHull } from './chaseHull';
import { makeProgram } from './program';

export function animateRibbon(canvas: HTMLCanvasElement) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true});
  if (!gl || gl.isContextLost()) return;
  const ribbon=makeProgram(gl,vertexSource,fragmentSource);
  const compact = window.matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;
  const segments=compact ? 224 : 320, sides=compact ? 36 : 48;
  const origin = new Float32Array(3);
  gl.useProgram(ribbon.program);
  gl.uniform1i(ribbon.at('segments'),segments);
  gl.uniform1i(ribbon.at('sides'),sides);
  gl.clearColor(0,0,0,0);
  gl.enable(gl.DEPTH_TEST);

  let frame=0, previous=0, elapsed=0, visible=false, disposed=false;
  let x=0, y=0, scrollTurn=0, targetX=0, targetY=0;
  let light=document.documentElement.dataset.theme==='light';
  let ship: ReturnType<typeof createChase> | undefined;
  let sky: ReturnType<typeof createSky> | undefined;
  let flight: JumpFrame | undefined;
  let flightTime=0;
  let aspect=1, galleryHeight=1, cssHeight=1;
  let idleView=galleryView(aspect);
  const content=canvas.closest('.hero')?.querySelector<HTMLElement>('.hero__inner');

  function move(event: PointerEvent) {
    targetX=(event.clientX/window.innerWidth-.5)*.44;
    targetY=(event.clientY/window.innerHeight-.5)*.4;
  }

  // One depth buffer, projection and time sample for both pieces of geometry.
  // No DOM reordering and no photo plates on the far stretch.
  const render=() => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (flight) sky?.draw(flight,flightTime,cssHeight);
    const reveal=flight?.reveal ?? 1;
    if (reveal>0) {
      gl.useProgram(ribbon.program);
      gl.uniform1f(ribbon.at('time'),flight?.time ?? elapsed);
      gl.uniform2f(ribbon.at('pointer'),x+scrollTurn*.42,y-scrollTurn*.26);
      gl.uniform4fv(ribbon.at('view'),flight?.view ?? idleView);
      gl.uniform1f(ribbon.at('retreat'),flight?.ribbonZ ?? 0);
      gl.uniform1f(ribbon.at('stage'),flight?1-flight.settle:0);
      gl.uniform1f(ribbon.at('orbit'),flight?.orbit ?? 0);
      gl.uniform3fv(ribbon.at('ship'),flight?.pose.position ?? origin);
      gl.uniform1i(ribbon.at('lightMode'),light?1:0);
      gl.uniform1f(ribbon.at('reveal'),reveal);
      if (reveal<1) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP,0,segments*2*(sides+1));
      gl.disable(gl.BLEND);
    }
    if (flight && !passedCamera(flight.pose)) ship?.draw(flight.pose,flight.view,light);
    if (!canvas.hasAttribute('data-ready')) canvas.setAttribute('data-ready','');
  };

  const resize=() => {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    // Keep the drawing buffer stable across the flight/idle handoff.
    const density=Math.min(devicePixelRatio,compact?1.5:1.6,Math.sqrt((compact?1100000:2000000)/(w*h)));
    cssHeight=h;
    const width=Math.round(w*density), height=Math.round(h*density);
    aspect=w/h;
    // During the mobile landing, the canvas stays at flight resolution while
    // the hero reveals the next section. The lens meets the idle crop exactly.
    galleryHeight=content ? Math.min(1,content.clientHeight/h) : 1;
    idleView=galleryView(aspect,galleryHeight);
    if (canvas.width!==width || canvas.height!==height) {
      if (canvas.width!==width) canvas.width=width;
      if (canvas.height!==height) canvas.height=height;
      gl.viewport(0,0,width,height);
    }
    if (flight) flight=jumpFrame(flightTime,aspect,galleryHeight);
  };

  const tick=(now:number) => {
    frame=requestAnimationFrame(tick);
    const delta=previous ? Math.min((now-previous)/1000,.05) : 0;
    previous=now;
    elapsed+=delta;
    const follow=1-Math.exp(-delta*4);
    const progress=Math.min(1,Math.max(0,window.scrollY/window.innerHeight));
    scrollTurn+=(progress-scrollTurn)*(1-Math.exp(-delta*9));
    x+=(targetX-x)*follow;
    y+=(targetY-y)*follow;
    render();
  };

  const updatePlayback=(timestamp=0) => {
    cancelAnimationFrame(frame);
    previous=timestamp;
    if (!disposed && visible && !flight && !document.hidden) frame=requestAnimationFrame(tick);
  };
  const onVisibilityChange=() => updatePlayback();
  const theme=new MutationObserver(()=>{light=document.documentElement.dataset.theme==='light';});
  const visibility=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    updatePlayback();
  });
  const size=new ResizeObserver(()=> {
    const width=canvas.width, height=canvas.height;
    resize();
    if (visible && !document.hidden && (width!==canvas.width || height!==canvas.height)) render();
  });
  theme.observe(document.documentElement,{attributeFilter:['data-theme']});
  size.observe(canvas);
  if (content) size.observe(content);
  visibility.observe(canvas);
  window.addEventListener('pointermove',move,{passive:true});
  document.addEventListener('visibilitychange',onVisibilityChange);
  const release=() => {
    sky?.dispose();
    ship?.dispose();
    sky=ship=flight=undefined;
    canvas.removeAttribute('data-model-ready');
  };

  return {
    launch() {
      if (disposed || gl.isContextLost()) return false;
      sky=createSky(gl);
      ship=createChase(gl,makeChaseHull());
      flightTime=0;
      x=y=scrollTurn=0;
      flight=jumpFrame(0,aspect);
      updatePlayback();
      resize();
      render();
      canvas.setAttribute('data-model-ready','');
      return true;
    },
    draw(ms:number) {
      if (!flight || disposed || gl.isContextLost()) return null;
      flightTime=ms;
      flight=jumpFrame(ms,aspect,galleryHeight);
      render();
      return flight.phase;
    },
    land(timestamp=0) {
      release();
      if (disposed || gl.isContextLost()) return;
      elapsed=timestamp ? jumpFrame(JUMP_DURATION,aspect).time : 0;
      if (!timestamp) resize();
      render();
      updatePlayback(timestamp);
    },
    dispose() {
      disposed=true;
      release();
      theme.disconnect();
      size.disconnect();
      visibility.disconnect();
      window.removeEventListener('pointermove',move);
      document.removeEventListener('visibilitychange',onVisibilityChange);
      cancelAnimationFrame(frame);
      canvas.removeAttribute('data-ready');
      gl.useProgram(null);
      gl.deleteProgram(ribbon.program);
    },
  };
}
export type Ribbon = NonNullable<ReturnType<typeof animateRibbon>>;
