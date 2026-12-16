import { ENGINE_RIM } from './chaseHull.ts';

/** Camera looks down -Z. The sculpture is at the origin and a unit is its
 * tube centreline radius divided by 1.65. The lens is the idle ribbon lens. */
export type Vec3 = [number, number, number];
export type View = [centerX: number, centerY: number, fx: number, fy: number];
export type JumpPhase = 'boarding'|'accelerating'|'flight'|'braking'|'arrival'|'flyby'|'exit';
export const EYE = 1 / .095;
export const NEAR = .07;
export const JUMP_DURATION = 9470;
export const clamp = (x: number) => Math.min(1,Math.max(0,x));
const mix = (a: number, b: number, p: number) => a+(b-a)*p;
export function ease(a: number,b: number,t: number) {
  const p=clamp((t-a)/(b-a));
  return p*p*(3-2*p);
}

export function galleryView(aspect: number, height = 1): View {
  aspect /= height;
  const portrait=ease(.75,1.35,1/aspect);
  const focal=EYE*mix(Math.max(.52,aspect*.29),.30,portrait);
  return [mix(.48,.24,portrait),1-(1-.45*portrait)*height,focal/aspect,focal*height];
}

// Timed Hermite spline in sculpture space. The ship banks into the first
// turn, levels on the back stretch, then rolls out and tracks the optical axis.
// The last segment is straight and skims beneath the lens, clearing the dish.
type Key = [ms: number, x: number, y: number, z: number, yaw: number, pitch: number, bank: number];
const track: Key[] = [
  [   0,    0,   0, 5.73,     0, .065,   .02],
  [ 460,   .02, .02, 6.12,   .025, .058,   .05],
  [1260,  -.02,-.02, 5.28,  -.032, .041,  -.05],
  [2180,   .01,  0, 5.44,   .024, .054,   .06],
  [2730,     0,  0, 5.35,      0, .058,  -.02],
  [3210,   .15, .02, 4.92,    .48, .045,  -.39],
  [3800,  1.76, .25, 3.55,    .92,  .11,  -.81],
  [4330,  3.22, .37,  1.6,    .43, -.08,  -.54],
  [4780,  3.52, .14, -.36,   -.17, -.31,   .06],
  [5210,  2.82,-.45,-2.31,   -.71, -.17,   .32],
  [5580,  1.52,-.54,-3.44,  -1.18,  .19,   .31],
  [5980,   .01, .04,-3.81,  -1.57,  .16,   .32],
  [6380, -1.58,-.37,-3.48,  -1.99, -.34,   .39],
  [6760, -2.92,-.82, -2.2,  -2.55, -.08,   .22],
  [7220, -3.49,-.58, -.12,  -3.14,  .27,  -.34],
  [7650, -2.86, .02,  2.1,  -3.71,   .1,  -.78],
  [8050, -1.36, .29, 4.16,  -3.73, -.08,  -.67],
  [8310,  -.22, .06, 6.24,  -3.36, -.17,  -.32],
  [8430,     0,-.12, 7.58,  -Math.PI, -.16, -.12],
  [8640,     0,-.62,10.96,  -Math.PI, -.08,    0],
  [8950,     0,-.89,18.09,  -Math.PI, -.04,    0],
];

function sample(time: number) {
  let i=1;
  while (i<track.length-1 && track[i][0]<time) i++;
  const a=track[i-1], b=track[i];
  const before=track[Math.max(0,i-2)], after=track[Math.min(track.length-1,i+1)];
  const duration=b[0]-a[0], t=clamp((time-a[0])/duration);
  const interpolate=(j: number) => {
    if (i>=track.length-2 && (j===1 || j===4)) return b[j];
    const v0=duration*(b[j]-before[j])/(b[0]-before[0]);
    const v1=duration*(after[j]-a[j])/(after[0]-a[0]);
    return mix(a[j],b[j],t*t*(3-2*t))+t*(1-t)*((1-t)*v0-t*v1);
  };
  return {position:[interpolate(1),interpolate(2),interpolate(3)] as Vec3,
    angles:[interpolate(4),interpolate(5),interpolate(6)] as Vec3};
}

export interface Pose {
  position: Vec3;
  angles: Vec3;
  scale: number;
  thrust: number;
  proximity: number;
}
export function jumpFrame(ms: number, aspect: number, galleryHeight = 1) {
  const phase: JumpPhase = ms<250?'boarding':ms<1090?'accelerating':ms<2700?'flight':
    ms<3100?'braking':ms<3720?'arrival':ms<7820?'flyby':'exit';
  const speed=ease(300,1210,ms)*(1-ease(2650,3190,ms));
  const thrust=.27+.73*ease(0,840,ms)-.68*ease(2680,3320,ms)+.35*ease(4700,5240,ms);
  const arrival=ease(2850,3950,ms);
  const landingStart=8670;
  const settle=ease(landingStart,JUMP_DURATION,ms);
  // Integrate a linear speed ramp from .57 to 1 so the ribbon keeps
  // turning in the same direction at idle speed as the lens settles.
  const ramp=Math.max(0,ms-landingStart);
  const time=(ms-5890)*.00057+.00043*ramp*ramp/(2*(JUMP_DURATION-landingStart));
  const [endX,endY,endFx,endFy]=galleryView(aspect,galleryHeight);
  const { position, angles }=sample(ms);
  const [x,,z]=position;
  const travelZoom=Math.min(.34,aspect*.353);
  const orbitZoom=Math.min(.31,aspect*.234);
  const focal=EYE*mix(travelZoom,orbitZoom,arrival);
  // Pan upstream at the two closest approaches. Both subjects receive the
  // identical off-axis projection, including the change of framing at exit.
  const pan=-x*orbitZoom/aspect*.46;
  const view: View = [mix(pan,endX,settle),mix(-.045*(1-ease(7650,8220,ms)),endY,settle),
    mix(focal/aspect,endFx,settle),mix(focal,endFy,settle)];
  const pose: Pose = { position,angles,scale:.855,thrust,
    proximity:arrival*(1-ease(3,7,z)) };
  return {phase,speed,view,pose,settle,sky:1-ease(8370,9390,ms),
    ribbonZ:-47*(1-ease(2870,3820,ms))**3,
    reveal:ease(2890,3210,ms), orbit:ease(3400,7760,ms),
    time,
  };
}
export type JumpFrame = ReturnType<typeof jumpFrame>;

// After yaw locks to the optical axis, the last point through the near
// plane is the lower lip of the centre nozzle, including pitch and bank.
export function passedCamera(pose: Pose) {
  if (pose.position[2] < EYE) return false;
  const [,pitch,bank] = pose.angles;
  const [z,y] = ENGINE_RIM;
  const aft = z*Math.cos(pitch) + y*Math.sin(pitch)*Math.cos(bank);
  return EYE - pose.position[2] + aft*pose.scale <= NEAR;
}
