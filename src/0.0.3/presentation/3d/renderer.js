// Adaptador WebGL. Recibe snapshots del mundo; no importa ni ejecuta el tick.
(() => {
  'use strict';
  class WorldRenderer3D {
    constructor(canvas){
      this.canvas=canvas;this.gl=canvas.getContext('webgl',{antialias:true,alpha:false});
      if(!this.gl)throw new Error('WebGL no está disponible. Puedes usar la vista superior o de texto.');
      const gl=this.gl;
      const shader=(type,source)=>{const result=gl.createShader(type);gl.shaderSource(result,source);gl.compileShader(result);if(!gl.getShaderParameter(result,gl.COMPILE_STATUS))throw new Error('No se pudo preparar el sombreado 3D.');return result;};
      const vertex=shader(gl.VERTEX_SHADER,'attribute vec3 aPosition;attribute vec3 aColor;uniform mat4 uMatrix;varying lowp vec3 vColor;void main(){gl_Position=uMatrix*vec4(aPosition,1.0);vColor=aColor;}');
      const fragment=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying lowp vec3 vColor;void main(){gl_FragColor=vec4(vColor,1.0);}');
      this.program=gl.createProgram();gl.attachShader(this.program,vertex);gl.attachShader(this.program,fragment);gl.linkProgram(this.program);gl.deleteShader(vertex);gl.deleteShader(fragment);
      if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw new Error('No se pudo iniciar el visor 3D.');
      this.position=gl.getAttribLocation(this.program,'aPosition');this.color=gl.getAttribLocation(this.program,'aColor');this.matrix=gl.getUniformLocation(this.program,'uMatrix');
      this.staticBuffer=gl.createBuffer();this.actorBuffer=gl.createBuffer();this.camera=null;this.staticKey=null;this.actorWorld=null;this.lost=false;
      canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.lost=true;});
      canvas.addEventListener('webglcontextrestored',()=>{this.lost=true;});
    }
    frame(world){this.camera=globalThis.WorldCamera3D.create(world);const rect=this.canvas.getBoundingClientRect();this.camera.distance*=Math.max(1,rect.height/Math.max(1,rect.width));}
    focus(position){if(this.camera){this.camera.target=[position.x+.5,0,position.y+.5];this.camera.distance=16;}}
    draw(world,{showNpcs=true,pixelRatio=1}={}){
      if(this.lost)throw new Error('Se perdió el contexto 3D. Recarga el visor para recuperarlo.');
      const frameId=world.id+':'+world.width+':'+world.height;
      if(!this.camera||this.worldId!==frameId){this.frame(world);this.worldId=frameId;}
      const gl=this.gl,rect=this.canvas.getBoundingClientRect(),ratio=Math.max(1,Math.min(2,pixelRatio));
      const width=Math.max(1,Math.round(rect.width*ratio)),height=Math.max(1,Math.round(rect.height*ratio));
      if(this.canvas.width!==width||this.canvas.height!==height){this.canvas.width=width;this.canvas.height=height;}
      const key=world.id+':'+world.width+':'+world.height+':'+world.tiles.join('')+':'+JSON.stringify(world.simulation.objects);
      if(key!==this.staticKey){const data=globalThis.WorldScene3D.terrain(world);gl.bindBuffer(gl.ARRAY_BUFFER,this.staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);this.staticCount=data.length/6;this.staticKey=key;}
      if(this.actorWorld!==world||this.showNpcs!==showNpcs){const data=globalThis.WorldScene3D.actors(world,{showNpcs});gl.bindBuffer(gl.ARRAY_BUFFER,this.actorBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);this.actorCount=data.length/6;this.actorWorld=world;this.showNpcs=showNpcs;}
      this.transform=globalThis.WorldCamera3D.matrix(this.camera,width/height);
      gl.viewport(0,0,width,height);gl.clearColor(.045,.065,.09,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(this.program);gl.uniformMatrix4fv(this.matrix,false,this.transform);
      const draw=(buffer,count)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(this.position);gl.vertexAttribPointer(this.position,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(this.color);gl.vertexAttribPointer(this.color,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,count);};
      draw(this.staticBuffer,this.staticCount);draw(this.actorBuffer,this.actorCount);
      return this.transform;
    }
    dispose(){const gl=this.gl;gl.deleteBuffer(this.staticBuffer);gl.deleteBuffer(this.actorBuffer);gl.deleteProgram(this.program);}
  }
  globalThis.WorldRenderer3D=WorldRenderer3D;
})();
