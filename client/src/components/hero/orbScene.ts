// Each contour is a slice of the same surface. Interpolating its coordinates
// keeps the filaments continuous while the user explores the three stages.
const TAU = Math.PI * 2;
const { sin, cos } = Math;
const steps = 144;
const samples = Array.from({ length: steps }, (_, i) => {
  const a = TAU * i / steps;
  return { x: cos(a), y: sin(a), x2: cos(2*a), y2: sin(2*a), x3: cos(3*a), y3: sin(3*a) };
});

export type Pose = { time: number; x: number; y: number; rank: number; verify: number };

export function drawScene(ctx: CanvasRenderingContext2D, size: number, dark: boolean, pose: Pose) {
  const { time: t, x: dx, y: dy, rank, verify } = pose;
  const search = 1 - rank - verify;
  const radius = size * .336;
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  ctx.translate(size/2 + dx*size*.024, size/2 + dy*size*.024);
  ctx.scale(radius, radius);
  const sweep = .28*sin(t*.57)+dy*.32;
  const gradient = ctx.createLinearGradient(-.87, -.46+sweep, .88, .48-sweep);
  const palette = dark ? ['#4effd4','#2cc7f2','#6e77ff','#cc8dff'] : ['#2875f9','#5534eb','#8f38eb','#ee549e'];
  palette.forEach((c,i) => gradient.addColorStop(i/3, c));
  const halo = ctx.createRadialGradient(0, 0, .1, 0, 0, 1.3);
  halo.addColorStop(0, dark ? '#7885ff16' : '#daaaff14');
  halo.addColorStop(.57, dark ? '#388afb26' : '#6b63fa25');
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.fillRect(-1.4, -1.4, 2.8, 2.8);
  ctx.strokeStyle = gradient;
  ctx.fillStyle = gradient;

  // Sparse dust orbits outside the filaments.
  for (let i=0; i<130; i++) {
    const a = i*2.4 + t*(.03 + (i%4)*.017);
    const r = .76 + (i*41 % 87)/170 + sin(i+t)*.035;
    ctx.globalAlpha = (.24 + .17*sin(t*1.7+i)) * Math.min(1, (1.32-r)*7);
    ctx.beginPath();
    ctx.arc(r*cos(a), r*sin(a), (i%7===0 ? 1.5 : .8)/radius, 0, TAU);
    ctx.fill();
  }

  const rows = size < 420 ? 90 : 130;
  const tilt = dx*.65 - .45 + .17*sin(.6*t);
  ctx.rotate(tilt * (1 - rank) + rank * (.13 + dx*.45));
  ctx.lineJoin = 'round';
  const phase = t*.62 + dx*1.6;
  const crest = .4*sin(t*.72) + dy*.9;
  const envelope = .55 + .15*cos(t*.61) + .25*dy;
  for (let i=0; i<rows; i++) {
    const u = i / (rows-1);
    const v = TAU*u;
    const w = u*2 - 1;
    const s = sin(v), c = cos(v);
    const twist = phase + v;
    const a = sin(twist), b = cos(twist);
    const g = cos(phase - v), h = sin(phase - v);
    const lift = sin(phase*1.3 + v);
    const shell = .71 + .275*c;
    const layer = Math.min(4, Math.floor(u*5));
    const band = (u*5 - layer - .5)*.13;
    const spread = .85 - layer*.068 + .04*sin(layer+t) + band;
    const loop = .68 + .23*c;
    const light = .5 + .5*cos(v*2 - t*1.1);
    const flare = Math.max(0, cos(v*3 - t*1.5)) ** 14;
    ctx.strokeStyle = dark && flare > .9 ? '#b1faff' : gradient;
    ctx.lineWidth = (1.02 + .32*light + .37*flare) / radius;
    ctx.globalAlpha = (dark ? .44 : .39) + .24*light;
    ctx.beginPath();
    for (let j=0; j<steps; j++) {
      const p = samples[j];
      const ripple = p.x3*a + p.y3*b;
      const curl = p.x2*g + p.y2*h;
      const r = shell + .13*ripple + .095*curl;
      const sx = p.x*r + .15*s + .086*p.y2*lift;
      const sy = p.y*r*(.84+.1*crest) + envelope*.48*s + .15*curl + crest*.17*p.x;
      const rx = p.x*spread + .042*lift + .11*dx*w;
      const ry = (.23 + dy*.11)*p.y + (2-layer)*.31 + band*.6 + p.x*dx*.13;
      const ring = loop + .079*ripple + .04*curl;
      const vx = p.x*ring + .07*s;
      const vy = p.y*ring + .065*s + .16*dy*p.x;
      ctx.lineTo(search*sx + rank*rx + verify*vx, search*sy + rank*ry + verify*vy);
    }
    ctx.closePath();
    ctx.stroke();
  }
  if (verify > .65) {
    ctx.rotate(-tilt*(1-rank) - rank*(.13+dx*.45));
    ctx.globalAlpha = (verify-.65)/.35;
    ctx.strokeStyle = gradient;
    ctx.lineWidth = .046;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-.14, 0);
    ctx.lineTo(-.044, .1);
    ctx.lineTo(.15, -.105);
    ctx.stroke();
  }
  ctx.restore();
}
