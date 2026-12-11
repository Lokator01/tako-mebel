import {useEffect,useRef} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {kitchenPlan,overlapsKitchenWindow,runPose,upperCabinetHeight,wallSwitchPosition} from './pricing';
import {opening} from './kitchen-layout';
import type {Kitchen,KitchenModule,Tone} from './pricing';
import {swatch} from './catalog';
import type {SceneCommand} from './configurator';

type Moving={id:string;group:T.Group;axis:'hinge'|'slide'|'lift';fold?:T.Group;closed:number;open:number};
type State={update:(k:Kitchen,wall:boolean)=>void;inside:(open:boolean)=>void;command:(c:SceneCommand)=>void;exportModel:()=>Promise<ArrayBuffer>;dispose:()=>void};
const finishes:Record<Tone,string>={walnut:'#674a35',oak:'#b48959',light:'#cab291',smoked:'#605044',cashmere:'#b5a798',milk:'#e0d9c9',graphite:'#494844',olive:'#6f7054',gray:'#8e8175',mirror:'#d7d4ca'};
const textureTones=new Set(['walnut','oak','light','smoked']);
const wooden=(tone:Tone)=>textureTones.has(tone);
const tall=(kind:KitchenModule['kind'])=>kind==='tower'||kind==='fridge'||kind==='microwave';
const topHeight=.037, base=.108;
const bowlDepth=.187;

function bowlOutline(width:number,depth:number,round:boolean){
  const shape=new T.Shape();
  if(round){shape.absellipse(0,0,width/2,depth/2,0,Math.PI*2,false);return shape;}
  const x=width/2,z=depth/2,r=Math.min(.042,x/2,z/2);
  shape.moveTo(-x+r,-z);
  shape.lineTo(x-r,-z);shape.quadraticCurveTo(x,-z,x,-z+r);
  shape.lineTo(x,z-r);shape.quadraticCurveTo(x,z,x-r,z);
  shape.lineTo(-x+r,z);shape.quadraticCurveTo(-x,z,-x,z-r);
  shape.lineTo(-x,-z+r);shape.quadraticCurveTo(-x,-z,-x+r,-z);
  return shape;
}

function sinkBowl(width:number,depth:number,round:boolean){
  const segments=48,positions=[0,-bowlDepth,0],indices:number[]=[];
  const profile=[
    {scale:.73,level:-bowlDepth},{scale:.81,level:-.176},{scale:.86,level:-.148},
    {scale:.96,level:.020},{scale:1,level:.038},{scale:1.04,level:.043},{scale:1.078,level:.039},
  ];
  for(const {scale,level} of profile){
    const points=bowlOutline(width*scale,depth*scale,round).getSpacedPoints(segments);
    for(const point of points.slice(0,segments))positions.push(point.x,level,-point.y);
  }
  for(let i=0;i<segments;i++){
    const next=(i+1)%segments;
    indices.push(0,1+i,1+next);
    for(let row=0;row<profile.length-1;row++){
      const a=1+row*segments,b=a+segments;
      indices.push(a+i,b+i,b+next,a+i,b+next,a+next);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

function buildStudio(host:HTMLDivElement, initial:Kitchen, fail:()=>void,toggleLight:()=>void,pickCabinet:(id:string)=>boolean):State {
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
  if(!context)throw new Error('WebGL2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,powerPreference:'low-power'});
  const small=matchMedia('(max-width: 700px)').matches;
  const noMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,small?1.15:1.65));
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  canvas.setAttribute('aria-label','Интерактивная трёхмерная модель кухни');
  host.append(canvas);
  const scene=new T.Scene();
  scene.background=new T.Color('#a99b8c');scene.fog=new T.Fog('#a99b8c',18,45);
  const camera=new T.PerspectiveCamera(38,1,.05,70);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=true;controls.enableDamping=true;controls.dampingFactor=.15;
  controls.minPolarAngle=.23;controls.maxPolarAngle=Math.PI*.488;
  controls.enableZoom=true;controls.zoomToCursor=true;controls.zoomSpeed=.8;
  controls.screenSpacePanning=true;
  canvas.style.touchAction='none';

  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,.06);
  scene.environment=environment.texture;scene.environmentIntensity=.69;
  room.dispose();pmrem.dispose();

  const ambient=new T.HemisphereLight('#fff0df','#948178',1.8);
  const sun=new T.DirectionalLight('#fff4e8',2.45);sun.position.set(-4,7,5);sun.castShadow=true;
  sun.shadow.mapSize.set(small?512:1536,small?512:1536);
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,far:24});
  sun.shadow.bias=-.0002;sun.shadow.normalBias=.023;sun.shadow.radius=4;
  const fill=new T.DirectionalLight('#fff2e4',.65);fill.position.set(6,4,0);
  scene.add(ambient,sun,fill);

  const material=(color:string,roughness=.66,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const lower=material('#765844'),upper=material('#cbbbab'),interior=material('#9b836b'),counter=material('#d4c2a8',.52);
  const plaster=material('#82786d',.94),floorMat=material('#b1a597',.84),grout=material('#9e9186',.9);
  const pane=new T.MeshPhysicalMaterial({color:'#8cb1ba',metalness:.1,transparent:true,opacity:.32,roughness:.16,side:T.DoubleSide});
  const metal=material('#85817c',.35,.8),dark=material('#23211e',.67),glass=material('#201f1e',.22,.62);
  const seal=material('#393531',.78),linen=material('#8b8177',.76),bronze=material('#9b7655',.36,.62);
  const strip=material('#ffe0a2');strip.emissive.set('#ffd691');strip.emissiveIntensity=2.2;
  const steel=material('#a9aeb0',.29,.82);
  const satinSteel=material('#b6b9b9',.37,.73);satinSteel.side=T.DoubleSide;
  const registered=[lower,upper,interior,counter,plaster,floorMat,grout,metal,dark,glass,seal,linen,bronze,strip,pane,steel,satinSteel];
  const floor=new T.Mesh(new T.PlaneGeometry(120,120),floorMat);
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const furniture=new T.Group();scene.add(furniture);
  const loader=new T.TextureLoader(), textures=new Map<string,T.Texture>();
  let moving:Moving[]=[];
  const geometry=new Map<string,T.BufferGeometry>(),usedGeometry=new Set<string>();
  let frame=0,stopped=false,last=0,span=1,showInterior=false,center=new T.Vector3();
  let bounds=new T.Box3(new T.Vector3(-1.8,0,0),new T.Vector3(1.8,2.52,2.45));
  let previousShape='',viewSide=1;
  let lightSwitch:T.Vector3|null=null;
  const toggled=new Set<string>();
  const draw=()=>{if(!stopped&&!frame)frame=requestAnimationFrame(render);};

  function render(now:number){
    frame=0;
    const time=Math.min(.05,(now-last)/1000||.016);last=now;
    let animating=false;
    for(const entry of moving){
      const target=(showInterior!==toggled.has(entry.id))?entry.open:entry.closed;
      const before=entry.axis==='slide'?entry.group.position.z:entry.axis==='lift'?entry.group.rotation.x:entry.group.rotation.y;
      if(Math.abs(before-target)<.0005)continue;
      const next=noMotion?target:T.MathUtils.damp(before,target,10,time);
      if(entry.axis==='slide')entry.group.position.z=next;else if(entry.axis==='lift')entry.group.rotation.x=next;else entry.group.rotation.y=next;
      if(entry.fold)entry.fold.rotation.x=-next*1.72;
      animating=true;
    }
    const moved=controls.update();
    try{renderer.render(scene,camera);}catch{stopped=true;fail();}
    if(animating||moved)draw();
  }
  function frameCamera(reset:boolean,preserveTarget=false){
    const from=camera.position.clone().sub(controls.target);
    if(reset||from.length()<.1)from.set(2.18*viewSide,2.45,5.2);
    const direction=from.clone().normalize(),right=new T.Vector3(0,1,0).cross(direction).normalize();
    const up=direction.clone().cross(right);
    const tangent=Math.tan(T.MathUtils.degToRad(camera.fov/2));
    let distance=2;
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      const local=new T.Vector3(x,y,z).sub(center);
      const screen=Math.max(Math.abs(local.dot(right))/(camera.aspect*tangent),Math.abs(local.dot(up))/tangent);
      distance=Math.max(distance,local.dot(direction)+screen*1.17);
    }
    const ratio=reset?1:preserveTarget?from.length()/span:T.MathUtils.clamp(from.length()/span,.58,1.8);
    span=distance;controls.cursor.copy(center);
    if(!preserveTarget)controls.target.copy(center);
    controls.maxTargetRadius=Math.max(2.75,bounds.getSize(new T.Vector3()).length()*.65);
    controls.minDistance=.28;controls.maxDistance=span*2.35;
    camera.position.copy(controls.target).add(from.setLength(T.MathUtils.clamp(distance*ratio,controls.minDistance,controls.maxDistance)));
    controls.update();draw();
  }
  function resize(){
    if(!host.clientWidth||!host.clientHeight)return;
    const aspect=host.clientWidth/host.clientHeight,old=camera.aspect;
    camera.aspect=aspect;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight,false);
    if(Math.abs(old-aspect)>.01)frameCamera(false,Boolean(previousShape));
    draw();
  }
  function box(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material, radius=.003){
    if(w<=0||h<=0||d<=0)return null;
    const key=[w,h,d,radius].map(v=>v.toFixed(5)).join('/');
    usedGeometry.add(key);
    let g=geometry.get(key);
    if(!g){
      g=radius?new RoundedBoxGeometry(w,h,d,1,Math.min(radius,w/4,h/4,d/4)):new T.BoxGeometry(w,h,d);
      geometry.set(key,g);
    }
    const m=new T.Mesh(g,mat);m.position.set(x,y,z);
    m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  function ring(parent:T.Group,x:number,y:number,z:number,r:number,t:number,mat:T.Material,solid=false){
    const id=[r,t,solid?'disk':'ring'].join('/');
    usedGeometry.add(id);
    let g=geometry.get(id);
    if(!g){
      g=solid?new T.CylinderGeometry(r,r,t,22):new T.TorusGeometry(r,t,8,24);
      geometry.set(id,g);
    }
    const m=new T.Mesh(g,mat);
    if(!solid)m.rotation.x=Math.PI/2;
    m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
  }
  function map(id:string){
    let t=textures.get(id);
    if(!t){
      t=loader.load(swatch(id),draw,undefined,draw);
      t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
      t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.set(id,t);
    }
    return t;
  }

  function update(config:Kitchen,wall:boolean){
    const {runs}=kitchenPlan(config);
    const oldMoving=new Map(moving.map(m=>[m.id,m]));
    const drawer=(entry:Moving)=>{
      const old=oldMoving.get(entry.id);
      const target=showInterior?entry.open:entry.closed;
      if(entry.axis==='hinge')entry.group.rotation.y=old?.group.rotation.y??target;
      else if(entry.axis==='lift')entry.group.rotation.x=old?.group.rotation.x??target;
      else entry.group.position.z=old?.group.position.z??target;
      if(entry.fold)entry.fold.rotation.x=-entry.group.rotation.x*1.72;
      entry.group.name=entry.id;entry.group.userData.movable=entry.id;moving.push(entry);
    };
    furniture.clear();usedGeometry.clear();moving=[];lightSwitch=null;
    const upperTone=config.upper||config.tone;
    for(const [mat,tone] of [[lower,config.tone],[upper,upperTone],[interior,config.body||config.tone]] as const){
      mat.map=wooden(tone)?map(tone):null;
      mat.color.set(mat.map?(tone==='walnut'?'#ddd0c2':mat===interior?'#c5b7a4':'#ede7dc'):finishes[tone]);
      mat.roughness=config.material==='enamel'?.42:config.material==='film'?.64:.58;
      mat.needsUpdate=true;
    }
    counter.map=map(config.top==='acrylic'?'quartz':config.top);counter.color.set(config.top==='acrylic'?'#efe4d7':config.top==='quartz'?'#ebdacc':config.top==='compact'?'#8f8880':'#c6b6a4');counter.needsUpdate=true;
    strip.emissiveIntensity=config.switchOn?2.2:0;

    const total=config.a/1000,wallHeight=config.height/1000;
    const standardHeight=config.workHeight/1000;
    const tallH=Math.min(wallHeight-.035,config.ceiling?wallHeight-.035:2.26);
    const returnRight=runs.some(run=>run.side==='right');
    const returnLeft=runs.some(run=>run.side==='left');
    viewSide=returnRight&&!returnLeft?-1:1;
    const poses=runs.map((run,i)=>runPose(config,run,i));
    const roomDepth=Math.max(.82,...poses.map((pose,i)=>(pose.z+(pose.angle?runs[i].length:runs[i].depth)/2)/1000));
    const actualDepth=config.roomDepth/1000;
    const boxBounds=Math.max(total,config.layout==='island'?config.islandLength/1000:0);
    const newShape=[total,roomDepth,boxBounds,config.layout,config.cornerSide,wallHeight].join('/');
    const top=config.noUpper&&!runs.some(run=>run.modules.some(m=>tall(m.kind)))?standardHeight+.30:tallH;
    center=new T.Vector3(0,top*.47,roomDepth*.47);
    bounds=new T.Box3(new T.Vector3(-boxBounds/2-.07,.01,-.02),new T.Vector3(boxBounds/2+.07,top,roomDepth+.05));
    if(wall){
      const rear=opening(config.windowWidth,config.windowAt,config.a);
      const wx=rear.x/1000,ww=rear.width/1000,sill=Math.min(1.09,standardHeight+.16),head=Math.min(wallHeight-.17,sill+1.02);
      const wallPiece=(left:number,right:number,bottom:number,top:number)=>box(furniture,(left+right)/2,(bottom+top)/2,-.073,right-left,top-bottom,.142,plaster,0);
      if(ww>0){
        wallPiece(-total/2,wx-ww/2,0,wallHeight);wallPiece(wx+ww/2,total/2,0,wallHeight);
        wallPiece(wx-ww/2,wx+ww/2,0,sill);wallPiece(wx-ww/2,wx+ww/2,head,wallHeight);
        box(furniture,wx,(sill+head)/2,-.053,ww-.07,head-sill-.067,.011,pane,0);
        for(const x of [wx-ww/2+.021,wx,wx+ww/2-.021])box(furniture,x,(sill+head)/2,-.013,.044,head-sill,.093,linen);
        for(const y of [sill+.021,head-.021])box(furniture,wx,y,-.012,ww,.044,.093,linen);
        box(furniture,wx,sill,0,ww+.10,.044,.18,counter);
      }else wallPiece(-total/2,total/2,0,wallHeight);
      const sideHeight=(i:number,pos:number)=>{
        const side=runs.find(run=>run.side===(i===1?'right':'left'));
        const depth=Math.max(actualDepth,side?(side.length+600)/1000:0);
        box(furniture,pos*(total/2+.055),.29*wallHeight,depth/2,.11,wallHeight*.58,depth,plaster,0);
      };
      if(returnRight||returnLeft||config.doorWidth){sideHeight(1,1);sideHeight(2,-1);}
      else for(const side of [-1,1])box(furniture,side*(total/2+.055),.21,actualDepth/2,.11,.42,actualDepth,plaster,0);
      const entry=opening(config.doorWidth,config.doorAt,config.a);
      if(entry.width>0){
        const x=entry.x/1000,w=entry.width/1000,z=actualDepth,h=Math.min(2.07,wallHeight-.035);
        for(const dx of [-w/2,w/2])box(furniture,x+dx,h/2,z,.046,h,.116,linen);
        box(furniture,x,h,z,w+.046,.046,.116,linen);
        const leaf=new T.Group();furniture.add(leaf);leaf.position.set(x-w/2+.029,h/2,z+.029);leaf.rotation.y=-.83;
        box(leaf,w/2-.031,0,0,w-.068,h-.04,.042,interior,.008);
        box(leaf,w-.128,.01,.03,.095,.020,.021,bronze);
      }
    }
    const tile=.72,tileX=Math.ceil((boxBounds+.35)/tile),tileZ=Math.ceil(Math.max(roomDepth+.34,actualDepth)/tile);
    for(let i=0;i<tileX;i++)for(let j=0;j<tileZ;j++){
      const x=(i-(tileX-1)/2)*tile,z=(j+.5)*tile;
      box(furniture,x,.006,z,tile-.003,.013,tile-.003,(i+j)%7===0?grout:floorMat,0);
    }

    runs.forEach((run,r)=>{
      const group=new T.Group();furniture.add(group);
      const depth=run.depth/1000,runLength=run.length/1000,pose=poses[r];
      group.position.set(pose.x/1000,0,pose.z/1000);
      group.rotation.y=-pose.angle*Math.PI/180;
      const front=depth/2+.012;
      const stripLight=config.light&&config.switchOn&&!run.island;
      let lit=false;
      function door(id:string,x:number,cy:number,sz:number,h:number,mat:T.Material=lower,z:number=front,options:{lift?:boolean;fold?:boolean;safe?:boolean;reverse?:boolean}={}){
        if(sz<.15||h<.08)return;
        const pivot=new T.Group();group.add(pivot);
        const fold=options.fold===true&&h>=.32,lift=fold||options.lift===true,sign=options.reverse?-1:1;
        pivot.position.set(lift?x:x-sign*sz/2,lift?cy+h/2:cy,z);
        let hinge:T.Group|undefined;
        if(fold){
          box(pivot,0,-h/4,0,sz-.004,h/2-.003,.019,mat);
          hinge=new T.Group();hinge.position.y=-h/2;pivot.add(hinge);
          box(hinge,0,-h/4,0,sz-.004,h/2-.003,.019,mat);
          box(hinge,0,-h/2+.039,.020,.11,.013,.014,bronze);
        }else{
          box(pivot,lift?0:sign*sz/2,lift?-h/2:0,0,sz-.004,h,.019,mat);
          box(pivot,lift?0:sign*(sz-.040),lift?-h+.037:h>.5?-.14:0,.018,lift?.113:.014,lift?.013:h>.5?.14:.067,.014,bronze);
        }
        drawer({id,group:pivot,axis:lift?'lift':'hinge',fold:hinge,closed:0,open:fold?-1.57:lift?-1.40:-sign*(options.safe?.49:1.28)});
      }
      function worktop(x:number,w:number){
        box(group,x,standardHeight+topHeight/2,0,w-.002,topHeight,depth+.029,counter,.004);
      }
      function popSocket(y:number){
        const x=runLength/2-.155,z=-depth*.15;
        ring(group,x,y+.095,z,.044,.18,metal,true);
        ring(group,x,y+.010,z,.055,.022,bronze,true);
        for(const offset of [.075,.133])box(group,x,y+offset,z+.039,.051,.035,.012,dark);
      }
      if(run.island&&config.islandStyle==='bar'){
        const raised=standardHeight+.145;
        box(group,0,raised,depth*.11,runLength+.045,.045,depth*.78,counter,.012);
        box(group,0,standardHeight-.11,-depth*.10,runLength-.12,.026,depth*.51,interior,.006);
        for(const x of [-runLength/2+.056,runLength/2-.056])box(group,x,raised/2,0,.048,raised,.053,metal);
        for(let i=0;i<Math.min(config.stools,Math.max(1,Math.floor(runLength/.47)));i++){
          const count=Math.min(config.stools,Math.max(1,Math.floor(runLength/.47))),x=(i-(count-1)/2)*Math.min(.52,runLength/count),z=depth/2+.20;
          ring(group,x,.025,z,.19,.038,metal,true);
          ring(group,x,.36,z,.034,.67,metal,true);
          ring(group,x,.29,z,.129,.013,bronze);
          ring(group,x,.697,z,.171,.051,linen,true);
        }
        if(config.popSocket)popSocket(raised+.025);
        return;
      }
      let slabStart=-runLength/2,slabEnd=slabStart;
      for(const module of run.modules){
        const boundary=slabEnd+module.width/1000;
        if(tall(module.kind)||module.kind==='sink'){
          if(slabEnd>slabStart)worktop((slabStart+slabEnd)/2,slabEnd-slabStart);
          slabStart=boundary;
        }
        slabEnd=boundary;
      }
      if(slabEnd>slabStart)worktop((slabStart+slabEnd)/2,slabEnd-slabStart);
      function carcass(x:number,w:number,h:number,bottom:number,d:number,z:number,shelves:number,cutout=false){
        if(w<.035)return;
        for(const xSide of [-1,1])box(group,x+xSide*(w/2-.009),bottom+h/2,z,.018,h,d,interior);
        if(!cutout)box(group,x,bottom+h-.009,z,w-.035,.018,d,interior);
        box(group,x,bottom+.009,z,w-.035,.018,d,interior);
        box(group,x,bottom+h/2,z-d/2+.007,w-.035,h-.037,.012,interior);
        for(let i=1;i<=shelves;i++)box(group,x,bottom+h*i/(shelves+1),z,w-.035,.015,d-.036,interior);
      }
      run.modules.forEach((module,i)=>{
        const w=module.width/1000,x=(module.start-run.length/2)/1000+w/2,id=module.id??module.fixture??(r+':'+module.kind+':'+i);
        const nearStart=module.start<720,nearEnd=run.length-module.start-module.width<720;
        const safe=(r===0&&((returnLeft&&nearStart)||(returnRight&&nearEnd)))||(run.side==='right'&&nearStart)||(run.side==='left'&&nearEnd);
        const reverse=(r===0&&returnLeft&&nearStart)||(run.side==='right'&&nearStart);
        const guard={safe,reverse};
        if(module.kind==='blind'){
          carcass(x,w,standardHeight-base,base,depth,0,module.corner?1:0);
          box(group,x,(base+standardHeight)/2,front,w-.003,standardHeight-base,.018,lower);
          box(group,x,base/2,front-.05,w,base,.024,dark);
          if(module.corner&&!config.noUpper&&!overlapsKitchenWindow(config,run,module)&&w>=.42){
            const h=upperCabinetHeight(config)/1000,y=standardHeight+.63;
            if(h>=.25){
              carcass(x,w,h,y,.34,-depth/2+.17,1);
              door(id+':corner-upper',x,y+h/2,w,h-.007,upper,-depth/2+.352,{fold:true,safe:true});
            }
          }
          return;
        }
        if(tall(module.kind)){
          carcass(x,w,tallH-base,base,depth,0,module.kind==='tower'?4:1);
          box(group,x,base/2,front-.065,w-.014,base,.024,dark);
          if(module.kind==='microwave'){
            const middle=1.43;
            door(id+':low',x,(base+1.23)/2,w,1.23-base,lower,front,guard);
            door(id+':up',x,(1.64+tallH)/2,w,tallH-1.64,upper,front,guard);
            box(group,x,middle,front-.018,w-.060,.34,.155,glass);
            box(group,x+w*.346,middle,front+.066,w*.17,.31,.012,metal);
            box(group,x+w*.346,middle+.091,front+.076,.05,.024,.004,dark);
            box(group,x-w*.07,middle,front+.065,w*.58,.23,.012,seal);
          }else if(module.kind==='fridge'){
            door(id+':low',x,.43,w,.64,lower,front,guard);
            door(id+':up',x,(.76+tallH)/2,w,tallH-.76,lower,front,guard);
          }else{
            door(id+':tower',x,(base+tallH)/2,w,tallH-base,lower,front,guard);
          }
          return;
        }

        box(group,x,base/2,front-.052,w-.014,base,.025,dark);
        if(module.kind==='dishwasher'||module.kind==='washer'){
          const h=standardHeight-base-.014;
          box(group,x,base+h/2,0,w-.020,h,depth-.025,linen);
          const z=front+.011;
          box(group,x,base+h-.05,z,w-.024,.10,.025,metal);
          box(group,x,base+h*.55,z,w-.026,h-.109,.020,module.kind==='washer'?metal:lower);
          if(module.kind==='washer'){
            const rim=ring(group,x,.50,z+.028,.174,.018,seal);rim.rotation.x=0;rim.name='washer-door-rim';
            ring(group,x,.50,z+.038,.147,.011,steel).rotation.x=0;
            const key='washer-window';usedGeometry.add(key);let g=geometry.get(key);
            if(!g){g=new T.CircleGeometry(.144,36);geometry.set(key,g);}
            const glassDoor=new T.Mesh(g,glass);glassDoor.position.set(x,.5,z+.02);group.add(glassDoor);
            ring(group,x+w*.31,base+h-.05,z+.024,.025,.014,dark,true).rotation.x=Math.PI/2;
          }else box(group,x,.78,z+.022,w*.45,.018,.021,bronze);
        }else if(module.kind==='hob'&&config.oven){
          const h=standardHeight-base-.014,y=base+h/2;
          box(group,x,y,0,w-.025,h,depth-.037,dark);
          const pivot=new T.Group();group.add(pivot);pivot.position.set(x,base+.029,front+.017);
          box(pivot,0,h*.39,0,w-.036,h*.76,.031,dark);
          box(pivot,0,h*.39,.019,w*.77,h*.51,.012,glass);
          box(pivot,0,h*.70,.036,w*.76,.018,.019,steel);
          box(group,x,base+h-.055,front+.025,w-.042,.093,.027,metal);
          for(const d of [-.18,.18])ring(group,x+d,base+h-.053,front+.047,.028,.018,dark,true).rotation.x=Math.PI/2;
          drawer({id:id+':oven',group:pivot,axis:'lift',closed:0,open:safe?1.03:1.49});
        }else if(w>.20){
          const h=standardHeight-base;
          carcass(x,w,h,base,depth,0,module.kind==='sink'||module.drawers?0:module.detail?.shelves??(module.shelves?2:1),module.kind==='sink');
          if(module.drawers){
            const count=module.detail?.count??3;
            const hDrawer=Math.min(module.detail?module.detail.face/1000:Infinity,(h-.012)/count);
            for(let j=0;j<count;j++){
              const movingGroup=new T.Group();group.add(movingGroup);
              const y=base+hDrawer*(j+.5);
              box(movingGroup,x,y,front,w-.008,hDrawer-.005,.020,lower);
              box(movingGroup,x,y+.035,front+.018,Math.min(.18,w*.53),.011,.020,bronze);
              box(movingGroup,x,y-.06,0,w-.041,.014,depth-.048,interior);
              for(const side of [-1,1])box(movingGroup,x+side*(w/2-.022),y-.018,0,.014,.099,depth-.048,interior);
              drawer({id:id+':drawer'+j,group:movingGroup,axis:'slide',closed:0,open:.27});
            }
            const remaining=h-count*hDrawer;
            if(remaining>.085)door(id+':base',x,base+count*hDrawer+remaining/2,w,remaining-.008,lower,front,guard);
            else if(remaining>.01)box(group,x,base+count*hDrawer+remaining/2,front,w-.004,remaining-.004,.019,lower);
          }else if(module.corner){
            box(group,x,(base+standardHeight)/2,front,w-.004,h-.009,.018,lower);
          }else if(w>.65){
            door(id+':base-l',x-w/4,(base+standardHeight)/2,w/2,h-.008,lower,front,{safe});
            door(id+':base-r',x+w/4,(base+standardHeight)/2,w/2,h-.008,lower,front,{safe,reverse:true});
          }else door(id+':base',x,(base+standardHeight)/2,w,h-.008,lower,front,guard);
        }else box(group,x,(base+standardHeight)/2,front,w-.003,standardHeight-base,.020,lower);
        if(module.kind==='sink'){
          const basin=Math.min(w-.064,config.sinkWidth/1000);
          const long=Math.min(depth-.115,config.roundSink?basin:.393);
          const key='sink/cut/'+[w,depth,basin,long,config.roundSink].join('/');
          usedGeometry.add(key);
          let cutGeometry=geometry.get(key);
          if(!cutGeometry){
            const profile=new T.Shape(),half=(depth+.029)/2;
            profile.moveTo(-w/2,-half);profile.lineTo(w/2,-half);profile.lineTo(w/2,half);profile.lineTo(-w/2,half);profile.closePath();
            profile.holes.push(bowlOutline(basin+.010,long+.010,config.roundSink));
            cutGeometry=new T.ExtrudeGeometry(profile,{depth:topHeight,bevelEnabled:false,curveSegments:18});
            geometry.set(key,cutGeometry);
          }
          const cut=new T.Mesh(cutGeometry,counter);cut.position.set(x,standardHeight,0);cut.rotation.x=-Math.PI/2;cut.castShadow=true;cut.receiveShadow=true;group.add(cut);
          const bowlKey='sink/bowl/'+[basin,long,config.roundSink].join('/');
          usedGeometry.add(bowlKey);
          let bowl=geometry.get(bowlKey);
          if(!bowl){bowl=sinkBowl(basin,long,config.roundSink);geometry.set(bowlKey,bowl);}
          const sinkMesh=new T.Mesh(bowl,satinSteel);sinkMesh.position.set(x,standardHeight,0);sinkMesh.name='sink-bowl';group.add(sinkMesh);
          const drainY=standardHeight-bowlDepth+.005;
          ring(group,x,drainY,0,.033,.007,satinSteel,true).name='sink-drain';
          ring(group,x,drainY+.005,0,.023,.004,dark,true);
          for(let slot=0;slot<5;slot++){
            const angle=slot*2*Math.PI/5;
            const grate=box(group,x+Math.cos(angle)*.010,drainY+.008,Math.sin(angle)*.010,.007,.002,.003,satinSteel,.0004);
            if(grate)grate.rotation.y=-angle;
          }
          const faucetDepth=-depth*.405;
          ring(group,x,standardHeight+.046,faucetDepth,.027,.018,steel,true);
          const tapKey='tap-arched';usedGeometry.add(tapKey);
          let tapGeometry=geometry.get(tapKey);
          if(!tapGeometry){
            const arc=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(0,.19,0),new T.Vector3(0,.295,.042),new T.Vector3(0,.29,.156),new T.Vector3(0,.219,.205)]);
            tapGeometry=new T.TubeGeometry(arc,22,.011,8,false);geometry.set(tapKey,tapGeometry);
          }
          const tap=new T.Mesh(tapGeometry,steel);tap.position.set(x,standardHeight+.044,faucetDepth);tap.name='sink-faucet';group.add(tap);
          ring(group,x+.077,standardHeight+.055,faucetDepth,.017,.031,steel,true);
          box(group,x+.077,standardHeight+.091,faucetDepth+.009,.012,.058,.013,steel);
        }
        if(module.kind==='hob'){
          const z=depth*.02;
          box(group,x,standardHeight+topHeight+.008,z,w-.067,.015,depth-.099,glass);
          for(const dx of [-.135,.135])for(const dz of [-.10,.10]){
            const p=standardHeight+topHeight;
            ring(group,x+dx,p+.022,z+dz,.052,.010,metal,true);
            ring(group,x+dx,p+.035,z+dz,.074,.006,dark);
            box(group,x+dx,p+.039,z+dz,.16,.01,.008,dark);
            box(group,x+dx,p+.039,z+dz,.008,.01,.16,dark);
          }
          for(let n=0;n<4;n++)ring(group,x-.105+n*.07,standardHeight+topHeight+.024,depth*.37,.011,.014,metal,true);
        }
        if(!run.island&&config.splash)box(group,x,standardHeight+.21,-depth/2+.009,w-.001,.39,.025,counter,0);
        if(run.island){
          box(group,x,(base+standardHeight)/2,-front,w-.004,standardHeight-base,.021,lower);
          if(module.kind==='hob'&&config.hood){
            const hoodY=standardHeight+.77;
            box(group,x,hoodY,0,w+.01,.10,.46,metal);
            box(group,x,(wallHeight+hoodY)/2,0,.24,wallHeight-hoodY,.235,metal);
            box(group,x,hoodY-.052,0,.38,.008,.024,config.switchOn?strip:linen);
          }
          return;
        }
        const upperBottom=standardHeight+.63,upperTop=upperBottom+upperCabinetHeight(config)/1000;
        const upperDepth=.347,upperZ=-depth/2+upperDepth/2;
        const blocked=overlapsKitchenWindow(config,run,module);
        if(blocked)return;
        const h=upperTop-upperBottom,flapZ=upperZ+upperDepth/2+.012;
        if(module.kind==='hob'&&config.hood){
          const hidden=config.hoodStyle==='hidden'&&!config.noUpper&&h>=.25;
          const hoodY=hidden?upperBottom+.047:standardHeight+.74;
          const hood=box(group,x,hoodY,upperZ+.04,w-.024,.090,.385,metal,.008);
          if(hood)hood.name=hidden?'hood-in-cabinet':'hood-open';
          const pipe=ring(group,x,(hoodY+Math.max(upperTop,hoodY+.22))/2,upperZ-.021,.101,Math.max(.22,upperTop-hoodY),steel,true);pipe.name='hood-duct';
          box(group,x,hoodY-.049,upperZ+.15,w*.57,.010,.025,config.switchOn?strip:linen);
          if(hidden){
            for(const side of [-1,1])box(group,x+side*(w/2-.010),upperBottom+h/2,upperZ,.019,h,upperDepth,interior);
            box(group,x,upperTop-.010,upperZ,w-.035,.019,upperDepth,interior);
            door(id+':hood',x,upperBottom+h/2,w,h-.006,upper,flapZ,{...guard,lift:safe,fold:safe&&h>=.4});
          }
          return;
        }
        if(config.noUpper||h<.25||w<.24||module.detail?.flap==='none')return;
        carcass(x,w,h,upperBottom,upperDepth,upperZ,module.detail?.upperShelves??2);
        const fold=module.detail?.flap==='fold',lift=module.detail?.flap==='lift'||(safe&&upperTop<wallHeight-.12);
        const flapY=(upperBottom+upperTop)/2;
        if(safe&&!lift&&!fold&&w>.43){
          door(id+':upper-a',x-w/4,flapY,w/2,h-.006,upper,flapZ,{safe:true,reverse:true});
          door(id+':upper-b',x+w/4,flapY,w/2,h-.006,upper,flapZ,{safe:true});
        }else door(id+':upper',x,flapY,w,h-.006,upper,flapZ,{...guard,lift,fold});
        if(stripLight){
          lit=true;
          box(group,x,upperBottom-.010,upperZ+upperDepth*.25,w-.06,.010,.020,strip);
          if(i%2===0){const led=new T.PointLight('#ffd29e',1.7,.92,2);led.position.set(x,upperBottom-.067,upperZ+.11);group.add(led);}
        }
      });
      if(run.island){
        for(const x of [-runLength/2+.009,runLength/2-.009])box(group,x,(base+standardHeight)/2,0,.018,standardHeight-base,depth,lower);
        if(config.popSocket)popSocket(standardHeight+topHeight);
      }
      if(stripLight&&!lit){
        const free=run.modules.find(m=>m.width>=240&&!tall(m.kind)&&m.kind!=='blind'&&!overlapsKitchenWindow(config,run,m));
        if(free){
          const x=(free.start+free.width/2-run.length/2)/1000;
          box(group,x,standardHeight+.50,-depth/2+.05,free.width/1000-.045,.017,.036,strip);
          const led=new T.PointLight('#ffd29e',2.6,1.3,2);led.position.set(x,standardHeight+.46,-depth/2+.13);group.add(led);
        }
      }
    });
    if(wall&&(config.outlets||config.light)){
      const x=total*(config.socketAt/100-.5);
      const addSocket=(left:number,kind:'socket'|'switch',y=standardHeight+.19,z=.013)=>{
        const plate=box(furniture,left,y,z,.072,.077,.022,linen,.005);
        if(kind==='switch'){
          lightSwitch=new T.Vector3(left,y,z+.024);
          const rocker=box(furniture,left,y,z+.014,.039,.045,.009,config.switchOn?bronze:dark);
          for(const part of [plate,rocker])if(part){part.name='worktop-light-switch';part.userData.switch=true;}
        }else for(const offset of [-.013,.013])box(furniture,left+offset,y,z+.015,.009,.017,.007,dark);
      };
      for(let i=0;i<config.outlets;i++)addSocket(T.MathUtils.clamp(x+(i-(config.outlets-1)/2)*.092,-total/2+.05,total/2-.05),'socket');
      const available=wallSwitchPosition(config,runs[0]);
      if(config.light){
        if(available!==null)addSocket(available/1000,'switch');
        else addSocket(-total/2+.095,'switch',.57,.637);
      }
    }
    for(const [key,g] of geometry)if(!usedGeometry.has(key)){g.dispose();geometry.delete(key);}
    if(previousShape!==newShape){const first=!previousShape;previousShape=newShape;frameCamera(first);}
    draw();
  }

  const ray=new T.Raycaster(), point=new T.Vector2();
  let pointerOrigin:T.Vector2|null=null;
  const pointers=new Set<number>();
  const setTouchControls=(touch:boolean)=>{
    controls.enablePan=!touch;
    controls.zoomToCursor=!touch;
    controls.zoomSpeed=touch?1.25:.8;
  };
  const wheel=()=>setTouchControls(false);
  const down=(e:PointerEvent)=>{
    setTouchControls(e.pointerType==='touch');
    pointers.add(e.pointerId);
    pointerOrigin=pointers.size===1&&e.button===0&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey?new T.Vector2(e.clientX,e.clientY):null;
  };
  const up=(e:PointerEvent)=>{
    pointers.delete(e.pointerId);
    const start=pointerOrigin;pointerOrigin=null;
    if(!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;
    const box=canvas.getBoundingClientRect();
    point.set((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1);
    ray.setFromCamera(point,camera);
    const hit=ray.intersectObject(furniture,true).find(({object})=>object.visible);
    if(hit?.object.userData.switch){toggleLight();return;}
    const id=hit?.object.parent?.userData.movable??hit?.object.parent?.parent?.userData.movable;
    if(typeof id==='string'){const match=id.match(/^\d+:\d+/);if(match&&pickCabinet(match[0]))return;if(toggled.has(id))toggled.delete(id);else toggled.add(id);draw();}
  };
  function zoom(factor:number){
    const offset=camera.position.clone().sub(controls.target);
    camera.position.copy(controls.target).add(offset.setLength(T.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance)));
    controls.update();draw();
  }
  function focusLightSwitch(){
    if(!lightSwitch)return;
    const target=lightSwitch.clone();
    controls.target.copy(target);
    camera.position.copy(target).add(new T.Vector3(.13,.21,.77));
    controls.update();draw();
  }
  const lost=(e:Event)=>{e.preventDefault();fail();};
  const cancel=(e:PointerEvent)=>{pointers.delete(e.pointerId);pointerOrigin=null;};
  canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('pointerdown',down,true);canvas.addEventListener('pointerup',up);
  canvas.addEventListener('wheel',wheel,{capture:true,passive:true});
  canvas.addEventListener('pointercancel',cancel);
  controls.addEventListener('change',draw);
  const observer=new ResizeObserver(resize);observer.observe(host);
  resize();update(initial,true);
  return {update,inside(open){showInterior=open;toggled.clear();draw();},command(c){
    if(c.kind==='reset'||c.kind==='front')frameCamera(true);
    else if(c.kind==='switch')focusLightSwitch();
    else zoom(c.kind==='in'?.84:1.18);
  },async exportModel(){
    const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
    return await new GLTFExporter().parseAsync(furniture,{binary:true,onlyVisible:true,maxTextureSize:512}) as ArrayBuffer;
  },dispose(){
    stopped=true;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
    canvas.removeEventListener('webglcontextlost',lost);
    canvas.removeEventListener('pointerdown',down,true);canvas.removeEventListener('pointerup',up);
    canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('wheel',wheel,true);
    geometry.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());registered.forEach(m=>m.dispose());
    floor.geometry.dispose();environment.dispose();sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();
  }};
}
export default function KitchenScene({config,wall,inside,command,onFailure,onExport,onLight,onCabinet}:{config:Kitchen;wall:boolean;inside:boolean;command:SceneCommand|null;onFailure:()=>void;onExport:(result:ArrayBuffer|null)=>void;onLight:()=>void;onCabinet:(id:string)=>boolean}){
  const host=useRef<HTMLDivElement>(null), state=useRef<State|null>(null), initial=useRef(config), failure=useRef(onFailure);
  failure.current=onFailure;
  const toggleLight=useRef(onLight);toggleLight.current=onLight;
  const cabinet=useRef(onCabinet);cabinet.current=onCabinet;
  useEffect(()=>{
    if(!host.current)return;
    if(!window.WebGL2RenderingContext){failure.current();return;}
    try {state.current=buildStudio(host.current,initial.current,()=>failure.current(),()=>toggleLight.current(),id=>cabinet.current(id));}catch{failure.current();}
    return ()=>{state.current?.dispose();state.current=null;};
  },[]);
  useEffect(()=>{const timer=window.setTimeout(()=>state.current?.update(config,wall),65);return ()=>clearTimeout(timer);},[config,wall]);
  useEffect(()=>state.current?.inside(inside),[inside]);
  const exported=useRef(onExport);exported.current=onExport;
  useEffect(()=>{
    if(!command)return;
    if(command.kind==='export'){
      if(!state.current){exported.current(null);return;}
      state.current.update(config,wall);
      void state.current.exportModel().then(result=>exported.current(result),()=>exported.current(null));
    }else state.current?.command(command);
  },[command]);
  return <div ref={host} className="scene-canvas"/>;
}
