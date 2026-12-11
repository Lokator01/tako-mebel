export const facade = { ldsp:'ЛДСП', film:'МДФ в плёнке', enamel:'МДФ в эмали', veneer:'Натуральный шпон' };
export const tops = { hpl:'Ламинат HPL', compact:'Компакт-плита', acrylic:'Акриловый камень', quartz:'Кварцевый агломерат' };
export const layouts = { straight:'Прямая', corner:'Угловая', u:'П-образная', island:'С островом' };
export const tones = { light:'Светлый дуб', oak:'Натуральный дуб', walnut:'Тёмный орех', smoked:'Дымчатый дуб', cashmere:'Кашемир', milk:'Молочный', graphite:'Графит', olive:'Оливковый', gray:'Тёплый серый', mirror:'Зеркало' };
export type Facade = keyof typeof facade;
export type Tone = keyof typeof tones;
export type Layout = keyof typeof layouts;
export type Top = keyof typeof tops;
export const applianceLabels = {hob:'Газовая варочная панель',dishwasher:'Посудомойка',washer:'Стиральная машина',fridge:'Встроенный холодильник',microwave:'Встроенная микроволновка'};
export type Appliance = keyof typeof applianceLabels;
export const cabinetOptions={default:'По общему наполнению',standard:'Шкаф с полкой',shelves:'Две полки',drawers:'Три выдвижных ящика'} as const;
export type CabinetOption=keyof typeof cabinetOptions;
export type Spot={run:number;position:number};
export const towerIds=['tower-1','tower-2','tower-3','tower-4'] as const;
export type Fixture=Appliance|'sink'|typeof towerIds[number];
export type CabinetDetail={count:number;face:number;width?:number;shelves?:number;upperShelves?:number;flap:'hinge'|'lift'|'fold'|'none'};
export type Kitchen = { layout:Layout; a:number; b:number; c:number; islandLength:number; islandDepth:number; material:Facade; tone:Tone; upper:Tone|''; top:Top; drawers:boolean; ceiling:boolean; light:boolean; noUpper:boolean; hardware:boolean; towers:number; splash:boolean; sink:boolean; approximate:boolean; appliances:Appliance[]; storage:'standard'|'drawers'|'custom'; drawerModules:number; shelfModules:number; cabinetOverrides:Record<string,CabinetOption>;
  height:number; roomDepth:number; workHeight:number; upperHeight:number; body:Tone|''; cornerSide:'left'|'right'; windowWidth:number; windowAt:number; doorWidth:number; doorAt:number; outlets:number; socketAt:number; switchOn:boolean; hood:boolean; hoodStyle:'open'|'hidden'; oven:boolean; sinkWidth:number; roundSink:boolean; positions:Partial<Record<Fixture,Spot>>; cabinetDetails:Record<string,CabinetDetail>; islandStyle:'cabinets'|'bar'; islandOffset:number; islandGap:number; stools:number; popSocket:boolean;
};
export type Bay = { shelves:number; drawers:number; rod:boolean; loft:boolean; drawerPosition?:'bottom'|'middle'|'top' };
export type Wardrobe = { w:number; h:number; d:number; count:number; doors:'swing'|'slide'; construction:'case'|'built'; material:Facade; tone:Tone; bays:Bay[]; light:boolean; shape:'straight'|'corner'; returnWidth:number; leaves:number; mirror:'none'|'left'|'center'|'right'|'all'; supportHeight:number; plinth:boolean; ceilingGap:number };
export const rates = {
  kitchen:{ ldsp:26000, film:34000, enamel:45000, veneer:59000 },
  tops:{ hpl:4500, compact:12000, acrylic:18000, quartz:29000 },
  kitchenExtra:{ drawers:4000, ceiling:.18, light:3500, hardware:.12, towers:22000, splash:4500, sink:8000, noUpper:.72 },
  wardrobe:{ ldsp:15000, film:21000, enamel:29000, veneer:36000 },
  wardrobeExtra:{ shelf:1200, drawer:3900, rod:1500, slide:8000, extraLeaf:2500, mirror:5500, light:6000, built:.92 },
};
export const references = {
  kitchen:['https://suvorinmebel.ru/blog/iz-chego-skladyvaetsya-stoimost-kuhni-na-zakaz','https://www.artproekt.ru/'],
  wardrobe:['https://adexo.ru/raspashnoj-shkaf.html','https://kupeural.ru/raspashnye-shkafy','https://bmf1.ru/catalog/shkafy/','https://soberi-mebel.ru/shkafy/raspashnoy/'],
};
// Market references inform the model. The rates above are estimates, not supplier tariffs.
export const legacyKitchenDefault: Kitchen = {layout:'straight',a:3200,b:2050,c:1900,islandLength:1500,islandDepth:750,material:'film',tone:'graphite',upper:'oak',top:'hpl',drawers:false,ceiling:false,light:true,noUpper:false,hardware:false,towers:0,splash:false,sink:true,approximate:false,appliances:['hob'],storage:'standard',drawerModules:0,shelfModules:0,cabinetOverrides:{},
  height:2600,roomDepth:2700,workHeight:880,upperHeight:700,body:'',cornerSide:'right',windowWidth:0,windowAt:50,doorWidth:0,doorAt:70,outlets:2,socketAt:52,switchOn:true,hood:true,hoodStyle:'open',oven:true,sinkWidth:440,roundSink:false,positions:{sink:{run:0,position:23},hob:{run:0,position:72}},cabinetDetails:{},islandStyle:'cabinets',islandOffset:0,islandGap:950,stools:0,popSocket:false,
};
export const kitchenDefault:Kitchen={
  ...legacyKitchenDefault,layout:'corner',a:3600,b:2450,top:'compact',splash:true,hoodStyle:'hidden',
  appliances:['hob','dishwasher','fridge'],
  positions:{sink:{run:0,position:100},hob:{run:0,position:57},fridge:{run:0,position:7},dishwasher:{run:1,position:58}},
};
export const baseBay = (index:number):Bay => ({ shelves:index===1?2:0, drawers:0, rod:index!==1, loft:true });
export const wardrobeDefault:Wardrobe = {w:2400,h:2500,d:600,count:3,doors:'swing',construction:'case',material:'ldsp',tone:'walnut',light:false,bays:[baseBay(0),{shelves:3,drawers:3,rod:false,loft:true},baseBay(2)],shape:'straight',returnWidth:1500,leaves:0,mirror:'none',supportHeight:70,plinth:true,ceilingGap:0};
export const dim = (v:unknown,min:number,max:number,fallback:number) => {
  const numeric = typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : NaN;
  return Number.isFinite(numeric) ? Math.min(max,Math.max(min,Math.round(numeric))) : fallback;
};
const choice = <T extends string>(v:unknown, options:readonly T[], fallback:T):T => options.includes(v as T)?v as T:fallback;
const flags = <T extends object>(values:T, defaults:T, keys:(keyof T)[]) => {
  for (const key of keys) if(typeof values[key] !== 'boolean') values[key]=defaults[key];
};
export function normalizeKitchen(input:Partial<Kitchen>={}):Kitchen {
  const k={...kitchenDefault,...input};
  k.layout=String(k.layout)==='g'?'u':choice(k.layout,Object.keys(layouts) as Layout[],kitchenDefault.layout);
  k.material=choice(k.material,Object.keys(facade) as Facade[],kitchenDefault.material);
  k.top=choice(k.top,Object.keys(tops) as Top[],kitchenDefault.top);
  const palette=(Object.keys(tones) as Tone[]).filter(t=>t!=='mirror'&&t!=='smoked');
  k.tone=choice(k.tone,palette,kitchenDefault.tone);
  k.upper=choice(k.upper,['',...palette],'');
  for(const key of ['a','b','c'] as const) k[key]=dim(k[key],1200,6500,kitchenDefault[key]);
  k.islandLength=dim(k.islandLength,900,3600,1900);
  k.islandDepth=dim(k.islandDepth,600,1400,900);
  k.towers=dim(k.towers,0,4,0);
  flags(k,kitchenDefault,['drawers','ceiling','light','noUpper','hardware','splash','sink','approximate']);
  k.appliances=(Object.keys(applianceLabels) as Appliance[]).filter(key=>Array.isArray(k.appliances)&&k.appliances.includes(key));
  if(!k.appliances.includes('hob'))k.appliances.unshift('hob');
  k.sink=true;
  k.storage=choice(k.storage,['standard','drawers','custom'],k.drawers?'drawers':'standard');
  if(input.storage===undefined&&k.drawers)k.storage='drawers';
  k.drawerModules=dim(k.drawerModules,0,8,2);
  k.shelfModules=dim(k.shelfModules,0,8,2);
  const moduleId=/^[0-3]:\d{1,2}$/;
  k.cabinetOverrides=Object.fromEntries(Object.entries(k.cabinetOverrides??{}).filter(([id,value])=>moduleId.test(id)&&Object.hasOwn(cabinetOptions,value)&&value!=='default'));
  const bounds={height:[2200,3600],roomDepth:[1600,7500],workHeight:[790,1050],upperHeight:[320,1050],windowWidth:[0,2700],doorWidth:[0,1300],windowAt:[0,100],doorAt:[0,100],outlets:[0,6],socketAt:[0,100],sinkWidth:[300,650],islandOffset:[-2000,2000],islandGap:[550,2000],stools:[0,4]} as const;
  for(const key of Object.keys(bounds) as (keyof typeof bounds)[]){const [min,max]=bounds[key];k[key]=dim(k[key],min,max,kitchenDefault[key]);}
  k.body=choice(k.body,['',...palette],'');
  k.islandStyle=choice(k.islandStyle,['cabinets','bar'],'cabinets');
  k.cornerSide=choice(k.cornerSide,['left','right'],'right');
  k.hoodStyle=choice(k.hoodStyle,['open','hidden'],'open');
  flags(k,kitchenDefault,['switchOn','hood','oven','roundSink','popSocket']);
  if(k.roundSink)k.sinkWidth=Math.min(k.sinkWidth,480);
  k.a=Math.max(k.a,Math.max(460,k.sinkWidth+100)+600);
  k.positions=Object.fromEntries(Object.entries(k.positions??{}).filter(([kind,value])=>value&&typeof value==='object'&&isFixture(kind)).map(([kind,value])=>[kind,{run:dim(value.run,0,2,0),position:dim(value.position,0,100,50)}]));
  k.cabinetDetails=Object.fromEntries(Object.entries(k.cabinetDetails??{}).filter(([id,value])=>moduleId.test(id)&&value&&typeof value==='object').map(([id,value])=>{
    const count=dim(value.count,1,4,1),maximum=Math.min(550,Math.floor((k.workHeight-125)/count));
    return [id,{count,face:dim(value.face,110,maximum,Math.min(240,maximum)),width:dim(value.width,0,850,0),...(value.shelves!==undefined?{shelves:dim(value.shelves,0,4,1)}:{}),...(value.upperShelves!==undefined?{upperShelves:dim(value.upperShelves,0,4,2)}:{}),flap:choice(value.flap,['hinge','lift','fold','none'] as const,'hinge')}];
  }));
  if(k.noUpper) k.ceiling=false;
  return k;
}
export function sectionLimits(w:number,doors:Wardrobe['doors']='swing'){
  return {min:Math.max(1,Math.ceil((w-18)/(doors==='slide'?2000:1300))), max:Math.min(8,Math.max(1,Math.floor((w-18)/318)))};
}
export function shelfLimit(h:number,bay:Pick<Bay,'drawers'|'rod'|'loft'>) {
  const space=h-135-bay.drawers*205-(bay.rod?1050:0)-(bay.loft?285:0);
  return Math.min(10,Math.max(0,Math.floor(space/125)));
}
export function drawerLimit(h:number,bay:Pick<Bay,'rod'|'loft'>){
  return Math.min(6,Math.max(0,Math.floor((h-135-(bay.rod?1050:0)-(bay.loft?285:0)-140)/205)));
}
export function normalizeWardrobe(input:Partial<Wardrobe>={}):Wardrobe {
  const w={...wardrobeDefault,...input};
  w.w=dim(w.w,450,4000,2400);w.h=dim(w.h,1800,2800,2500);w.d=dim(w.d,350,800,600);
  w.doors=choice(w.doors,['swing','slide'],'swing');
  if(w.w<900)w.doors='swing';
  const {min,max}=sectionLimits(w.w,w.doors);
  w.count=dim(w.count,min,max,Math.min(max,Math.max(min,3)));
  w.construction=choice(w.construction,['case','built'],'case');
  w.material=choice(w.material,Object.keys(facade) as Facade[],'ldsp');
  w.tone=choice(w.tone,Object.keys(tones) as Tone[],'walnut');
  w.shape=choice(w.shape,['straight','corner'],'straight');
  w.returnWidth=dim(w.returnWidth,w.d+400,2600,Math.max(1500,w.d+400));
  w.supportHeight=dim(w.supportHeight,60,160,70);
  w.ceilingGap=dim(w.ceilingGap,0,300,0);
  w.leaves=w.doors==='slide'?dim(w.leaves,2,maxSlidingDoors(w.w),2):0;
  w.mirror=choice(w.mirror,['none','left','center','right','all'],'none');
  if(w.mirror==='center'&&doorCount(w)%2===0)w.mirror='left';
  if(w.tone==='mirror'){w.tone='graphite';w.mirror='all';}
  flags(w,wardrobeDefault,['light','plinth']);
  w.bays=Array.from({length:w.count},(_,i)=>{
    const base=baseBay(i);
    const bay={...base,...(Array.isArray(w.bays)?w.bays[i]:undefined)};
    flags(bay,base,['rod','loft']);
    bay.drawerPosition=choice(bay.drawerPosition??'bottom',['bottom','middle','top'] as const,'bottom');
    const height=wardrobeClearHeight(w);
    bay.drawers=dim(bay.drawers,0,drawerLimit(height,bay),0);
    const limit=shelfLimit(height,bay);
    bay.shelves=dim(bay.shelves,0,limit,Math.min(base.shelves,limit));
    return bay;
  });
  return w;
}
export const wardrobeClearHeight=(w:Wardrobe)=>w.h-w.supportHeight+70;
export const maxSlidingDoors=(width:number)=>Math.max(2,Math.min(6,Math.floor(width/450)));
export const swingLeavesPerBay=(w:Wardrobe)=>Math.ceil(w.w/w.count/650);
export const doorCount = (w:Wardrobe) => w.doors==='slide'?(w.leaves||2):w.count*swingLeavesPerBay(w);
export const mirroredDoor=(w:Wardrobe,index:number)=>w.mirror==='all'||(w.mirror==='left'&&index===0)||(w.mirror==='center'&&index===Math.floor(doorCount(w)/2))||(w.mirror==='right'&&index===doorCount(w)-1);
export function bayGeometry(w:Wardrobe,bay:Bay){
  const bottom=w.supportHeight+20,top=w.h-(bay.loft?300:40);
  const hanging=bay.rod?1050:0, empty=top-bottom-hanging-205*bay.drawers;
  const shares=bay.drawerPosition==='top'?bay.shelves:bay.drawerPosition==='middle'?Math.ceil(bay.shelves/2):0;
  const lowerArea=Math.max(0,empty*(bay.drawerPosition==='top'?1:bay.drawerPosition==='middle'?.5:0));
  const drawerBase=bottom+lowerArea;
  const rodY=top-80;
  const above=drawerBase+205*bay.drawers;
  const distribute=(a:number,b:number,n:number)=>Array.from({length:n},(_,i)=>a+(b-a)*(i+1)/(n+1));
  return {rodY,drawerBase,loftY:w.h-285,shelves:[...distribute(bottom,drawerBase,shares),...distribute(above,top-hanging,bay.shelves-shares)]};
}
export type KitchenModule={kind:Appliance|'sink'|'cabinet'|'tower'|'blind';width:number;drawers:boolean;shelves:boolean;id?:string;fixture?:Fixture;corner?:boolean;start:number;detail?:CabinetDetail;resizable?:{min:number;max:number}};
export type KitchenRun={length:number;depth:number;island:boolean;side:'back'|'right'|'left'|'island';modules:KitchenModule[]};
export const isFixture=(id:string):id is Fixture=>id==='sink'||Object.hasOwn(applianceLabels,id)||towerIds.includes(id as typeof towerIds[number]);
export const fixtureName=(id:Fixture)=>id==='sink'?'Мойка':id in applianceLabels?applianceLabels[id as Appliance]:'Пенал '+id.slice(-1);
export const runName=(_i:number,run:KitchenRun)=>({island:'Остров',back:'Основная стена',right:'Правая сторона',left:'Левая сторона'})[run.side];
export function wallOpening(width:number,position:number,span:number){
  const actual=Math.min(width,Math.max(span-240,0));
  return {x:Math.max(-span/2+actual/2+100,Math.min(span/2-actual/2-100,span*(position/100-.5))),width:actual};
}
export function overlapsKitchenWindow(k:Kitchen,run:KitchenRun,module:Pick<KitchenModule,'start'|'width'>){
  const opening=wallOpening(k.windowWidth,k.windowAt,k.a);
  return run.side==='back'&&opening.width>0&&Math.abs(module.start+module.width/2-k.a/2-opening.x)<(opening.width+module.width)/2+20;
}
export const upperCabinetHeight=(k:Kitchen)=>Math.max(0,Math.min(k.height-35-k.workHeight-630,k.ceiling?Infinity:k.upperHeight));
export const isTallKitchenModule=(m:KitchenModule)=>m.kind==='tower'||m.kind==='fridge'||m.kind==='microwave';
export function wallSwitchPosition(k:Kitchen,run:KitchenRun){
  const usable=run.modules.filter(m=>!isTallKitchenModule(m)&&!m.corner&&m.width>=140&&m.kind!=='blind'&&!overlapsKitchenWindow(k,run,m));
  if(usable.length)return (usable[0].start+Math.min(115,usable[0].width/2))-run.length/2;
  return null;
}
export function islandPosition(k:Kitchen){
  const maxX=Math.max(0,(k.a-k.islandLength)/2);
  return {x:Math.min(maxX,Math.max(-maxX,k.islandOffset)),z:600+k.islandGap+k.islandDepth/2};
}
export function runPose(k:Kitchen,run:KitchenRun,index:number){
  if(index===0)return {x:0,z:300,angle:0};
  if(run.island)return {...islandPosition(k),angle:0};
  if(run.side==='right')return {x:k.a/2-300,z:600+run.length/2,angle:90};
  return {x:-k.a/2+300,z:600+run.length/2,angle:-90};
}
export function kitchenPlan(k:Kitchen){
  const returns=k.layout==='corner'||k.layout==='u',both=k.layout==='u';
  const right=both||k.layout==='corner'&&k.cornerSide==='right',left=both||k.layout==='corner'&&k.cornerSide==='left';
  const make=(side:KitchenRun['side'],length:number,depth=600):KitchenRun=>({side,length,depth,island:side==='island',modules:[]});
  const runs=[make('back',k.a),...(right?[make('right',k.b-600)]:[]),...(left?[make('left',(both?k.c:k.b)-600)]:[]),...(k.layout==='island'?[make('island',k.islandLength,k.islandDepth)]:[])];
  const missing:string[]=[];
  const append=(run:KitchenRun,kind:KitchenModule['kind'],start:number,width:number,fixture?:Fixture,corner=false)=>run.modules.push({kind,start,width,fixture,corner,drawers:false,shelves:false});
  const cornerWidth=Math.min(600,Math.floor((k.a-Math.max(460,k.sinkWidth+100)-600)/(both?2:1)));
  const sinkSpot=k.positions.sink??{run:0,position:23};
  const sinkSide=sinkSpot.run===0?(sinkSpot.position>=91&&right?'right':sinkSpot.position<=9&&left?'left':null):null;
  const cornerSink=!!sinkSide&&cornerWidth>=Math.max(460,k.sinkWidth+75);
  for(const [side,has,start] of [['left',left,0],['right',right,k.a-cornerWidth]] as const){
    if(has&&cornerWidth>0)append(runs[0],cornerSink&&side===sinkSide?'sink':'blind',start,cornerWidth,cornerSink&&side===sinkSide?'sink':undefined,true);
  }
  for(const run of runs.slice(1))if(!run.island)append(run,'blind',run.side==='right'?0:run.length-85,85);
  function gaps(run:KitchenRun){
    let origin=0;
    const spaces:{start:number;end:number}[]=[];
    for(const module of [...run.modules].sort((a,b)=>a.start-b.start)){
      if(module.start>origin)spaces.push({start:origin,end:module.start});
      origin=module.start+module.width;
    }
    if(origin<run.length)spaces.push({start:origin,end:run.length});
    return spaces;
  }
  function place(kind:KitchenModule['kind'],width:number,preferred:Spot,portable=false,id?:Fixture){
    const eligible=runs.map((run,index)=>({run,index})).filter(({run})=>!(run.island&&k.islandStyle==='bar')&&(!run.island||portable));
    const possible=eligible.flatMap(({run,index})=>{
      return gaps(run).filter(g=>g.end-g.start>=width).map(g=>{
        const desired=run.length*preferred.position/100-width/2;
        const start=Math.round(Math.max(g.start,Math.min(desired,g.end-width)));
        return {run,index,start,score:(index===preferred.run?0:10000)+Math.abs(desired-start)};
      });
    }).sort((a,b)=>a.score-b.score);
    const preferredFits=eligible.some(({run,index})=>index===preferred.run&&run.length-run.modules.reduce((total,m)=>total+m.width,0)>=width);
    if(possible[0]&&(possible[0].index===preferred.run||!preferredFits)){append(possible[0].run,kind,possible[0].start,width,id);return true;}
    // Narrow free fragments can still hold a new appliance if nearby units shift.
    const compact=eligible.sort((a,b)=>Number(b.index===preferred.run)-Number(a.index===preferred.run)).find(({run})=>run.length-run.modules.reduce((total,m)=>total+m.width,0)>=width);
    if(!compact)return false;
    const run=compact.run,fixed=(m:KitchenModule)=>m.kind==='blind'||m.corner;
    const left=run.modules.find(m=>fixed(m)&&m.start===0)?.width??0;
    const right=run.modules.find(m=>fixed(m)&&m.start>0)?.start??run.length;
    append(run,kind,run.length*preferred.position/100-width/2,width,id);
    const movable=run.modules.filter(m=>!fixed(m)).sort((a,b)=>a.start+a.width/2-b.start-b.width/2);
    let remaining=movable.reduce((total,m)=>total+m.width,0),cursor=left;
    for(const module of movable){
      module.start=Math.round(Math.max(cursor,Math.min(module.start,right-remaining)));
      cursor=module.start+module.width;remaining-=module.width;
    }
    return true;
  }
  for(const id of ['sink','hob','dishwasher','fridge','washer','microwave'] as const){
    if(id!=='sink'&&!k.appliances.includes(id))continue;
    if(id==='sink'&&cornerSink)continue;
    const width=id==='sink'?Math.max(460,k.sinkWidth+100):600;
    const fallback={run:0,position:id==='sink'?23:id==='hob'?72:id==='fridge'?5:55};
    if(!place(id,width,k.positions[id]??fallback,id!=='fridge'&&id!=='microwave',id))missing.push(fixtureName(id));
  }
  for(const id of towerIds.slice(0,k.towers))if(!place('tower',600,k.positions[id]??{run:0,position:5},false,id))missing.push(fixtureName(id));
  let drawerCount=0,shelfCount=0,towerCount=0;
  for(const [runIndex,run] of runs.entries()){
    let i=0;
    for(const gap of gaps(run)){
      const length=gap.end-gap.start,count=Math.ceil(length/650);
      const minimum=Math.min(330,Math.floor(length/count));
      const maximum=Math.min(850,length-(count-1)*minimum);
      const widths=Array<number>(count).fill(length/count);
      // Extra width comes from adjacent cabinets in the same gap. Appliances stay put.
      for(let j=0;j<count;j++){
        const request=k.cabinetDetails[runIndex+':'+(i+j)]?.width;
        if(!request||count===1)continue;
        let delta=Math.max(minimum,Math.min(maximum,request))-widths[j];
        const neighbors=widths.map((_,n)=>n).filter(n=>n!==j).sort((a,b)=>Math.abs(a-j)-Math.abs(b-j));
        for(const n of neighbors){
          const transfer=delta>0?Math.min(delta,widths[n]-minimum):Math.max(delta,widths[n]-maximum);
          widths[n]-=transfer;widths[j]+=transfer;delta-=transfer;
        }
      }
      let start=gap.start;
      for(let j=0;j<count;j++){
      const width=widths[j];
      const id=runIndex+':'+i;
      const manual=k.storage==='custom'?k.cabinetOverrides[id]:undefined;
      const drawers=width>=330&&(manual?manual==='drawers':k.storage==='drawers'||k.storage==='custom'&&drawerCount<k.drawerModules);
      const shelves=width>=330&&!drawers&&(manual?manual==='shelves':k.storage==='custom'&&shelfCount<k.shelfModules);
      run.modules.push({id,kind:'cabinet',width,start,drawers,shelves,detail:k.cabinetDetails[id],resizable:count>1?{min:minimum,max:maximum}:undefined});
      start+=width;
      if(drawers)drawerCount++;
      if(shelves)shelfCount++;
      i++;
      }
    }
    run.modules.sort((a,b)=>a.start-b.start);
    towerCount+=run.modules.filter(m=>m.kind==='tower').length;
  }
  const individualDrawers=runs.flatMap(run=>run.modules).filter(module=>module.drawers).reduce((sum,module)=>sum+(module.detail?.count??3),0);
  return {runs,missing,drawerCount,shelfCount,towerCount,individualDrawers};
}
const result=(lines:Record<string,number>)=>{
  const items=Object.entries(lines).filter(([,v])=>v>0).map(([label,v])=>({label,value:Math.round(v)}));
  const price=items.reduce((sum,item)=>sum+item.value,0);
  return {price,min:Math.round(price*.82/100)*100,max:Math.round(price*1.22/100)*100,items};
};
export type Estimate = ReturnType<typeof result>;
export function kitchenCost(input:Partial<Kitchen>){
  const k=normalizeKitchen(input), x=rates.kitchenExtra;
  const plan=kitchenPlan(k);
  // Wall runs overlap by one 600 mm base-module depth at each inside corner.
  const wall=plan.runs.filter(run=>!run.island).reduce((sum,run)=>sum+run.length,0)/1000;
  // Island furniture has no upper cabinets. Depth is relative to standard 600 mm bases.
  const island=plan.runs.filter(run=>run.island).reduce((sum,run)=>sum+run.length/1000*run.depth/600,0);
  const upperLength=k.noUpper?0:plan.runs.filter(run=>!run.island).reduce((sum,run)=>sum+run.modules.filter(m=>m.width>=240&&!isTallKitchenModule(m)&&!m.corner&&m.kind!=='blind'&&m.detail?.flap!=='none'&&!overlapsKitchenWindow(k,run,m)&&!(m.kind==='hob'&&k.hood&&k.hoodStyle==='open')).reduce((n,m)=>n+m.width,0),0)/1000;
  const upper=upperCabinetHeight(k);
  const furniture=(wall*x.noUpper+island*(k.islandStyle==='bar'?.42:x.noUpper))*rates.kitchen[k.material];
  const extraShelves=plan.runs.flatMap(run=>run.modules).filter(m=>!m.drawers).reduce((n,m)=>n+Math.max(0,(m.detail?.shelves??(m.shelves?2:1))-1),0);
  return result({
    'Мебель, сборка и монтаж':furniture,
    'Верхние шкафы':upper>=250?upperLength*rates.kitchen[k.material]*(1-x.noUpper)*upper/700:0,
    'Столешница':(wall+island)*rates.tops[k.top],
    'Ящики и направляющие':k.storage==='drawers'&&plan.drawerCount?(wall+island)*x.drawers:k.storage==='custom'?plan.individualDrawers*1250:0,
    'Дополнительные полки':extraShelves*1100,
    'Подсветка':k.light?wall*x.light:0,
    'Улучшенная фурнитура':k.hardware?furniture*x.hardware:0,
    'Пеналы':plan.towerCount*x.towers,'Мойка и смеситель':x.sink,'Фартук':k.splash?wall*x.splash:0,
  });
}
export function wardrobeCost(input:Partial<Wardrobe>){
  const w=normalizeWardrobe(input), x=rates.wardrobeExtra, face=w.w*w.h/1e6;
  // Built-ins omit the decorative back and use the niche ceiling instead of a full top.
  const base=face*rates.wardrobe[w.material]*(.65+.35*w.d/600)*(w.construction==='built'?x.built:1);
  let shelves=0, drawers=0, rods=0;
  for(const [i,b] of w.bays.entries()){
    const standard=baseBay(i);
    shelves+=Math.max(0,b.shelves+Number(b.loft)-standard.shelves-Number(standard.loft));
    drawers+=b.drawers;
    rods+=Math.max(0,Number(b.rod)-Number(standard.rod));
  }
  const mirrorCount=Array.from({length:doorCount(w)},(_,i)=>mirroredDoor(w,i)).filter(Boolean).length;
  return result({'Корпус, фасады и базовое наполнение':base,'Угловая секция':w.shape==='corner'?base*(w.returnWidth-w.d)/w.w:0,'Дополнительные полки':shelves*x.shelf,
    'Выдвижные ящики':drawers*x.drawer,'Дополнительные штанги':rods*x.rod,
    'Направляющие и механизм купе':w.doors==='slide'?x.slide+(doorCount(w)-2)*x.extraLeaf:0,
    'Зеркальные вставки':mirrorCount?face*mirrorCount/doorCount(w)*x.mirror:0,'Подсветка':w.light?x.light:0});
}
export const money=(v:number)=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(v);
export function kitchenSize(k:Kitchen){
  const runs=[k.a,...(k.layout==='corner'?[k.b]:k.layout==='u'?[k.b,k.c]:[])];
  return runs.map(v=>v/10).join(' × ')+' см · потолок '+k.height/10+' см'+(k.layout==='island'?' · остров '+k.islandLength/10+' × '+k.islandDepth/10+' см':'');
}
export const wardrobeSize=(w:Wardrobe)=>[w.w,w.h,w.d].map(v=>v/10).join(' × ')+' см'+(w.shape==='corner'?' + боковая сторона '+w.returnWidth/10+' см':'');
