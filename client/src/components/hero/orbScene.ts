/**
 * Landing-page illustration of document retrieval. The objects are documents,
 * search, ranking and verification glyphs; all paths are drawn locally.
 */
export type Pose = { time: number; x: number; y: number; rank: number; compare: number; synthesize: number; verify: number };
type CardPose = [number, number, number, number, number];
type Palette = {
  paper: string; edge: string; lower: string; border: string;
  line: string; text: string; glow: string; accent: string; accent2: string;
  soft: string; shadow: string; bg: string;
};

const light: Palette = {
  paper: '#fff', edge: '#e5ebfe', lower: '#dce4f9', border: '#b8c5ef',
  line: '#c6d2ed', text: '#7888b1', glow: '#665cf5', accent: '#5b4bed',
  accent2: '#2995f5', soft: '#e8e8ff', shadow: '#47589735', bg: '#f1f3ff',
};
const night: Palette = {
  paper: '#1c304b', edge: '#14243c', lower: '#0e192d', border: '#506c91',
  line: '#48617f', text: '#90afd0', glow: '#54dfda', accent: '#71e6d1',
  accent2: '#8199ff', soft: '#254766', shadow: '#00000065', bg: '#132743',
};
const TAU = Math.PI * 2;

// x, y, width, height, rotation. Back cards first, main card last.
const searchCards: CardPose[] = [
  [201, 274, 191, 256, -.22],
  [399, 272, 191, 256, .19],
  [300, 290, 227, 303, -.04],
];
const rankCards: CardPose[] = [
  [330, 404, 298, 92, .065],
  [308, 294, 338, 98, .015],
  [290, 172, 378, 108, -.035],
];
const verifyCards: CardPose[] = [
  [137, 192, 132, 168, -.14],
  [472, 342, 132, 168, .13],
  [301, 285, 235, 305, -.025],
];

const compareCards: CardPose[] = [
  [300, 138, 180, 112, 0],
  [420, 305, 186, 264, .045],
  [180, 305, 186, 264, -.045],
];
const synthesisCards: CardPose[] = [
  [155, 185, 126, 168, -.10],
  [155, 395, 126, 168, .08],
  [387, 290, 252, 322, .015],
];

function box(ctx: CanvasRenderingContext2D, x:number, y:number, w:number, h:number, r:number, fill:string | CanvasGradient, stroke?:string, width=1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle=fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(); }
}
function circle(ctx: CanvasRenderingContext2D, x:number, y:number, r:number, fill:string | CanvasGradient, stroke?:string, width=1) {
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function line(ctx: CanvasRenderingContext2D, x:number, y:number, w:number, h:number, color:string) {
  box(ctx,x,y,w,h,h/2,color);
}
function mixPose(index:number,rank:number,compare:number,synthesize:number,verify:number):CardPose{
  const weights=[Math.max(0,1-rank-compare-synthesize-verify),rank,compare,synthesize,verify];
  const cards=[searchCards,rankCards,compareCards,synthesisCards,verifyCards];
  return cards[0][index].map((_,i)=>cards.reduce((sum,stage,j)=>sum+stage[index][i]*weights[j],0)) as CardPose;
}
function strokeCheck(ctx:CanvasRenderingContext2D, x:number,y:number,r:number,color:string){
  ctx.beginPath();ctx.moveTo(x-r*.45,y);ctx.lineTo(x-r*.1,y+r*.34);ctx.lineTo(x+r*.53,y-r*.38);
  ctx.lineWidth=r*.21;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.stroke();
}
function documentIcon(ctx:CanvasRenderingContext2D,x:number,y:number,s:number,p:Palette){
  ctx.save();ctx.translate(x,y);ctx.scale(s/32,s/32);
  ctx.beginPath();ctx.moveTo(6,3);ctx.lineTo(20,3);ctx.lineTo(27,10);ctx.lineTo(27,27);
  ctx.quadraticCurveTo(27,30,24,30);ctx.lineTo(8,30);ctx.quadraticCurveTo(5,30,5,27);
  ctx.lineTo(5,6);ctx.quadraticCurveTo(5,3,8,3);ctx.closePath();
  ctx.fillStyle=p.soft;ctx.fill();ctx.strokeStyle=p.accent;ctx.lineWidth=1.8;ctx.stroke();
  ctx.beginPath();ctx.moveTo(20,3);ctx.lineTo(20,10);ctx.lineTo(27,10);ctx.stroke();
  line(ctx,10,15,12,2,p.accent);line(ctx,10,20,9,2,p.accent);ctx.restore();
}

function dataPath(ctx: CanvasRenderingContext2D, points:number[], p:Palette, t:number, alpha:number) {
  if(alpha < .005)return;
  const [x1,y1,cx1,cy1,cx2,cy2,x2,y2]=points;
  ctx.save();ctx.globalAlpha=alpha*.65;ctx.strokeStyle=p.border;ctx.lineWidth=1.4;ctx.setLineDash([4,6]);
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.bezierCurveTo(cx1,cy1,cx2,cy2,x2,y2);ctx.stroke();ctx.setLineDash([]);
  const q=(t*.27)%1;const z=1-q;
  const x=z*z*z*x1+3*z*z*q*cx1+3*z*q*q*cx2+q*q*q*x2;
  const y=z*z*z*y1+3*z*z*q*cy1+3*z*q*q*cy2+q*q*q*y2;
  ctx.globalAlpha=alpha;ctx.shadowColor=p.glow;ctx.shadowBlur=14;circle(ctx,x,y,3.6,p.accent);
  ctx.restore();
}
function docCard(ctx:CanvasRenderingContext2D, pose:CardPose, index:number,p:Palette,dark:boolean,rank:number,compare:number,synthesize:number,verify:number,t:number){
  const [x,y,w,h,angle]=pose;
  const main=index===2;
  const r=Math.min(19,h*.16);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  // A slim edge and material shading make the real rectangular silhouette readable.
  const fill=ctx.createLinearGradient(-w*.4,-h*.5,w*.45,h*.5);
  fill.addColorStop(0,p.paper);fill.addColorStop(1,p.edge);
  ctx.shadowColor=p.shadow;ctx.shadowBlur=main?25:17;ctx.shadowOffsetY=main?13:9;
  box(ctx,-w/2,-h/2+6,w,h,r,p.lower,p.border,.9);
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  box(ctx,-w/2,-h/2,w,h,r,fill,p.border,main?1.4:1);
  // A soft top-edge reflection.
  ctx.globalAlpha=dark?.28:.8;
  line(ctx,-w*.4,-h*.5+2,w*.8,1.4,dark?'#a6dbff':'#ffffff');
  ctx.globalAlpha=1;
  const portrait=Math.max(0,1-rank*1.3);
  // The card contents cross-fade while the real document rearranges into ranked excerpts.
  if(portrait>.01){
    ctx.save();ctx.globalAlpha=portrait;
    const pad=w*.105, ix=-w/2+pad, top=-h/2+pad;
    const icon=Math.min(w*.22,46);
    box(ctx,ix,top,icon,icon,Math.min(12,icon*.25),p.soft);
    documentIcon(ctx,ix+icon*.18,top+icon*.18,icon*.64,p);
    line(ctx,ix+icon+pad*.48,top+icon*.22,Math.max(7,w-pad*2-icon-pad*.48)*.9,Math.max(4,w*.032),p.text);
    line(ctx,ix+icon+pad*.48,top+icon*.58,Math.max(7,w-pad*2-icon-pad*.48)*.65,Math.max(3,w*.021),p.line);
    const start=top+icon+pad*.8;
    const available=h-(start+h/2)-pad;
    const dy=Math.min(20,available/9);
    const lh=Math.max(2,Math.min(6,w*.027));
    const widths=[1,.86,.94,.57,.96,.81,.9,.62];
    for(let i=0;i<widths.length;i++){
      const yy=start+i*dy;
      if((main || (index===1 && compare>.4))&&(i===2||i===3)){
        box(ctx,ix-4,yy-3,(w-2*pad)*widths[i]+8,lh+6,4,p.soft);
        line(ctx,ix,yy,(w-2*pad)*widths[i],lh,p.accent);
      }else line(ctx,ix,yy,(w-2*pad)*widths[i],lh,p.line);
    }
    if(main&&verify+synthesize>.02){
      ctx.globalAlpha=Math.min(1,verify+synthesize)*portrait;
      const cy=h/2-pad-17;
      box(ctx,ix,cy-9,w-2*pad,26,7,p.soft);
      strokeCheck(ctx,ix+13,cy+4,9,p.accent);
      line(ctx,ix+28,cy+1,w*.34,5,p.accent);
    }
    ctx.restore();
  }
  if(rank>.20){
    ctx.save();ctx.globalAlpha=(rank-.20)/.80;
    const pad=Math.min(20,h*.19), icon=Math.min(47,h*.51);
    const ix=-w/2+pad,iy=-icon/2;
    box(ctx,ix,iy,icon,icon,11,p.soft);
    documentIcon(ctx,ix+icon*.18,iy+icon*.18,icon*.64,p);
    const tx=ix+icon+15, space=w-2*pad-icon-15;
    line(ctx,tx,-h*.155,space*.58,7,p.text);
    line(ctx,tx,h*.03,space*.82,5,p.line);
    line(ctx,tx,h*.16,space*.65,5,p.line);
    const amount=[.38,.68,.96][index];
    box(ctx,w/2-72,-h*.195,49,4,2,p.line);
    box(ctx,w/2-72,-h*.195,49*amount,4,2,p.accent);
    ctx.restore();
  }
  // A moving scan highlight sweeps the main source gently.
  const search=Math.max(0,1-rank-compare-synthesize-verify);
  if(main&&search>.02){
    ctx.save();
    ctx.globalAlpha=search*.48;
    const sy=-h/2+22+((Math.sin(t*1.7)+1)/2)*(h-44);
    ctx.beginPath();ctx.roundRect(-w/2+2,-h/2+2,w-4,h-4,r);ctx.clip();
    const scan=ctx.createLinearGradient(0,sy-19,0,sy+19);
    scan.addColorStop(0,p.accent+'00');scan.addColorStop(.49,p.accent+'28');scan.addColorStop(.51,p.accent+'65');scan.addColorStop(1,p.accent+'00');
    ctx.fillStyle=scan;ctx.fillRect(-w/2,sy-19,w,38);ctx.restore();
  }
  ctx.restore();
}

function magnifier(ctx:CanvasRenderingContext2D,p:Palette,dark:boolean,alpha:number,t:number){
  if(alpha<.005)return;
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(410+Math.sin(t)*5,359+Math.cos(t*.8)*4);ctx.scale(.8+alpha*.2,.8+alpha*.2);
  ctx.rotate(-.1);
  const glass=ctx.createLinearGradient(-62,-62,62,62);
  glass.addColorStop(0,dark?'#b9fafa20':'#ffffff62');glass.addColorStop(1,dark?'#84abff28':'#a9b7ff30');
  const rim=ctx.createLinearGradient(-55,-55,60,60);
  rim.addColorStop(0,p.accent2);rim.addColorStop(.6,p.accent);rim.addColorStop(1,dark?'#98fcf1':'#8270ff');
  // Handle drawn behind the lens.
  ctx.shadowColor=p.shadow;ctx.shadowBlur=16;ctx.shadowOffsetY=7;
  ctx.beginPath();ctx.moveTo(43,43);ctx.lineTo(87,87);ctx.lineCap='round';ctx.lineWidth=24;
  ctx.strokeStyle=p.lower;ctx.stroke();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  ctx.strokeStyle=rim;ctx.lineWidth=20;ctx.stroke();
  ctx.beginPath();ctx.moveTo(49,48);ctx.lineTo(85,83);ctx.lineWidth=3;ctx.strokeStyle=dark?'#d2fffb77':'#ffffffb0';ctx.stroke();
  ctx.shadowColor=p.shadow;ctx.shadowBlur=14;ctx.shadowOffsetY=5;
  circle(ctx,0,0,65,glass,p.lower,15);ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  circle(ctx,0,-3,65,glass,undefined);
  ctx.strokeStyle=rim;ctx.lineWidth=12;ctx.beginPath();ctx.arc(0,-3,65,0,TAU);ctx.stroke();
  ctx.beginPath();ctx.arc(0,-3,57,Math.PI*1.1,Math.PI*1.66);
  ctx.strokeStyle=dark?'#dcfffc85':'#ffffffdd';ctx.lineWidth=3;ctx.stroke();
  ctx.restore();
}
function badge(ctx:CanvasRenderingContext2D,p:Palette,dark:boolean,alpha:number,t:number){
  if(alpha<.005)return;
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(397,392+Math.sin(t*1.4)*4);ctx.scale(.78+.22*alpha,.78+.22*alpha);
  const fill=ctx.createLinearGradient(-54,-64,54,68);fill.addColorStop(0,p.accent2);fill.addColorStop(1,p.accent);
  const shield=()=>{
    ctx.beginPath();ctx.moveTo(0,-67);ctx.quadraticCurveTo(4,-67,8,-64);
    ctx.quadraticCurveTo(29,-49,58,-45);ctx.lineTo(58,-1);
    ctx.quadraticCurveTo(56,45,0,67);ctx.quadraticCurveTo(-56,45,-58,-1);
    ctx.lineTo(-58,-45);ctx.quadraticCurveTo(-29,-49,-8,-64);ctx.quadraticCurveTo(-4,-67,0,-67);ctx.closePath();
  };
  ctx.shadowColor=p.shadow;ctx.shadowBlur=23;ctx.shadowOffsetY=12;shield();ctx.fillStyle=p.lower;ctx.fill();
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.translate(0,-6);shield();ctx.fillStyle=fill;ctx.fill();
  ctx.strokeStyle=dark?'#b5fdf1':'#ffffffc7';ctx.lineWidth=2;ctx.stroke();
  ctx.globalAlpha=alpha;strokeCheck(ctx,0,1,38,dark?'#0d3042':'#ffffff');
  ctx.restore();
}
// Small UI-like annotations are part of the illustration rather than arbitrary geometry.
function labelChip(ctx:CanvasRenderingContext2D,x:number,y:number,label:string,p:Palette,alpha:number,t:number){
  if(alpha<.01)return;
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y+Math.sin(t*1.3+x)*3);
  ctx.font='600 13px system-ui, sans-serif';
  const w=ctx.measureText(label).width+42;
  ctx.shadowColor=p.shadow;ctx.shadowBlur=12;ctx.shadowOffsetY=5;
  box(ctx,-w/2,-16,w,32,12,p.paper,p.border);
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  circle(ctx,-w/2+15,0,4,p.accent);
  ctx.fillStyle=p.text;ctx.textBaseline='middle';ctx.fillText(label,-w/2+26,0);
  ctx.restore();
}
function comparison(ctx:CanvasRenderingContext2D,p:Palette,alpha:number,t:number){
  if(alpha<.01)return;
  ctx.save();ctx.globalAlpha=alpha;
  const y=310+Math.sin(t*1.4)*3;
  ctx.shadowColor=p.shadow;ctx.shadowBlur=18;ctx.shadowOffsetY=6;
  box(ctx,270,y-33,60,66,18,p.paper,p.border,1.5);
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  ctx.strokeStyle=p.accent;ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';
  for(const dir of [1,-1]){
    const yy=y+dir*9, end=300+dir*16;
    ctx.beginPath();ctx.moveTo(300-dir*16,yy);ctx.lineTo(end,yy);
    ctx.lineTo(end-dir*7,yy-6);ctx.moveTo(end,yy);ctx.lineTo(end-dir*7,yy+6);ctx.stroke();
  }
  ctx.restore();
}
function synthesis(ctx:CanvasRenderingContext2D,p:Palette,alpha:number,t:number){
  if(alpha<.01)return;
  ctx.save();ctx.globalAlpha=alpha;
  const yy=445+Math.sin(t)*3;
  ctx.shadowColor=p.shadow;ctx.shadowBlur=15;ctx.shadowOffsetY=6;
  box(ctx,299,yy-23,178,46,13,p.paper,p.border,1.3);
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  for(let i=0;i<3;i++){
    box(ctx,311+i*53,yy-11,45,22,6,p.soft);
    ctx.fillStyle=p.accent;ctx.font='600 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('['+(i+1)+']',333+i*53,yy);
  }
  ctx.restore();
}
export function drawScene(ctx:CanvasRenderingContext2D,size:number,dark:boolean,pose:Pose){
  const p=dark?night:light;
  const {time:t,x,y,rank,compare,synthesize,verify}=pose;
  const search=Math.max(0,1-rank-compare-synthesize-verify);
  ctx.save();ctx.clearRect(0,0,size,size);ctx.scale(size/600,size/600);
  const halo=ctx.createRadialGradient(300,285,45,300,285,270);
  halo.addColorStop(0,dark?'#45c9eb29':'#8f9ffa27');
  halo.addColorStop(.6,dark?'#5c76f21b':'#a38cf626');halo.addColorStop(1,'transparent');
  ctx.fillStyle=halo;ctx.fillRect(0,0,600,600);
  // Quiet radial guide lines and a subtle field of data points for depth.
  ctx.strokeStyle=p.border;ctx.lineWidth=1;ctx.globalAlpha=.37;
  ctx.beginPath();ctx.ellipse(300,289,260,150,-.35,0,TAU);ctx.stroke();
  ctx.globalAlpha=.24;ctx.beginPath();ctx.ellipse(300,289,267,223,-.18,0,TAU);ctx.stroke();
  ctx.globalAlpha=.37;
  for(let i=0;i<50;i++){
    const a=i*2.39996+t*.026, r=205+(i*31%79);
    circle(ctx,300+Math.cos(a)*r,285+Math.sin(a)*r*.85,i%6===0?2.2:1.1,i%5===0?p.accent:p.border);
  }
  ctx.globalAlpha=1;
  ctx.translate(x*14,y*14);
  dataPath(ctx,[120,220,76,360,196,402,267,350],p,t,search);
  dataPath(ctx,[459,176,522,130,548,320,397,345],p,t+.9,search);
  dataPath(ctx,[205,225,150,230,127,373,186,404],p,t,rank);
  dataPath(ctx,[468,172,537,210,518,370,470,404],p,t+.8,rank);
  dataPath(ctx,[125,192,125,80,299,70,301,150],p,t,verify);
  dataPath(ctx,[476,342,535,445,340,494,301,420],p,t+.9,verify);
  dataPath(ctx,[170,260,190,310,208,322,300,310],p,t,compare);
  dataPath(ctx,[430,260,410,310,392,322,300,310],p,t+.7,compare);
  dataPath(ctx,[190,185,245,185,230,265,275,270],p,t,synthesize);
  dataPath(ctx,[190,395,245,395,230,320,275,312],p,t+.9,synthesize);
  for(let i=0;i<3;i++){
    const position=mixPose(i,rank,compare,synthesize,verify);
    position[0]+=x*(i-1)*14;
    position[1]+=Math.sin(t*1.1+i*1.25)*4+y*(i-1)*9;
    position[4]+=x*.055;
    docCard(ctx,position,i,p,dark,rank,compare,synthesize,verify,t);
  }
  magnifier(ctx,p,dark,search,t);
  badge(ctx,p,dark,verify,t);
  comparison(ctx,p,compare,t);
  synthesis(ctx,p,synthesize,t);
  labelChip(ctx,170,110,'Keyword + semantic',p,search,t);
  labelChip(ctx,425,145,'Relevant passages',p,search,t);
  labelChip(ctx,325,488,'Relevance ranked',p,rank,t);
  labelChip(ctx,300,475,'Agreement & differences',p,compare,t);
  labelChip(ctx,360,94,'Grounded answer',p,synthesize,t);
  labelChip(ctx,151,411,'Source linked',p,verify,t);
  labelChip(ctx,412,122,'Claim checked',p,verify,t);
  ctx.restore();
}

