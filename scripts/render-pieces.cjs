// Build the local game pieces with Node. Orthographic, two-times supersampled
// surface renderer with per-pixel lighting, a depth buffer and contact shadows.
// Run node scripts/render-pieces.cjs from the repository root.
const fs=require('node:fs'),zlib=require('node:zlib');
const dir='assets/images/pieces';
fs.mkdirSync(dir,{recursive:true});
const W=448, pixels=W*W, depth=new Float32Array(pixels),rgb=new Uint8ClampedArray(pixels*3);
const {sin,cos,PI,abs,max,min,pow,hypot}=Math;
function chunk(type,data){
  const b=Buffer.alloc(12+data.length);
  b.writeUInt32BE(data.length);b.write(type,4);data.copy(b,8);
  let crc=-1;
  for(const v of b.subarray(4,-4)){
    crc^=v;
    for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)*0xedb88320);
  }
  b.writeUInt32BE((~crc)>>>0,b.length-4);return b;
}
function save(name){
  const size=W/2,raw=Buffer.alloc((size*4+1)*size),hdr=Buffer.alloc(13);
  hdr.writeUInt32BE(size);hdr.writeUInt32BE(size,4);hdr[8]=8;hdr[9]=6;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const out=y*(size*4+1)+1+x*4;let r=0,g=0,b=0,n=0;
    for(const k of [0,1,W,W+1]){
      const i=2*y*W+2*x+k;
      if(!depth[i])continue;
      let occ=0;
      for(const d of [4,13,26]){
        for(const off of [-W,W,1,-1,1-W,-1-W,W-1,W+1]){
          const dz=depth[i+d*off]-depth[i];
          if(dz>d*.62&&dz<160)occ+=min(1,(dz/d-.62)*.8);
        }
      }
      const light=1-occ*.027;
      n++;r+=rgb[3*i]*light;g+=rgb[3*i+1]*light;b+=rgb[3*i+2]*light;
    }
    if(n){raw[out]=r/n;raw[out+1]=g/n;raw[out+2]=b/n;raw[out+3]=Math.round(n*255/4)}
  }
  fs.writeFileSync(dir+'/'+name+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',hdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
  depth.fill(0);
}
let pose=[-.24,.38,0],zoom=1;
function rotate([x,y,z],[ax,ay,az]){
  [x,y]=[x*cos(az)-y*sin(az),x*sin(az)+y*cos(az)];
  [x,z]=[x*cos(ay)+z*sin(ay),z*cos(ay)-x*sin(ay)];
  return [x,y*cos(ax)-z*sin(ax),y*sin(ax)+z*cos(ax)];
}
function triangle(a,b,c){
  const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
  if(abs(det)<.00001)return;
  const right=min(W-1,max(a[0],b[0],c[0])),bottom=min(W-1,max(a[1],b[1],c[1]));
  const left=max(0,Math.ceil(min(a[0],b[0],c[0])));
  for(let y=max(0,Math.ceil(min(a[1],b[1],c[1])));y<=bottom;y++)for(let x=left;x<=right;x++){
    const u=((x-a[0])*ey-(y-a[1])*ex)/det,v=((y-a[1])*dx-(x-a[0])*dy)/det,w=1-u-v;
    if(u<-.00001||v<-.00001||w<-.00001)continue;
    const z=w*a[2]+u*b[2]+v*c[2],i=y*W+x;
    if(z<=depth[i])continue;
    depth[i]=z;
    for(let j=0;j<3;j++)rgb[3*i+j]=w*a[3+j]+u*b[3+j]+v*c[3+j];
  }
}
const sp=(x,p)=>Math.sign(x)*pow(abs(x),p);
function shape(col,x,y,z,a,b,c,p=1,rot=[0,0,0],ring=0){
  const color=col.match(/../g).map(n=>parseInt(n,16));
  const count=ring?72:40;
  let prev;
  for(let j=0;j<=36;j++){
    const row=[],lat=ring?j*2*PI/36:(j/36-.5)*PI;
    for(let i=0;i<=count;i++){
      const q=i*2*PI/count;
      const e=[cos(lat)*cos(q),sin(lat),cos(lat)*sin(q)];
      const vec=ring?[]:[a*sp(e[0],p),b*sp(e[1],p),c*sp(e[2],p)];
      let norm=e.map((v,k)=>sp(v,2-p)/[a,b,c][k]);
      if(ring){
        vec[0]=(ring+a*cos(lat))*cos(q);vec[1]=(ring+b*cos(lat))*sin(q);vec[2]=c*sin(lat);
        norm=[cos(lat)*cos(q),cos(lat)*sin(q),sin(lat)];
      }
      const [u,v,w]=rotate(rotate(vec,rot).map((t,k)=>t+[x,y,z][k]),pose);
      let [nx,ny,nz]=rotate(rotate(norm,rot),pose),len=hypot(nx,ny,nz)||1;
      nx/=len;ny/=len;nz/=len;
      const diffuse=max(0,-.47*nx+.72*ny+.5*nz);
      const rim=pow(1-max(0,nz),3),shine=pow(max(0,-.29*nx+.44*ny+.849*nz),32);
      const f=.61+.53*diffuse+.08*ny+.12*rim;
      row.push([W/2+u*zoom*2,W/2-v*zoom*2,500+w*zoom*2,...color.map((t,k)=>t*f+shine*115+rim*20+(k===2?14:0)*(1-diffuse))]);
      if(j&&i){triangle(row[i-1],row[i],prev[i]);triangle(prev[i-1],row[i-1],prev[i])}
    }
    prev=row;
  }
}
const ball=(color,x,y,z,r,h=r,d=r,az=0)=>shape(color,x,y,z,r,h,d,1,[0,0,az]);
const box=(color,x,y,z,r,h,d,az=0)=>shape(color,x,y,z,r,h,d,.26,[0,0,az]);
const hoop=(color,x,y,z,r,t,rot)=>shape(color,x,y,z,t,t,t,1,rot,r);
const milk='fff5cf',gold='ffb21d',brown='753921',red='f34243',mint='25ca9f',green='33876b',blue='287fe1',ink='182948',purple='8355eb',ice='9fefff',white='ffffff';
function face(x,y,z,d){
  for(const k of [-1,1]){
    ball(ink,x+k*d,y,z,5,8,4);ball(white,x+k*d-1,y+3,z+3,2);
    ball('ff897d',x+k*(d+8),y-9,z-1,6,3,3);
  }
  ball(ink,x,y-6,z+2,6,4,3);ball('fb786c',x,y-8,z+4,4,2,2);
}
function star(x,y,z,r,color=gold){
  for(let i=0;i<5;i++){
    const a=PI*2*i/5;
    ball(color,x+r*.4*sin(a),y+r*.4*cos(a),z,r*.34,r*.61,r*.22,-a);
  }
  ball(color,x,y,z+1,r*.56,r*.56,r*.3);
}
// Flight, diving and the wooden game table
pose=[.08,-.22,-.13];
ball(red,0,28,0,55,63,55);
for(let i=0;i<10;i++){
 const a=i*PI/5;
 ball(i%2?milk:'ff5834',43*sin(a),29,43*cos(a),24,65,24);
}
for(let s of [-1,1])box(brown,s*21,-51,0,2,19,2,s*-.15);
box('be682a',0,-80,0,27,17,23);box(gold,0,-65,0,31,5,26);star(0,-80,24,11);
save('balloon');
pose=[.17,-.43,.12];
box(red,-77,0,0,12,32,9);box(ink,-81,0,0,17,5,6);
box('e78c13',-8,41,0,27,17,23);box(blue,-9,64,0,7,16,7);box(ink,4,78,0,19,7,9);
ball(gold,0,0,0,84,49,49);
for(const x of [-40,0,40]){
 ball(ink,x,0,x?43:50,16,16,7);ball(ice,x,0,x?47:55,12,12,6);
}
ball('f7691e',-25,-28,47,29,9,12,.16);save('sub');
pose=[.49,-.59,.12];zoom=.9;
box('2ca78a',0,0,0,61,61,61);
for(let s of [-1,1]){
 for(let t of [-1,1])ball(milk,30*s,30*t,60,10,10,4);
 ball(milk,61,s*27,s*27,4,10,10);
}
ball(gold,0,61,0,15,4,15);
ball(milk,0,0,61,11,11,4);
save('die');
pose=[.15,-.52,-.13];zoom=1;
for(let i=0;i<5;i++)ball(i%2?milk:red,-12,0,i*5,87-i*17,87-i*17,19);
box(ink,23,25,69,45,4,4,.6);
for(let s of [-1,1])box(gold,59,51+s*10,82,20,8,5,.6+s*.3);
save('target');
pose=[.26,-.48,0];
for(let s of [-1,1]){
 box(red,-63,30,0,5,14,32);
 for(let x of [-50,50]){
   ball(ink,x,-22,s*39,24,24,14);ball(milk,x,-22,s*51,14,14,4);ball(gold,x,-22,s*55,8,8,4);
 }
}
box('d83a34',0,0,0,82,19,40);
box(red,13,13,0,67,12,36);
box(ink,-7,32,0,31,17,25);box(ice,-3,36,0,25,14,26);
box(red,-7,52,0,29,5,25);
box(ink,82,-8,0,6,8,35);
for(const s of [-1,1])ball(milk,80,9,s*23,6,6,10);
star(0,1,41,14);save('car');
pose=[.2,-.36,0];
box(green,0,-45,0,80,27,53);box(mint,0,-23,0,79,13,54);
box(ink,0,-57,54,53,6,4);box(gold,0,-54,59,20,5,6);
box(green,0,21,-25,70,47,29);
box(ink,0,33,5,56,22,5);
for(let i=0;i<4;i++)box(ice,33-i*19,33,10,5,12,2);
for(let i=0;i<5;i++)for(let j=0;j<2;j++)box(i===4?gold:milk,i*24-48,-4,17+j*19,10,7,8);
box(milk,22,76,-25,24,13,2);
save('till');
pose=[.3,-.4,-.2];
for(let i=0;i<3;i++)hoop([gold,mint,blue][i],(i-1)*52,0,0,34,11,[i%2?1.42:0,0,0]);
save('chain');
pose=[.17,.38,-.09];
for(const s of [-1,1]){
 box(ink,38*s,-61,0,7,19,7,.47*s);ball('ff763b',47*s,58,0,34,19,21,-.7*s);
}
ball(purple,0,0,0,70,70,37);ball(milk,0,0,25,61,61,17);hoop('7042bd',0,0,31,61,6);
for(let i=0;i<12;i++)ball(ink,51*sin(i*PI/6),51*cos(i*PI/6),35,3);
box(ink,0,18,43,4,21,4);box(red,11,-8,43,17,4,4,-.65);ball(gold,0,0,48,8);
save('clock');
pose=[.2,-.25,0];
function bot(x,y,z){
 box(white,x,y,z,54,43,40);box(ink,x,y,z+34,48,36,14);
 for(const s of [-1,1]){
   ball(ice,x+19*s,y+1,z+48,6,14,4);ball(blue,x+54*s,y,z,9,19,19);
 }
 box(ink,x,y+52,z,3,11,3);ball(gold,x,y+66,z,10);
}
bot(0,10,0);box(blue,0,-50,0,32,24,28);star(0,-50,32,16);
for(let s of [-1,1]){ball(white,48*s,-42,0,12,21,14,s*.58);box(ink,22*s,-80,6,17,10,19)}
save('bot');
pose=[.35,-.5,0];
for(let i=0;i<3;i++){
 const x=[-36,36,0][i],y=i===2?39:-32;
 box([mint,red,gold][i],x,y,0,34,34,34);
 star(x,y,35,21,milk);
}
save('blocks');
pose=[.12,.22,-.45];
box(brown,0,-22,0,11,72,12);box(gold,0,-68,0,14,21,14);
box('4c77a3',0,45,0,66,31,34);
for(const s of [-1,1])box(ice,s*63,45,0,12,36,37);
box(gold,0,45,0,19,36,39);save('hammer');
pose=[.34,-.22,0];
ball('a8653e',0,-51,0,80,32,61);ball('65bd52',0,-32,0,83,20,66);
box(milk,-18,20,0,4,67,4);ball(gold,-18,91,0,7);box(red,18,60,0,33,21,4);star(18,60,4,13,milk);save('island');
pose=[.46,-.13,0];
for(let i=0;i<7;i++){
 const x=46*Math.sin(i*PI/3),y=46*Math.cos(i*PI/3);
 if(i===6){ball(gold,0,0,0,21);continue}
 ball(i%2?ice:mint,x,0,y,21);
}
hoop('418691',0,-24,0,77,9,[PI/2,0,0]);
for(let j=-2;j<=2;j++)box('85b4b5',j*23,-24,0,3,3,Math.sqrt(77**2-(j*23)**2));
save('sieve');
pose=[.18,-.28,.12];
hoop(gold,-18,17,0,49,11);ball(ice,-18,17,0,43,43,9);
box(ink,48,-49,0,12,39,12,.785);box(gold,27,-29,0,14,8,14,.785);star(-18,17,10,25,white);save('lens');
pose=[.15,-.18,-.16];
ball(gold,0,0,0,83,83,16);hoop('ffeb87',0,0,12,68,6);star(0,0,18,51,'fff192');save('coin');
pose=[.15,.22,.18];
for(let i=0;i<5;i++){
 const a=i*PI/2;
 ball(i===4?mint:blue,i===4?0:58*cos(a),i===4?0:58*sin(a),i===4?21:-10,30);
}
hoop(ice,0,0,0,70,5,[.85,0,0]);save('atom');
pose=[.22,-.37,0];zoom=1;
for(let i=0;i<4;i++){
 const color=[red,blue,mint,purple][i];
 box(ink,0,-32,0,79,24,38);
 for(let j=-2;j<=2;j++){ball('577089',j*28,-32,38,12,12,6);ball(milk,j*28,-32,44,5,5,3)}
 box(color,0,-9,0,82,16,45);box(color,-10,20,0,43,22,37);
 box(ink,52,36,0,43,9,10,.28);box('4e6371',90,47,0,13,13,13,.28);
 box(ink,-10,45,0,24,6,24);star(-9,20,39,16,milk);save('tank'+i);
}
pose=[.1,-.28,-.11];
box('32b686',0,-11,0,73,71,63);
box('213951',1,52,0,76,28,64);
for(let i=-2;i<3;i++)box('213951',i*29,36,59,12,15+(i%2)*10,9);
for(let s of [-1,1]){
 ball(milk,s*32,3,61,21,21,9);ball(ink,s*32,3,70,8,10,4);
 box(ink,s*33,25,68,18,5,4,.26*s);
 box('289578',s*74,-20,0,10,18,20);
}
box(ink,0,-42,64,29,11,5);box(milk,12,-36,69,6,6,3);save('zombie');
// A bevelled, five-point laser target.
for(let i=0;i<10;i++){
  function vertex(j,scale,z,color){
    const angle=j*PI/5,r=(j%2?105:212)*scale;
    return [224+r*sin(angle),224-r*cos(angle),z,...color];
  }
  const a=vertex(i,1,500,[202,107,14]),b=vertex(i+1,1,500,[202,107,14]);
  const c=vertex(i,.89,520,[255,223,54]),d=vertex(i+1,.89,520,[255,223,54]);
  triangle(a,b,c);triangle(c,d,b);
  triangle(c,d,[224,224,580,...(i%2?[255,247,162]:[255,174,6])]);
}
save('star');
pose=[.22,.34,.18];
box('5e41ac',0,0,0,65,65,65,0);star(0,0,67,39,ice);save('prism');

// Geometry instruments, adventure and orbit
pose=[.16,-.32,0];zoom=1;
box('254b66',0,-67,0,57,13,45);
box(mint,0,-54,0,51,6,43);
for(const s of [-1,1]){
  box(milk,s*17,-8,0,6,54,6,s*.22);
  box(red,0,s*14,0,6,28,6,s*.48);
}
box(ink,0,47,0,6,29,6);
ball(red,0,73,0,15);
hoop(gold,0,65,0,34,4,[0,0,0]);
save('beacon');
pose=[.3,-.25,-.19];
for(const s of [-1,1]){
  box(s<0?gold:ink,s*29,-7,0,10,76,10,s*.4);
  box('86bdca',s*54,-67,0,5,20,5,s*.4);
}
box(ink,0,73,0,9,22,9);
ball(gold,0,51,0,29,29,13);ball(ink,0,51,12,16,16,5);
box(gold,0,-26,0,60,3,5);box(red,0,-26,0,9,11,10);
save('compass');
pose=[.33,-.48,0];
box(brown,0,-26,0,76,40,47);
box('d46725',0,26,0,76,30,47);
for(const s of [-1,1])box(gold,s*52,0,0,8,61,51);
box(gold,0,-2,0,77,6,50);
box(gold,0,-9,52,16,18,6);ball(ink,0,-8,59,6);
star(0,29,47,18);
save('chest');
pose=[.28,.12,-.33];
ball('804aef',0,0,0,61);
hoop('ffc961',0,0,0,92,10,[PI/2,0,0]);
ball(ice,76,50,0,13);
save('saturn');
pose=[.42,-.52,0];
for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
 for(let h=0;h<=(i+j>0?1:0);h++)box(h?gold:i+j<0?mint:blue,i*40,h*40-24,j*40,19,19,19);
save('mosaic');

// Grid and reaction games
pose=[.18,-.28,.12];
for(const s of [-1,1]){
 ball('26799d',s*47,28,0,43,56,13,s*-.48);
 ball('19d4d1',s*47,30,8,37,48,12,s*-.48);
 ball(milk,s*53,43,19,16,20,5);
 ball(blue,s*39,-38,0,35,37,14);
 ball(ice,s*43,-35,11,20,24,7);
 box(ink,s*14,58,6,3,26,3,s*-.47);
 ball(gold,s*25,81,7,7);
}
ball(ink,0,-7,16,14,55,15);ball(ink,0,38,16,22);face(0,37,35,8);
save('wings');
pose=[.23,-.35,-.05];
box(green,0,-55,0,77,16,67);
box('87cc53',0,-39,0,77,9,67);
box(milk,0,-10,0,45,32,37);
for(const x of [-36,36])for(const z of [-30,30]){
 box('ffbd68',x,4,z,16,44,16);
 box(red,x,52,z,19,8,19);
}
box(brown,0,-12,38,12,23,4);
box(ink,0,56,0,3,38,3);box(red,18,78,0,19,12,4);
save('castle');
pose=[.22,-.31,.12];
ball(ink,0,-48,0,86,29,79);
ball(gold,0,-35,0,83,26,75);
ball(ink,0,-22,0,73,25,67);
ball(red,0,9,0,66,53,62);
ball('ffada4',-23,43,31,18,9,9);
star(13,17,62,25,milk);
save('buzzer');
pose=[.35,.47,0];
for(const s of [-1,1]){
 box(s===1?red:blue,s*37,s*32,0,43,41,44);
 for(const x of [-1,1])for(const y of [-1,1])ball(white,s*37+x*19,s*32+y*19,45,7,7,3);
 ball(milk,s*37,s*32+42,0,10,3,10);
}
save('duodice');

// Wave 7: transformations, limits, number chains and Gaussian-plane navigation.
pose=[.4,-.52,-.12];
for(const [x,y,col] of [[-33,-32,blue],[-33,32,mint],[33,-32,gold]]){
 box(col,x,y,0,32,32,32);
 ball(milk,x,y,33,10,10,3);
}
save('elbow');
pose=[.16,-.28,-.72];
for(const s of [-1,1])ball(red,s*32,-32,0,14,37,16,s*.49);
ball(gold,0,-67,0,17,32,17);ball(milk,0,-59,0,10,25,18);
box(ink,0,-44,0,24,10,22);
ball('edf7ff',0,11,0,35,65,35);
ball(red,0,59,0,26,29,26);
ball(blue,0,18,32,20,20,7);hoop(gold,0,18,35,19,3,[0,0,0]);
ball(white,-6,25,39,5);
save('orbiter');
pose=[.15,.12,0];
for(const [x,y,col] of [[-44,10,red],[43,19,blue],[0,46,gold]]){
 box(milk,x/2,-52,-4,1.8,53,2,x/112*-1);
 ball(col,x,y,x?0:26,39,47,37);
 ball(white,x-13,y+21,x?29:56,6,10,4,-.3);
}
save('bunch');
pose=[.2,-.24,-.1];
box('f2f6ff',0,-31,0,45,29,34);box(gold,0,-52,0,42,10,38);
for(const s of [-1,1]){
 box(milk,52*s,-18,0,12,33,15,.32*s);
 box(ink,23*s,-75,0,16,14,21);
}
ball(white,0,29,0,68,62,56);
ball(ink,0,31,25,59,47,42);
ball('467cbb',-15,54,58,24,7,6,.28);
for(const s of [-1,1])ball(ice,s*19,24,65,6,10,4);
star(0,-24,35,15,red);
save('cadet');
pose=[.32,.43,.06];
box('66547e',0,-10,0,73,63,60);
box('9074a3',-15,34,10,50,37,43,-.28);
for(const [x,y,r] of [[-29,12,18],[36,-18,13],[-12,-44,8]]) ball('493753',x,y,60,r,r,5);
save('meteor');
pose=[0,-.2,.05];
hoop('23648d',0,0,0,70,18,[0,0,0]);
hoop(ice,0,0,14,66,9,[0,0,0]);
star(0,0,7,40);
save('stargate');
