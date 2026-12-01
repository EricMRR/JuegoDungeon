// Cámara y matrices del visor; no cambian las coordenadas de la partida.
(() => {
  'use strict';
  const normalize=v=>{const d=Math.hypot(...v)||1;return v.map(n=>n/d);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
  function multiply(a,b){const out=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];return out;}
  function create(world){return {target:[world.width/2,0,world.height/2],yaw:-Math.PI/4,pitch:Math.PI/3,distance:Math.max(world.width,world.height)*1.25};}
  function matrix(camera,aspect){
    const radius=Math.cos(camera.pitch)*camera.distance;
    const eye=[camera.target[0]+Math.sin(camera.yaw)*radius,camera.target[1]+Math.sin(camera.pitch)*camera.distance,camera.target[2]+Math.cos(camera.yaw)*radius];
    const z=normalize(eye.map((n,i)=>n-camera.target[i])),x=normalize(cross([0,1,0],z)),y=cross(z,x);
    const view=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
    const f=1/Math.tan(Math.PI/8),near=.05,far=4000;
    const projection=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
    return multiply(projection,view);
  }
  function project(position,transform,width,height){
    const v=[position.x+.5,1.25,position.y+.5,1],clip=[0,0,0,0];
    for(let r=0;r<4;r++)for(let c=0;c<4;c++)clip[r]+=transform[c*4+r]*v[c];
    if(clip[3]<=0)return null;
    const x=clip[0]/clip[3],y=clip[1]/clip[3],z=clip[2]/clip[3];
    return Math.abs(x)>1||Math.abs(y)>1||Math.abs(z)>1?null:{x:(x+1)*width/2,y:(1-y)*height/2};
  }
  function orbit(camera,dx,dy){camera.yaw-=dx*.007;camera.pitch=Math.max(.25,Math.min(1.48,camera.pitch+dy*.007));}
  function zoom(camera,delta){camera.distance=Math.max(3,Math.min(800,camera.distance*Math.exp(delta*.001)));}
  function pan(camera,dx,dy){const scale=camera.distance*.0015;camera.target[0]+=(-dx*Math.cos(camera.yaw)+dy*Math.sin(camera.yaw))*scale;camera.target[2]+=(dx*Math.sin(camera.yaw)+dy*Math.cos(camera.yaw))*scale;}
  globalThis.WorldCamera3D=Object.freeze({create,matrix,project,orbit,zoom,pan});
})();
