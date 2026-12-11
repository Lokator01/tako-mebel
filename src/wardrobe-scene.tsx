import {useEffect,useRef} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {bayGeometry,doorCount,mirroredDoor,swingLeavesPerBay} from './pricing';
import type {Wardrobe,Tone} from './pricing';
import {swatch} from './catalog';
import type {LightMode,Room,SceneCommand} from './configurator';
type View='outside'|'inside'|'hidden';
type Panel={pivot:T.Group; index:number; sliding:boolean; closed:number; open:number};
type SceneState={update:(w:Wardrobe)=>void;view:(v:View)=>void;options:(room:Room,lighting:LightMode,bay:number)=>void;command:(c:SceneCommand)=>void;dispose:()=>void};
const finishes:Record<Tone,string>={walnut:'#67452e',oak:'#ad8051',light:'#c5a67c',smoked:'#614d40',cashmere:'#b5a494',milk:'#e2d9c9',graphite:'#44423e',olive:'#61624e',gray:'#8c7d72',mirror:'#d6d5d0'};
const woods=new Set<Tone>(['walnut','oak','light','smoked']);
function createScene(host:HTMLElement,w0:Wardrobe,fail:()=>void):SceneState{
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
  if(!context)throw new Error('WebGL2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'low-power'});
  const small=matchMedia('(max-width: 700px)').matches;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,small?1.35:1.75));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  renderer.domElement.setAttribute('aria-label','Интерактивная трёхмерная модель шкафа');
  host.append(renderer.domElement);
  const scene=new T.Scene();scene.background=new T.Color('#c3b4a2');scene.fog=new T.Fog('#c3b4a2',12,28);
  const camera=new T.PerspectiveCamera(36,1,.05,60);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enablePan=false;controls.enableDamping=true;controls.dampingFactor=.13;
  controls.maxPolarAngle=Math.PI*.48;controls.minPolarAngle=.67;
  // Buttons and two-finger pinch zoom on touch. Mouse wheel requires Ctrl so the page remains scrollable.
  controls.enableZoom=false;
  renderer.domElement.style.touchAction='pan-y';
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,.06);
  scene.environment=environment.texture;scene.environmentIntensity=.75;room.dispose();pmrem.dispose();
  const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:'#b7aa9a',roughness:.89}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  scene.add(new T.HemisphereLight('#fff0dd','#8e7c6a',1.65));
  const key=new T.DirectionalLight('#fff3e3',2.45);key.position.set(3.1,5.2,4.2);key.castShadow=true;
  key.shadow.mapSize.set(small?768:1536,small?768:1536);key.shadow.camera.left=-3.5;key.shadow.camera.right=3.5;key.shadow.camera.top=3.6;key.shadow.camera.bottom=-3.2;
  key.shadow.normalBias=.018;key.shadow.bias=-.0002;key.shadow.radius=4;scene.add(key);
  const side=new T.DirectionalLight('#fff7ee',.75);side.position.set(-4,3,-2);scene.add(side);
  const roots=new T.Group();scene.add(roots);
  const walls=new T.Group();scene.add(walls);
  const metal=new T.MeshStandardMaterial({color:'#615449',roughness:.34,metalness:.78});
  const dark=new T.MeshStandardMaterial({color:'#2b241e',roughness:.78});
  const stripe=new T.MeshStandardMaterial({color:'#b8a896',emissive:'#ffe4b2',emissiveIntensity:0});
  const wash=new T.PointLight('#ffdea8',0,2,2);scene.add(wash);
  const mirror=new T.MeshStandardMaterial({color:'#f0eeea',roughness:.085,metalness:1,envMapIntensity:1.35});
  const frameMetal=new T.MeshStandardMaterial({color:'#39312b',roughness:.4,metalness:.64});
  const wallFinish=new T.MeshStandardMaterial({color:'#514940',roughness:.9});
  const highlight=new T.MeshStandardMaterial({color:'#ab7842',roughness:.75,transparent:true,opacity:.27});
  const edge=new T.BoxGeometry(1,1,1);
  const interior=new T.MeshStandardMaterial({color:'#a08469',roughness:.72});
  const finish=new T.MeshStandardMaterial({color:finishes[w0.tone],roughness:.57,metalness:0});
  const maps=new Map<Tone,T.Texture>();const loader=new T.TextureLoader();
  let current=w0,view:View='outside',panels:Panel[]=[],frame=0,last=0,stopped=false,span=1,roomMode:Room='studio',lightMode:LightMode='auto',selected=-1;
  let slideOverride:number|null|undefined;
  let drawers=new Map<string,T.Group>(),markers:T.Mesh[]=[];
  const openDrawers=new Set<string>();
  const geometry=new Map<string,T.BufferGeometry>(),usedGeometry=new Set<string>(),picked=new Set<number>();
  const draw=()=>{if(!stopped&&!frame)frame=requestAnimationFrame(render);};
  function render(now:number){
    frame=0;const dt=Math.min(.05,(now-last)/1000||.016);last=now;
    let animating=false;
    const activeSlide=slideOverride===undefined?(view==='inside'?0:null):slideOverride;
    const slideBusy=panels.some(panel=>panel.sliding&&panel.index!==activeSlide&&Math.abs(panel.pivot.position.x-panel.closed)>.002);
    for(const door of panels){
      door.pivot.visible=view!=='hidden';
      const open=door.sliding
        ? !slideBusy&&activeSlide===door.index
        : (view==='inside')!==picked.has(door.index);
      const target=open?door.open:door.closed;
      if(door.sliding){
        if(Math.abs(door.pivot.position.x-target)>.0005){door.pivot.position.x=reduced?target:T.MathUtils.damp(door.pivot.position.x,target,9,dt);animating=true;}
      }else if(Math.abs(door.pivot.rotation.y-target)>.0005){
        door.pivot.rotation.y=reduced?target:T.MathUtils.damp(door.pivot.rotation.y,target,9,dt);animating=true;
      }
    }
    for(const [id,drawer] of drawers){
      const open=openDrawers.has(id)&&(view!=='outside'||picked.size>0||activeSlide!==null);
      const target=open?Math.min(.34,current.d/1000*.62):0;
      if(Math.abs(drawer.position.z-target)>.0005){drawer.position.z=reduced?target:T.MathUtils.damp(drawer.position.z,target,12,dt);animating=true;}
    }
    const lighting=current.light&&(lightMode==='on'||lightMode==='auto'&&(view!=='outside'||picked.size>0||activeSlide!==null));
    stripe.emissiveIntensity=lighting?2.8:0;wash.intensity=lighting?5:0;
    for(const [i,marker] of markers.entries()) marker.visible=i===selected;
    const moved=controls.update();
    try {renderer.render(scene,camera);}catch{stopped=true;fail();}
    if(animating||moved)draw();
  }
  function resize(){
    const width=host.clientWidth,height=host.clientHeight;
    if(!width||!height)return;
    const oldAspect=camera.aspect;camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height,false);
    if(Math.abs(oldAspect-camera.aspect)>.01)frameCamera(false);
    draw();
  }
  function frameCamera(reset:boolean,front=false){
    const corner=current.shape==='corner'?current.returnWidth/1000:0;
    const target=new T.Vector3(0,current.h/2000,corner*.17);
    const offset=camera.position.clone().sub(controls.target);
    if(reset||offset.length()<.1)offset.set(front?0:1.65,front?0.25:.85,front?4:3.85);
    const horizontal=current.w/1000+current.d/1500+corner*.43;
    const vertical=current.h/1000+current.d/1600;
    const size=Math.max(vertical,horizontal/Math.max(.4,camera.aspect));
    const distance=size/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))*1.21;
    const ratio=reset?1:T.MathUtils.clamp(offset.length()/span,.72,1.8);
    span=distance;controls.target.copy(target);
    controls.minDistance=Math.max(2.15,span*.58);controls.maxDistance=span*2;
    camera.position.copy(target).add(offset.setLength(distance*ratio));controls.update();draw();
  }
  function mesh(parent:T.Group,x:number,y:number,z:number,sx:number,sy:number,sz:number,mat:T.Material,grain:'vertical'|'horizontal'='vertical'){
    const id=[sx,sy,sz,grain].map(v=>typeof v==='number'?v.toFixed(5):v).join('/');
    usedGeometry.add(id);
    let g=geometry.get(id);
    if(!g){
      g=new RoundedBoxGeometry(sx,sy,sz,1,Math.min(.0017,sz/4,sx/4,sy/4));
      const uv=g.getAttribute('uv'),norm=g.getAttribute('normal'),pos=g.getAttribute('position');
      for(let i=0;i<uv.count;i++){
        const nx=Math.abs(norm.getX(i)),ny=Math.abs(norm.getY(i)),nz=Math.abs(norm.getZ(i));
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        if(ny>nx&&ny>nz)uv.setXY(i,z/.6+.5,x/2.5+.5);
        else if(grain==='horizontal')uv.setXY(i,y/.6+.5,(nz>=nx?x:z)/2.5+.5);
        else uv.setXY(i,(nz>=nx?x:z)/.72+.5,y/2.8+.5);
      }
      geometry.set(id,g);
    }
    const m=new T.Mesh(g,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  function updateRoom(){
    walls.clear();
    if(roomMode==='studio'){
      scene.background=new T.Color('#c3b4a2');scene.fog=new T.Fog('#c3b4a2',12,28);
      return;
    }
    scene.background=new T.Color('#796b5e');scene.fog=new T.Fog('#796b5e',13,28);
    const w=current.w/1000,h=current.h/1000,d=current.d/1000, gap=current.ceilingGap/1000;
    function wall(x:number,y:number,z:number,sx:number,sy:number,sz:number){
      const m=new T.Mesh(edge,wallFinish);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.receiveShadow=true;walls.add(m);
    }
    wall(0,(h+gap+.35)/2,-d/2-.085,w+2.6,h+gap+.35,.16);
    if(current.shape==='corner')wall(w/2+.084,1.42,current.returnWidth/2000-.19,.16,2.84,current.returnWidth/1000+.2);
    if(roomMode==='niche'){
      wall(0,h+gap+.085,0,w+.34,.17,d+.19);
      wall(-w/2-.089,(h+gap)/2,0,.17,h+gap,d+.17);
      if(current.shape!=='corner')wall(w/2+.089,(h+gap)/2,0,.17,h+gap,d+.17);
    }
  }
  function update(w:Wardrobe){
    const resizeNeeded=w.w!==current.w||w.h!==current.h||w.d!==current.d||w.shape!==current.shape||w.returnWidth!==current.returnWidth;
    if(w.doors!==current.doors||doorCount(w)!==doorCount(current)){picked.clear();slideOverride=undefined;}
    const oldPanels=panels,oldDrawers=drawers;
    const sameDoors=w.doors===current.doors&&doorCount(w)===doorCount(current);
    current=w;roots.clear();usedGeometry.clear();panels=[];
    drawers=new Map();markers=[];
    const width=w.w/1000,h=w.h/1000,d=w.d/1000,t=.018,plinth=w.supportHeight/1000;
    const half=width/2, z=d/2, all=width-t*2;
    finish.color.set(finishes[w.tone]);finish.map=null;
    if(woods.has(w.tone)){
      let map=maps.get(w.tone);
      if(!map){
        map=loader.load(swatch(w.tone),()=>draw(),undefined,()=>draw());
        map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
        map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());maps.set(w.tone,map);
      }
      finish.map=map;finish.color.set(w.tone==='walnut'?'#ddd1c6':'#ffffff');
    }
    finish.needsUpdate=true;
    const shell=finish;
    wash.position.set(0,h-.19,z+.16);
    mesh(roots,-half+t/2,h/2+plinth/2,0,t,h-plinth,d,shell);
    mesh(roots,half-t/2,h/2+plinth/2,0,t,h-plinth,d,shell);
    if(w.construction==='case'){
      mesh(roots,0,h-t/2,0,all,t,d,shell,'horizontal');
      mesh(roots,0,(h+plinth)/2,-z+.004,all,h-plinth-t*2,.008,interior);
    }else{
      mesh(roots,0,h-t/2,z-.027,all,t,.054,shell,'horizontal');
      mesh(roots,0,h-t/2,-z+.027,all,t,.054,shell,'horizontal');
    }
    mesh(roots,0,plinth+t/2,0,all,t,d,shell,'horizontal');
    function supports(parent:T.Group,sx:number,depth:number){
      const count=Math.max(2,Math.ceil(sx/.78)+1);
      for(let i=0;i<count;i++){
        const x=(sx-.112)*(i/(count-1)-.5);
        for(const z of [-depth/2+.07,depth/2-.07]){
          mesh(parent,x,plinth/2,z,.046,plinth,.046,metal);
          mesh(parent,x,.009,z,.065,.016,.063,dark);
        }
      }
      if(w.plinth){
        mesh(parent,0,plinth/2,depth/2-.045,sx-.024,plinth,.019,shell,'horizontal');
        for(const x of [-sx/2+.024,sx/2-.024])mesh(parent,x,plinth/2,0,.019,plinth,depth-.108,shell);
      }
    }
    supports(roots,width,d);
    const bay=(all-t*(w.count-1))/w.count;
    w.bays.forEach((b,i)=>{
      const x=-half+t+bay/2+i*(bay+t);
      const innerFront=z-.03;
      const packing=bayGeometry(w,b);
      const loftY=packing.loftY/1000;
      const rodY=packing.rodY/1000;
      if(i)mesh(roots,x-bay/2-t/2,(h+plinth)/2,0,t,h-plinth-2*t,d-.022,interior);
      if(b.loft)mesh(roots,x,loftY,0,bay,t,d-.048,interior,'horizontal');
      if(b.rod){
        const key='rod-'+bay.toFixed(5);usedGeometry.add(key);
        let rodG=geometry.get(key);
        if(!rodG){rodG=new T.CylinderGeometry(.012,.012,bay-.044,18);geometry.set(key,rodG);}
        const rod=new T.Mesh(rodG,metal);
        rod.position.set(x,rodY,0);rod.rotation.z=Math.PI/2;rod.castShadow=true;roots.add(rod);
        for(const sign of [-1,1])mesh(roots,x+sign*(bay/2-.013),rodY,0,.026,.034,.036,metal);
      }
      markers.push(mesh(roots,x,plinth+t+.003,0,bay-.005,.005,d-.055,highlight,'horizontal'));
      for(const y of packing.shelves){
        mesh(roots,x,y/1000,0,bay-.003,t,d-.055,interior,'horizontal');
        if(bay>.95)mesh(roots,x,y/1000-.019,z-.071,bay-.031,.021,.022,metal,'horizontal');
      }
      for(let j=0;j<b.drawers;j++){
        const y=packing.drawerBase/1000+.205*j+.102,id=i+':'+j;
        const drawer=new T.Group();drawer.position.z=oldDrawers.get(id)?.position.z??0;
        drawer.userData.drawer=id;roots.add(drawer);drawers.set(id,drawer);
        mesh(drawer,x,y,innerFront-.012,bay-.01,.201,.022,interior,'horizontal');
        mesh(drawer,x,y+.035,innerFront+.004,Math.min(.15,bay*.48),.013,.018,metal,'horizontal');
        for(const sign of [-1,1])mesh(drawer,x+sign*(bay/2-.019),y-.041,-.015,.013,.105,d-.093,interior);
        mesh(drawer,x,y-.088,-.015,bay-.046,.012,d-.093,interior,'horizontal');
      }
      if(w.light)mesh(roots,x,h-.039,z-.066,bay-.028,.007,.013,stripe,'horizontal');
    });
    const leaves=doorCount(w),sliding=w.doors==='slide', pitch=width/leaves;
    const doorWidth=pitch+(sliding?.014:-.004);
    const doorH=h-plinth-(sliding?.042:.007);
    if(sliding){
      for(const depth of [.023,.066])for(const y of [plinth+.009,h-.012])mesh(roots,0,y,z+depth,width,.014,.013,metal,'horizontal');
    }
    for(let i=0;i<leaves;i++){
      const pivot=new T.Group();roots.add(pivot);
      const sign=sliding||swingLeavesPerBay(w)>1?(i%2===0?1:-1):1;
      const left=-half+i*pitch;
      const closed=sliding?left+pitch/2:left+(sign<0?pitch-.002:.002);
      pivot.position.set(closed,plinth+(h-plinth)/2,z+(sliding?.023+(i%2)*.043:.011));
      const x=sliding?0:sign*doorWidth/2;
      const inset=mirroredDoor(w,i);
      const door=mesh(pivot,x,0,0,doorWidth,doorH,.019,inset?frameMetal:finish);
      door.userData.door=i;
      if(inset)mesh(pivot,x,0,.011,doorWidth-.064,doorH-.068,.006,mirror).userData.door=i;
      const rearTrack=sliding&&i%2===0;
      const handle=mesh(pivot,x+sign*(doorWidth/2-(inset?.021:.045)),-.18,rearTrack?.011:.022,.013,sliding?doorH-.025:.27,rearTrack?.006:.022,metal);
      handle.userData.door=i;
      const move=sliding?(i===leaves-1?-pitch:pitch):-sign*1.51;
      panels.push({pivot,index:i,sliding,closed:sliding?closed:0,open:sliding?closed+move:move});
      if(sameDoors&&oldPanels[i]){
        if(sliding){const previous=oldPanels[i];const fraction=T.MathUtils.clamp((previous.pivot.position.x-previous.closed)/(previous.open-previous.closed),0,1);pivot.position.x=closed+fraction*move;}
        else pivot.rotation.y=oldPanels[i].pivot.rotation.y;
      }
    }
    if(w.shape==='corner'){
      const sideLength=(w.returnWidth-w.d)/1000,sideRoot=new T.Group();roots.add(sideRoot);
      sideRoot.rotation.y=-Math.PI/2;sideRoot.position.set(half-d/2,0,z+sideLength/2);
      supports(sideRoot,sideLength,d);
      for(const sx of [-sideLength/2+t/2,sideLength/2-t/2])mesh(sideRoot,sx,(h+plinth)/2,0,t,h-plinth,d,shell);
      mesh(sideRoot,0,plinth+t/2,0,sideLength-2*t,t,d,shell,'horizontal');
      mesh(sideRoot,0,h-t/2,0,sideLength-2*t,t,d,shell,'horizontal');
      if(w.construction==='case')mesh(sideRoot,0,(h+plinth)/2,-d/2+.005,sideLength-2*t,h-plinth-2*t,.009,interior);
      const leaves=Math.ceil(sideLength/.60),piece=sideLength/leaves;
      for(let i=0;i<leaves;i++){
        const x=-sideLength/2+i*piece;
        if(i)mesh(sideRoot,x,(h+plinth)/2,0,t,h-plinth-2*t,d-.015,interior);
        for(const level of [.24,.46,.68,.85])mesh(sideRoot,x+piece/2,plinth+(h-plinth)*level,0,piece-t,t,d-.045,interior,'horizontal');
        const pivot=new T.Group(),index=panels.length;
        sideRoot.add(pivot);pivot.position.set(x+.003,(h+plinth)/2,d/2+.012);
        mesh(pivot,piece/2,0,0,piece-.005,h-plinth-.009,.019,finish).userData.door=index;
        mesh(pivot,piece-.052,-.15,.023,.013,.24,.02,metal).userData.door=index;
        if(sameDoors&&oldPanels[index])pivot.rotation.y=oldPanels[index].pivot.rotation.y;
        panels.push({pivot,index,sliding:false,closed:0,open:-1.45});
      }
    }
    for(const [key,g] of geometry)if(!usedGeometry.has(key)){g.dispose();geometry.delete(key);}
    updateRoom();
    if(resizeNeeded)frameCamera(false);
    draw();
  }
  const pointer=new T.Vector2(),ray=new T.Raycaster();
  let start=[0,0];
  const down=(e:PointerEvent)=>{start=[e.clientX,e.clientY];};
  const up=(e:PointerEvent)=>{
    if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObject(roots,true).find(({object})=>object.visible&&object.parent?.visible);
    const id=hit?.object.parent?.userData.drawer;
    if(typeof id==='string'){if(openDrawers.has(id))openDrawers.delete(id);else openDrawers.add(id);draw();return;}
    const index=hit?.object.userData.door;
    if(typeof index==='number'){
      if(panels[index]?.sliding){
        const active=slideOverride===undefined?(view==='inside'?0:null):slideOverride;
        slideOverride=active===index?null:index;
      }else if(picked.has(index))picked.delete(index);
      else picked.add(index);
      draw();
    }
  };
  function zoom(factor:number){
    const delta=camera.position.clone().sub(controls.target);const distance=T.MathUtils.clamp(delta.length()*factor,controls.minDistance,controls.maxDistance);
    camera.position.copy(controls.target).add(delta.setLength(distance));controls.update();draw();
  }
  const wheel=(e:WheelEvent)=>{e.preventDefault();zoom(e.deltaY>0?1.1:.91);};
  let touchDistance=0;
  const touch=(e:TouchEvent)=>{
    if(e.touches.length!==2){touchDistance=0;return;}
    const next=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
    if(touchDistance&&e.cancelable){e.preventDefault();zoom(touchDistance/next);}
    touchDistance=next;
  };
  const lost=(e:Event)=>{e.preventDefault();fail();};
  renderer.domElement.addEventListener('webglcontextlost',lost);
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointerup',up);
  renderer.domElement.addEventListener('wheel',wheel,{passive:false});
  renderer.domElement.addEventListener('touchmove',touch,{passive:false});renderer.domElement.addEventListener('touchend',touch);
  controls.addEventListener('change',draw);
  const observer=new ResizeObserver(resize);observer.observe(host);
  resize();frameCamera(true);update(w0);
  return {update,view(v){view=v;picked.clear();slideOverride=undefined;if(v==='outside')openDrawers.clear();draw();},options(room,lighting,bay){
    if(roomMode!==room){roomMode=room;updateRoom();}lightMode=lighting;selected=bay;draw();
  },command(c){
    if(c.kind==='front'||c.kind==='reset')frameCamera(true,c.kind==='front');
    else if(c.kind==='drawers'){
      const ids=[...drawers.keys()].filter(id=>id.startsWith(selected+':'));
      const close=ids.some(id=>openDrawers.has(id));
      for(const id of ids){if(close)openDrawers.delete(id);else openDrawers.add(id);}
      draw();
    }
    else zoom(c.kind==='in'?.83:1.2);
  },dispose(){
    stopped=true;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
    renderer.domElement.removeEventListener('webglcontextlost',lost);
    geometry.forEach(g=>g.dispose());maps.forEach(m=>m.dispose());environment.dispose();
    for(const mat of [metal,dark,stripe,finish,mirror,frameMetal,interior,wallFinish,highlight,ground.material])mat.dispose();
    edge.dispose();
    ground.geometry.dispose();key.shadow.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  }};
}
export default function Scene({config,view,command,room,lighting,selectedBay,onFailure}:{config:Wardrobe;view:View;command:SceneCommand|null;room:Room;lighting:LightMode;selectedBay:number;onFailure:()=>void}){
  const host=useRef<HTMLDivElement>(null), state=useRef<SceneState|null>(null), initial=useRef(config), failure=useRef(onFailure);
  failure.current=onFailure;
  useEffect(()=>{
    const canvas=host.current;
    if(!canvas)return;
    try{state.current=createScene(canvas,initial.current,()=>failure.current());}catch{failure.current();}
    return ()=>{state.current?.dispose();state.current=null;};
  },[]);
  useEffect(()=>{const frame=requestAnimationFrame(()=>state.current?.update(config));return ()=>cancelAnimationFrame(frame);},[config]);
  useEffect(()=>state.current?.view(view),[view]);
  useEffect(()=>state.current?.options(room,lighting,selectedBay),[room,lighting,selectedBay]);
  useEffect(()=>{if(command)state.current?.command(command);},[command]);
  return <div ref={host} className="scene-canvas"/>;
}
