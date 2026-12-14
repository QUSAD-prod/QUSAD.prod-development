import vertexSource from './ribbon.vert?raw';
import fragmentSource from './ribbon.frag?raw';
import { galleryView, jumpFrame, passedCamera, type JumpFrame } from './chaseCamera';
import { createChase } from './chaseWebGL';
import { createSky } from './chaseSky';
import { makeChaseHull } from './chaseHull';
import { makeProgram } from './program';

export function animateRibbon(canvas: HTMLCanvasElement) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true});
  if (!gl || gl.isContextLost()) return;
  const ribbon=makeProgram(gl,vertexSource,fragmentSource);
  const segments=320, sides=48;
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
  let aspect=1, galleryHeight=1;
  const content=canvas.closest('.hero')?.querySelector<HTMLElement>('.hero__inner');

  function move(event: PointerEvent) {
    targetX=(event.clientX/window.innerWidth-.5)*.44;
    targetY=(event.clientY/window.innerHeight-.5)*.4;
  }

  // One depth buffer, projection and time sample for both pieces of geometry.
  // No DOM reordering and no photo plates on the far stretch.
  const render=() => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (flight) sky?.draw(flight,flightTime);
    const reveal=flight?.reveal ?? 1;
    if (reveal>0) {
      gl.useProgram(ribbon.program);
      gl.uniform1f(ribbon.at('time'),flight?.time ?? elapsed);
      gl.uniform2f(ribbon.at('pointer'),x+scrollTurn*.42,y-scrollTurn*.26);
      gl.uniform4fv(ribbon.at('view'),flight?.view ?? galleryView(aspect));
      gl.uniform1f(ribbon.at('retreat'),flight?.ribbonZ ?? 0);
      gl.uniform1f(ribbon.at('stage'),flight?1-flight.settle:0);
      gl.uniform1f(ribbon.at('orbit'),flight?.orbit ?? 0);
      gl.uniform3fv(ribbon.at('ship'),flight?.pose.position ?? [0,0,0]);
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
    const density=flight
      ? Math.min(Math.max(1.35,devicePixelRatio),w<=740?2.6:2,Math.sqrt(3550000/(w*h)))
      : Math.min(devicePixelRatio,1.6,Math.sqrt(2300000/(w*h)));
    const width=Math.round(w*density), height=Math.round(h*density);
    aspect=w/h;
    // During the mobile landing, the canvas stays at flight resolution while
    // the hero reveals the next section. The lens meets the idle crop exactly.
    galleryHeight=flight && content ? Math.min(1,content.clientHeight/h) : 1;
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
      gl.viewport(0,0,width,height);
    }
    if (flight) flight=jumpFrame(flightTime,aspect,galleryHeight);
  };

  const tick=(now:number) => {
    frame=requestAnimationFrame(tick);
    if (now-previous<1000/45) return;
    const delta=Math.min((now-previous)/1000,.06);
    previous=now;
    elapsed+=delta;
    const follow=1-Math.exp(-delta*4);
    const progress=Math.min(1,Math.max(0,window.scrollY/window.innerHeight));
    scrollTurn+=(progress-scrollTurn)*(1-Math.exp(-delta*9));
    x+=(targetX-x)*follow;
    y+=(targetY-y)*follow;
    render();
  };

  const updatePlayback=() => {
    cancelAnimationFrame(frame);
    if (!disposed && visible && !flight && !document.hidden) frame=requestAnimationFrame(tick);
  };
  const theme=new MutationObserver(()=>{light=document.documentElement.dataset.theme==='light';});
  const visibility=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    updatePlayback();
  });
  const size=new ResizeObserver(()=> {
    resize();
    if(flight || canvas.hasAttribute('data-ready')) render();
  });
  theme.observe(document.documentElement,{attributeFilter:['data-theme']});
  size.observe(canvas);
  visibility.observe(canvas);
  window.addEventListener('pointermove',move,{passive:true});
  document.addEventListener('visibilitychange',updatePlayback);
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
    land() {
      release();
      if (disposed || gl.isContextLost()) return;
      previous=elapsed=0;
      resize();
      render();
      updatePlayback();
    },
    dispose() {
      disposed=true;
      release();
      theme.disconnect();
      size.disconnect();
      visibility.disconnect();
      window.removeEventListener('pointermove',move);
      document.removeEventListener('visibilitychange',updatePlayback);
      cancelAnimationFrame(frame);
      canvas.removeAttribute('data-ready');
      gl.useProgram(null);
      gl.deleteProgram(ribbon.program);
    },
  };
}
export type Ribbon = NonNullable<ReturnType<typeof animateRibbon>>;
