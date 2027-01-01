// Bake lit fruit sprites once per page. All boards share the same textures.
window.OrchardArt=(()=>{
  const names=['블루베리','포도','딸기','체리','귤','레몬','사과','배','복숭아','파인애플','수박'];
  const colors=[
    [72,117,245],[160,75,231],[255,61,91],[217,14,56],[255,128,14],[255,216,20],
    [245,45,29],[167,212,36],[255,143,128],[255,178,19],[71,197,91]
  ];
  const cache=[];
  function sprite(n){
    if(cache[n])return cache[n];
    const image=document.createElement('canvas');
    image.width=image.height=216;
    const c=image.getContext('2d'),pixels=c.createImageData(216,216);
    // Hemisphere normals, soft key light, warm bounce and a glossy rim.
    for(let j=0;j<216;j++)for(let i=0;i<216;i++){
      const y=(j-116)/83;
      let x=(i-108)/83;
      if(n===2)x/=1-y*.18;
      if(n===7)x/=1+.18*y-.12*Math.cos(4*y+1);
      const z2=1-x*x-y*y;
      if(z2<0)continue;
      const z=Math.sqrt(z2),u=Math.atan2(x,z),v=Math.asin(y);
      const l=Math.max(0,-.48*x-.64*y+.6*z);
      const spec=Math.max(0,-.36*x-.42*y+.833*z)**34;
      let tone=.60+.62*l+.12*y*y+.17*(1-z)**4;
      if(n===10)tone*=.77+.23*Math.tanh(4*Math.sin(10*u+Math.sin(17*v)*.28));
      if(n===9)tone*=.94+.06*Math.cos(16*(u+v))*Math.cos(16*(u-v));
      if(n===4||n===7)tone+=.028*Math.sin(i*127+j*379);
      if(n===8)tone-=.17*Math.exp(-((x+.13-.2*y*y)**2)*150)*Math.abs(y);
      for(let k=0;k<3;k++){
        const base=colors[n][k],shine=spec*.72+.13*l*l+.12*(1-z)**5;
        pixels.data[4*(j*216+i)+k]=base*tone*(1-shine)+255*shine+[22,6,21][k]*Math.max(0,y);
      }
      pixels.data[4*(j*216+i)+3]=Math.min(255,z*2500);
    }
    c.putImageData(pixels,0,0);
    c.translate(108,116);c.lineCap='round';
    const ellipse=(x,y,a,b,color,rot=0)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,rot,0,Math.PI*2);c.fill();
    };
    const path=(d,color,w=0)=>{
      const p=new Path2D(d);
      if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke(p)}
      else{c.fillStyle=color;c.fill(p)}
    };
    function leaf(x,y,angle,size){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
      const g=c.createLinearGradient(0,-22,0,19);
      g.addColorStop(0,'#daf75b');g.addColorStop(.45,'#79cc22');g.addColorStop(.52,'#44ae22');g.addColorStop(1,'#147743');
      path('M0 0Q19 -37 63 -5Q26 29 0 0',g);
      path('M2 0 Q24 -4 49 -4','#dbf792',1.5);c.restore();
    }
    if(n===1){
      for(const [x,y,r] of [[-47,-32,31],[3,-50,32],[49,-24,31],[-53,15,28],[47,16,27],[-27,48,28],[22,53,28],[0,4,55]]){
        const g=c.createRadialGradient(x-r*.4,y-r*.6,0,x,y,r);
        g.addColorStop(0,'#e5afff');g.addColorStop(.55,'#a755eb');g.addColorStop(1,'#6722af');
        ellipse(x,y,r,r,g);ellipse(x-r*.38,y-r*.5,r*.22,r*.12,'#fff9',-.55);
      }
    }
    if(n===2||n===9){
      for(let row=-2;row<=2;row++)for(let j=-3;j<=3;j++){
        const x=21*j+(row%2)*10,y=25*row;
        if(x*x+y*y>4800||Math.abs(x)<53&&Math.abs(y)<31)continue;
        ellipse(x,y,3.1,5.6,n===2?'#ffde76':'#c27615',x/100);
      }
    }
    ellipse(-39,-47,18,8,'#ffffffa6',-.64);
    ellipse(-56,-27,5,4,'#fffd');
    ellipse(1,-70,31,8,'#521c432f');
    if(n===0){
      for(let a=0;a<5;a++){
        c.save();c.translate(0,-67);c.rotate(a*2*Math.PI/5);
        path('M-13 1Q-4 -10 1 -27Q4 -10 13 1','#2b3989');c.restore();
      }
      ellipse(1,-67,12,8,'#253576');ellipse(0,-66,7,4,'#6d89ef');
    }else if(n===2||n===9){
      for(const a of [-2.9,-.16,-2.27,-.96,-1.48])leaf(0,-69,a,a===-1.48?.68:.81);
    }else{
      path(n===3?'M2 -71 Q5 -104 39 -110':'M0 -71 Q-6 -86 8 -101','#664129',8);
      leaf(0,-76,-.34,.89);
      if(n!==3&&n!==6)leaf(0,-75,-2.7,.67);
    }
    const dark='#351c32';
    for(const s of [-1,1]){
      ellipse(43*s,22,14,7,'#ff70889c');
      if(n===4||n===8||n===10){
        c.save();c.translate(s*28,4);path('M-9 3 Q0 -12 9 3',dark,5);c.restore();
      }else{
        ellipse(28*s,2,7.5,11,dark);ellipse(28*s-2,-2,2.8,3.6,'white');
      }
    }
    if([1,4,8,10].includes(n)){
      path('M-13 13 Q0 17 13 13 C13 37 -13 37 -13 13',dark);
      ellipse(0,25,7,3.8,'#ff808b');
    }else path('M-10 15 Q0 28 10 15',dark,4.5);
    cache[n]=image;return image;
  }
  function icon(n){
    const el=document.createElement('canvas');el.width=el.height=128;
    el.setAttribute('role','img');el.setAttribute('aria-label',names[n]);
    el.getContext('2d').drawImage(sprite(n),0,0,128,128);
    return el;
  }
  function ball(c,x,y,n,r,stretch=1){
    c.save();c.translate(x,y);c.scale(1/stretch,stretch);
    const scale=r/83;
    c.drawImage(sprite(n),-108*scale,-116*scale,216*scale,216*scale);
    c.restore();
  }
  return {ball,icon,names};
})();
