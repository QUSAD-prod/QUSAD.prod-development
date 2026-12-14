/** All dimensions are local, in units of hull radius. +Z looks aft, +X starboard. */
type V = [number, number, number];
type XY = [number, number];
type Band = [radius: number, along: number, finish: number];
const Y: V = [0, 1, 0], Z: V = [0, 0, 1];
const tau = 2 * Math.PI;
const add = (a: V, b: V, t = 1): V => [a[0]+t*b[0], a[1]+t*b[1], a[2]+t*b[2]];
const sub = (a: V, b: V) => add(a, b, -1);
const dot = (a: V, b: V) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a: V, b: V): V => [
  a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0],
];
const unit = (a: V): V => {
  const length = Math.hypot(...a) || 1;
  return [a[0]/length, a[1]/length, a[2]/length];
};
const radial = (r: number, angle: number, y: number): V => [r*Math.sin(angle), y, r*Math.cos(angle)];
const average = (points: V[]): V => points.reduce((s, p) => add(s, p, 1/points.length), [0, 0, 0]);
const graphite = 1, dark = 2, steel = 3, ceramic = 4, oxide = 5, ochre = 6, windowGlass = 7;
export const ENGINE_RIM = [1.054, -.058] as const;
const drive = 8, whiteLamp = 9, redLamp = 10, amber = 11;

/**
 * Relieved panels, exposed machinery, glazing and illuminated surfaces share
 * a single interleaved buffer. The worker sends it to the GPU once per flight.
 */
export function makeChaseHull() {
  let vertices = new Float32Array(7 * 180000);
  let cursor = 0;
  let seed = 1729;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function panelFinish() {
    const p = rand();
    return (p < .048 ? oxide : p < .071 ? ochre : p < .23 ? steel : p < .27 ? graphite : ceramic) + rand()*.81;
  }
  function vertex(p: V, n: V, mat: number) {
    if (cursor + 7 > vertices.length) {
      const grown = new Float32Array(vertices.length*2);
      grown.set(vertices);
      vertices = grown;
    }
    vertices[cursor++]=p[0]; vertices[cursor++]=p[1]; vertices[cursor++]=p[2];
    vertices[cursor++]=n[0]; vertices[cursor++]=n[1]; vertices[cursor++]=n[2];
    vertices[cursor++]=mat;
  }
  function face(points: V[], away: V, mat: number, normals?: V[]) {
    const n = unit(cross(sub(points[1], points[0]), sub(points[2], points[0])));
    const flip = dot(n, away) < 0;
    if (flip) { n[0]*=-1; n[1]*=-1; n[2]*=-1; }
    const emit = (i: number) => vertex(points[i], normals?.[i] || n, mat);
    for (let i=2; i<points.length; i++) {
      emit(0); emit(flip ? i : i-1); emit(flip ? i-1 : i);
    }
  }
  function solid(rings: V[][], mat: number, side = mat) {
    const first = rings[0], last = rings[rings.length-1];
    const center = average([average(first), average(last)]);
    face(first, sub(first[0], center), mat);
    face(last, sub(last[0], center), mat);
    for (let i=1; i<rings.length; i++) {
      const a = rings[i-1], b = rings[i];
      for (let j=0; j<a.length; j++) {
        const k = (j+1) % a.length;
        const wall = [a[j], a[k], b[k], b[j]];
        face(wall, sub(average(wall), center), side);
      }
    }
  }
  function box(p: V, x: V, y: V, z: V, mat: number) {
    solid([-1, 1].map(sign => {
      const a = add(p, y, sign);
      return [add(add(a, x), z), add(add(a, x, -1), z), add(add(a, x, -1), z, -1), add(add(a, x), z, -1)];
    }), mat);
  }
  function block(p: V, w: number, h: number, l: number, mat: number) {
    box(p, [w*.5,0,0], [0,h*.5,0], [0,0,l*.5], mat);
  }
  function polarBox(angle: number, radius: number, y: number, w: number, h: number, l: number, mat: number) {
    box(radial(radius, angle, y), radial(w*.5, angle+Math.PI/2, 0), [0,h*.5,0], radial(l*.5,angle,0), mat);
  }
  // Turned surfaces. Equal axial coordinates make annuli, stepped pairs make
  // machined bevels and increasing axial offsets can also describe inset wells.
  function lathe(p: V, axis: V, bands: Band[], count = 20, cap = true, rotate = 0) {
    const a = unit(axis), u = unit(cross(a, Math.abs(a[1])>.93 ? Z : Y)), v = cross(a,u);
    const directions = Array.from({length: count}, (_,i) => {
      const angle = i*tau/count+rotate;
      return add(add([0,0,0],u,Math.cos(angle)),v,Math.sin(angle));
    });
    const rings = bands.map(([r,h]) => directions.map(d => add(add(p,a,h),d,r)));
    if (cap) {
      face(rings[0], sub([0,0,0],a), bands[0][2]);
      face(rings[rings.length-1], a, bands[bands.length-1][2]);
    }
    for (let i=1; i<bands.length; i++) {
      const [r0,h0]=bands[i-1], [r1,h1,m]=bands[i];
      const na=directions.map(d => unit(add(add([0,0,0],a,r0-r1),d,h1-h0)));
      for (let j=0; j<count; j++) {
        const k=(j+1)%count, normals=[na[j],na[k],na[k],na[j]];
        face([rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]],na[j],m,count>=14 ? normals : undefined);
      }
    }
  }
  function pipe(p: V, q: V, r: number, mat: number, sides = 6) {
    lathe(p,sub(q,p),[[r,0,mat],[r,Math.hypot(...sub(q,p)),mat]],sides);
  }
  function plate(shape: XY[], y0: number, y1: number, mat: number, chamfer = .006, side = steel) {
    const center = average(shape.map(([x,z])=>[x,0,z]));
    const loop = (h:number, inset:number) => shape.map(([x,z]):V => {
      const delta = unit([center[0]-x,0,center[2]-z]);
      return add([x,h,z],delta,inset);
    });
    const b = Math.min(chamfer,Math.abs(y1-y0)*.42)*Math.sign(y1-y0);
    solid([loop(y0,0),loop(y1-b,0),loop(y1,Math.abs(b)*1.15)],mat,side);
  }

  // Recessed perimeter with individually sized service modules, cooling pipes,
  // vents and dark gaps. The two conical decks stop short of the engine.
  lathe([0,0,0],Y,[[.18,-.195,steel],[.985,-.074,graphite],[.973,-.05,dark],
    [.958,.05,dark],[.98,.075,graphite],[.18,.195,steel]],112);
  const height = (r: number) => .245 - .16*r;
  for (const s of [-1,1]) {
    const bands = [.157,.342,.556,.742,.875,1.008];
    for (let row=0; row<bands.length-1; row++) {
      const count = [24,32,40,56,72][row];
      const step = tau/count;
      for (let i=0; i<count;) {
        const span = i+1<count && rand()<.25 ? 2 : 1;
        const a = (i+.037)*step, b = (i+span-.037)*step;
        i+=span;
        const outward=row===4;
        const r=bands[row]+.003, R=bands[row+1]-.003+(outward ? (rand()-.5)*.023 : 0);
        const lift=rand()*.011, m=panelFinish();
        const ring=(inset:number,delta:number)=>{
          const A=a+inset/r,B=b-inset/r;
          return [[r+inset,A],[R-inset,A],[R-inset,B],[r+inset,B]].map(([rad,ang])=>
            radial(rad,ang,s*(height(rad)+delta+lift)));
        };
        solid([ring(0,-.038),ring(0,-.0035),ring(.004,0)],m,steel);
        if (rand()>.34) {
          const at = .6*a+.4*b;
          polarBox(at,r+.032,s*(height(r+.032)+lift),.021+rand()*.06,.009,.019,rand()<.23?graphite:m);
        }
        if (rand()<.24) for (let f=0;f<4;f++) {
          polarBox(.34*a+.66*b,R-.024-f*.013,s*(height(R-.024-f*.013)+lift),.047,.008,.006,graphite);
        }
      }
    }
    for (let i=0;i<46;i++) {
      const angle=s*(1.15+(i+.5)*.038);
      polarBox(angle,.981,0,.036,.077,.043,graphite);
      if (rand()>.18) polarBox(angle,.998,(rand()-.5)*.046,.012+rand()*.03,.014+rand()*.032,.028,rand()>.4?steel:ceramic);
      if (i%7===0) polarBox(angle,1.017,.022,.018,.009,.004,i%3===0 ? redLamp : amber);
      if (i%3!==0) polarBox(angle,.994,-.035,.008,.053,.024,steel);
    }
    for (let j=0;j<2;j++) for (let i=0;i<16;i++) {
      const a=s*(1.24+i*.059);
      pipe(radial(1.014,a,-.028+j*.04),radial(1.014,a+s*.059,-.028+j*.04),.007,j?steel:graphite);
    }
  }

  // A continuous wraparound ion chamber set deep between two banks of fins.
  const arc = 1.105;
  const engine: [number, number, number][] = [
    [.905,-.126,graphite],[1.002,-.096,steel],[1.035,-.08,ceramic],[1.052,-.066,graphite],
    [...ENGINE_RIM,steel],[1.048,-.054,dark],[1.049,.052,drive],[1.054,.058,graphite],
    [1.052,.069,steel],[1.033,.082,steel],[1.002,.097,ceramic],[.914,.128,graphite],
  ];
  for (let j=0;j<96;j++) {
    const a=(j/48-1)*arc,b=((j+1)/48-1)*arc;
    for(let i=1;i<engine.length;i++) {
      const [r,h]=engine[i-1], [R,H,m]=engine[i];
      const n=(angle:number)=>unit(radial(H-h,angle,r-R));
      face([radial(r,a,h),radial(r,b,h),radial(R,b,H),radial(R,a,H)],
        n(a),m,[n(a),n(b),n(b),n(a)]);
    }
    if(j%3===0) for(const side of [-1,1]) {
      polarBox(a+.033,1.002,side*.095,.057,.022,.052,rand()>.23?steel:graphite);
      polarBox(a+.033,1.025,side*.084,.027,.013,.052,ceramic);
    }
    if(j%8===0) polarBox(a,1.015,0,.01,.145,.045,graphite);
  }
  for (const sign of [-1,1]) {
    polarBox(sign*arc,1.014,0,.061,.156,.104,graphite);
    for(let j=0;j<4;j++) polarBox(sign*(arc+.008),1.069,-.054+.035*j,.05,.012,.019,steel);
  }

  // Six recessed heat exchangers in staggered rows on the stern.
  for(const [x,z] of [[-.41,.61],[0,.744],[.41,.61],[-.279,.411],[0,.506],[.279,.411]]) {
    const at:V=[x,height(Math.hypot(x,z))+.005,z];
    const n=unit([x*.25,1,z*.25]);
    lathe(at,n,[[.124,-.022,graphite],[.124,.021,graphite],[.113,.028,steel],
      [.094,.028,steel],[.089,.02,graphite],[.088,.01,dark]],32);
    for(let i=-4;i<=4;i++) {
      const dx=i*.018,dz=Math.sqrt(.087**2-dx**2);
      const q=(v:number):V=>[x+dx,at[1]+.017-.25*(x*dx+z*v),z+v];
      pipe(q(-dz),q(dz),.004,graphite,4);
    }
  }
  // The fork is open to the background from the tips to the inset jaw.
  // Deck armour wraps around two deep maintenance pits per mandible.
  for (const sign of [-1,1]) {
    const mirror = (shape:XY[]):XY[] => shape.map(([x,z])=>[x*sign,z]);
    const inside=.142, outside=(z:number)=>.423+.331*(1.682+z);
    const jaw = mirror([[inside,-.59],[.784,-.514],[.779,-.658],[.423,-1.682],[inside,-1.682]]);
    plate(jaw,-.071,.071,dark,.009,graphite);
    for(const s of [-1,1]) {
      const deck = (z:number)=>.098+.061*(1.68+z);
      const cut=(a:number,b:number,c:number,d:number,m:number)=>{
        const points:XY[] = [[a,c],[b,c],[Math.min(b,outside(d)),d],[a,d]];
        plate(mirror(points),s*.063,s*deck(d),m,.008);
      };
      for(let i=0;i<7;i++) {
        const a = -1.7+.15*i, b=a+.142;
        cut(.139,.209,a,b,rand()>.3?ceramic:steel);
        cut(outside(a)-.08,outside(a),a,b,panelFinish());
      }
      for(const [a,b] of [[-1.698,-1.554],[-1.284,-1.152],[-.845,-.59]]) {
        cut(.213,outside(a)-.079,a,b,panelFinish());
        for(let i=0;i<3;i++) block([sign*(.237+i*.024),s*(deck(b)+.002),a+.053],.012,.006,.069,graphite);
      }
      for(const [cx,z,r] of [[.308,-1.417,.096],[.38,-1.0,.124]]) {
        const h=deck(z);
        const at:V=[sign*cx,s*h,z];
        lathe(at,[0,s,0],[[r+.018,-.058,graphite],[r+.018,.002,steel],[r+.013,.01,ceramic],
          [r,.01,ceramic],[r,-.006,steel],[r,-.037,dark]],24);
        for(let j=0;j<9;j++) {
          const angle=j*tau/9;
          block(add(at,radial(.65*r,angle,-s*(.017+.012*rand()))),.04,.012,.024,j%3?steel:graphite);
        }
        for(let j=-1;j<2;j++) pipe([sign*cx-.066,s*(h-.012),z+j*.03],[sign*cx+.066,s*(h-.012),z+j*.03],.007,j?steel:ochre);
        cut(cx+r+.008,outside(z-.079)-.046,z-.098,z+.103,panelFinish());
      }
      for (let i=0;i<10;i++) {
        const z=-1.64+i*.093;
        block([sign*.146,s*.05,z],.037,.032,.063,rand()<.6?graphite:steel);
        const x=outside(z);
        block([sign*(x-.001),s*.045,z],.034,.034,.054,graphite);
        block([sign*(x+.014),s*.031,z+.007],.015,.015,.038,steel);
      }
    }
    const x=.281*sign;
    block([x,0,-1.694],.278,.132,.042,dark);
    for(let i=-4;i<=4;i++) {
      const p=x+i*.018;
      block([p,.004,-1.715],.007,.079,.018,i%3===0 ? steel : graphite);
      if (i%2) block([p,.033,-1.725],.014,.018,.012,steel);
    }
    for (const side of [-1,1]) {
      const px=x+.108*side;
      const r=side===sign?.024:.016;
      block([px,0,-1.718],.057,.087,.023,graphite);
      lathe([px,0,-1.728],[0,0,-1],[[r+.004,0,steel],[r+.004,.008,graphite],
        [r,.013,steel],[r*.68,.013,graphite],[r*.68,.01,dark],[r*.49,.012,side===sign?whiteLamp:redLamp]],16);
      for (const s of [-1,1]) {
        block([px,s*.058,-1.718],.058,.025,.022,steel);
        block([x,s*.059,-1.724],.147,.012,.016,steel);
        pipe([x-.081,s*.046,-1.73],[x+.081,s*.046,-1.73],.004,s===sign ? ceramic : graphite);
      }
    }
    for(const q of [-1,1]) pipe([sign*.139,.026*q,-1.67],[sign*.139,.026*q,-.77],.009,steel);
    pipe([sign*.424,0,-1.68],[sign*.77,0,-.65],.008,steel);

    // Low central docking corridors and stepped octagonal side airlocks.
    for (const s of [-1,1]) {
      const section=(x:number,y:number,w:number):V[]=>[
        [sign*x,0,-w],[sign*x,0,w],[sign*x,s*y,w*.63],[sign*x,s*y,-w*.63]];
      solid([section(.145,.217,.245),section(1.042,.134,.183)],steel,ceramic);
      for(let j=0;j<8;j++) {
        const a=.233+j*.099;
        const level=.24-.09*a;
        block([sign*a,s*level,0],.089,.019,.20+(1-a)*.06,panelFinish());
        if (j%3===1) for(let k=-2;k<=2;k++) block([sign*a,s*(level+.011),k*.029],.061,.005,.018,graphite);
      }
      for (let i=0;i<3;i++) pipe([sign*.285,s*.203,.142+.019*i],[sign*.898,s*.096,.142+.019*i],.008,i===1?graphite:steel);
    }
    lathe([sign*.977,0,0],[sign,0,0],[[.143,0,steel],[.152,.054,steel],[.133,.091,ceramic],
      [.118,.091,graphite],[.111,.084,steel],[.108,.066,dark]],8,true,Math.PI/8);
    lathe([sign*1.04,0,0],[sign,0,0],[[.076,0,graphite],[.073,.012,steel],[.056,.012,graphite],
      [.053,.007,dark]],20);
    for (let i=0;i<6;i++) {
      block([sign*1.052,0,-.048+i*.019],.007,.072,.009,graphite);
    }
  }
  plate([[-.152,-.315],[.152,-.315],[.142,-1.023],[-.142,-1.023]],-.102,.114,graphite);
  for(const s of [-1,1]) {
    for(let i=0;i<7;i++) {
      const z=-.94+i*.1;
      const h=.106+i*.016;
      block([0,s*h,z],.246,.037,.091,panelFinish());
      for(let j=0;j<2;j++) block([j*.149-.074,s*(h+.023),z],.044,.012,.069,j?graphite:steel);
    }
  }
  for(let j=0;j<9;j++) {
    const x=-.104+j*.026;
    block([x,0,-1.03],.016,.096,.018,j%3?graphite:steel);
    block([x,.057,-1.039],.014,.016,.009,steel);
    block([x,-.032,-1.042],.014,.021,.012,j%2?steel:graphite);
  }
  for(let i=0;i<6;i++) {
    const t=(i-2.5)*.028;
    pipe([t,.093,-1.032],[t,.122,-.934],.0045,i===1?ochre:steel);
  }
  for (const side of [-1,1]) {
    pipe([side*.104,.068,-1.046],[side*.024,.068,-1.046],.009,graphite);
    for(let j=0;j<12;j++) {
      const z=-1.638+j*.081;
      const h=.103+.061*(1.68+z);
      const x=side*.154;
      block([x,h,z],.026,.007,.046,j%4===0?graphite:steel);
      block([x,h+.004,z-.005],.016,.005,.009,ceramic);
      block([side*.136,0,z],.012,.031,.029,steel);
    }
  }

  // A glazed, offset cockpit on a cranked pressure tube, with framed windows,
  // radial mullions, independent canopy rings and a recessed front port.
  const bridge:V=[.948,.072,-.666], root:V=[.452,.064,-.273];
  const run=Math.hypot(...sub(bridge,root));
  lathe(root,sub(bridge,root),[[.153,0,steel],[.14,run*.39,ceramic],[.148,run*.41,graphite],
    [.137,run*.46,steel],[.137,run*.89,ceramic],[.132,run,steel]],28);
  for(let i=0;i<5;i++) {
    const p=add(root,sub(bridge,root),.17+i*.153);
    lathe(p,sub(bridge,root),[[.141,0,graphite],[.145,.009,steel],[.141,.02,ceramic]],28,false);
  }
  const forward:V=[0,0,-1];
  lathe(bridge,forward,[[.087,-.122,graphite],[.128,-.089,steel],[.134,-.047,ceramic],[.134,.171,ceramic],
    [.141,.184,steel],[.142,.212,graphite],[.133,.224,ceramic],[.132,.262,windowGlass],
    [.133,.272,steel],[.114,.322,windowGlass],[.11,.333,ceramic],[.079,.411,windowGlass],
    [.072,.421,steel],[.053,.422,ceramic],[.051,.412,windowGlass]],40);
  for (let i=0;i<16;i++) {
    const a=i*tau/16;
    const radialPoint=(r:number,h:number):V=>add(bridge,[r*Math.cos(a),r*Math.sin(a),-h]);
    pipe(radialPoint(.132,.218),radialPoint(.134,.273),.005,steel);
    pipe(radialPoint(.134,.273),radialPoint(.109,.333),.0045,ceramic);
    if(i%2===0) pipe(radialPoint(.111,.333),radialPoint(.073,.422),.005,ceramic);
    pipe(radialPoint(.133,.009),radialPoint(.134,.135),.005,rand()>.74?graphite:steel);
    if(i%3===0) block(radialPoint(.14,.195),.012,.012,.009,amber);
  }
  for (const z of [.034,.165]) lathe(bridge,forward,[[.132,z,steel],[.138,z+.006,graphite],[.134,z+.016,steel]],36,false);

  // Service rings, recessed gun wells and the off-axis, concave sensor dish.
  for (const s of [-1,1]) {
    lathe([0,0,0],[0,s,0],[[.228,.184,graphite],[.219,.227,steel],[.19,.238,ceramic],
      [.161,.239,graphite],[.149,.257,steel],[.133,.281,ceramic],[.081,.29,steel],[.074,.28,dark]],48);
    for(let j=0;j<16;j++) {
      polarBox(j*tau/16,.181,s*.241,.039,.013,.025,j%5===0?oxide:steel);
    }
    block([0,s*.296,-.027],.094,.035,.139,graphite);
    for(const x of [-.029,.029])for(const h of [.288,.313]) {
      pipe([x,s*h,-.067],[x,s*h,-.213],.008,steel);
      pipe([x,s*h,-.122],[x,s*h,-.248],.005,graphite);
    }
  }
  const pivot:V=[-.561,.313,-.338];
  const normal=unit([-.37,.58,-.82]);
  lathe([-.561,.094,-.312],Y,[[.122,0,graphite],[.122,.075,steel],[.095,.091,ceramic],
    [.058,.116,graphite],[.048,.204,steel]],24);
  for(const s of [-1,1]) pipe([-.561+s*.082,.17,-.312],pivot,.012,steel);
  lathe(pivot,normal,[[.039,-.042,graphite],[.073,-.012,steel],[.15,.018,steel],[.19,.05,ceramic],
    [.19,.064,steel],[.173,.058,ceramic],[.105,.015,ceramic],[.031,.002,steel]],36);
  pipe(pivot,add(pivot,normal,.125),.009,graphite);
  for(let j=0;j<8;j++) {
    const d=unit(cross(normal,Y)), f=cross(normal,d);
    const rim=add(add(add(pivot,d,.178*Math.sin(j*tau/8)),f,.178*Math.cos(j*tau/8)),normal,.035);
    pipe(add(pivot,normal,-.033),rim,.006,graphite);
  }
  return vertices.slice(0, cursor);
}
