import {useRef,useState} from 'react';
import {fixtureName,kitchenPlan,runPose,runName} from './pricing';
import type {Fixture,Kitchen,Spot} from './pricing';
import {opening} from './kitchen-layout';
const codes:Partial<Record<Fixture,string>>={sink:'Мойка',hob:'Плита',dishwasher:'ПММ',washer:'СМ',fridge:'Холод.',microwave:'СВЧ'};
export function FloorPlan({k,onMove,active,onActive,cabinet,onCabinet}:{k:Kitchen;onMove:(id:Fixture,spot:Spot)=>void;active:Fixture;onActive:(f:Fixture)=>void;cabinet:string;onCabinet:(id:string)=>void}){
  const svg=useRef<SVGSVGElement>(null),drag=useRef<{id:Fixture;x:number;y:number;target:SVGGElement}|null>(null);
  const [hover,setHover]=useState(false);
  const {runs}=kitchenPlan(k);
  const positions=runs.map((r,i)=>runPose(k,r,i));
  const depth=Math.max(k.roomDepth,...positions.map((p,i)=>p.z+(positions[i].angle?runs[i].length:runs[i].depth)/2));
  const width=Math.max(k.a,k.layout==='island'?k.islandLength:0);
  const window=opening(k.windowWidth,k.windowAt,k.a);
  const door=opening(k.doorWidth,k.doorAt,k.a);
  return <div className="floor-plan"><svg ref={svg} role="group" aria-label="Интерактивный план кухни" viewBox={[-width/2-200,-230,width+400,depth+410].join(' ')}
    onPointerMove={e=>{if(drag.current&&Math.hypot(e.clientX-drag.current.x,e.clientY-drag.current.y)>5)setHover(true);}}
    onPointerCancel={()=>{drag.current=null;setHover(false);}}
    onPointerUp={e=>{
      const start=drag.current;drag.current=null;setHover(false);
      if(start?.target.hasPointerCapture(e.pointerId))start.target.releasePointerCapture(e.pointerId);
      const canvas=svg.current,matrix=canvas?.getScreenCTM();
      if(!canvas||!matrix||!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)<5)return;
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
      const target=positions.map((pose,i)=>{
        const angle=pose.angle*Math.PI/180,dx=p.x-pose.x,dz=p.y-pose.z;
        const along=dx*Math.cos(angle)+dz*Math.sin(angle),across=-dx*Math.sin(angle)+dz*Math.cos(angle);
        const run=runs[i],distance=Math.hypot(Math.max(0,Math.abs(along)-run.length/2),Math.max(0,Math.abs(across)-run.depth/2));
        return {run:i,position:Math.max(0,Math.min(100,Math.round((along/run.length+.5)*100))),distance};
      }).sort((a,b)=>a.distance-b.distance)[0];
      if(start.id==='sink'&&p.y>=0&&p.y<=600){
        if(p.x>=width/2-550&&runs.some(run=>run.side==='right')){onMove('sink',{run:0,position:100});return;}
        if(p.x<=-width/2+550&&runs.some(run=>run.side==='left')){onMove('sink',{run:0,position:0});return;}
      }
      if(target.distance<420)onMove(start.id,target);
    }}>
    <rect x={-k.a/2} y="0" width={k.a} height={k.roomDepth} fill="#e9ddcc" stroke="#675646" strokeWidth="26"/>
    {window.width>0&&<path d={'M '+(window.x-window.width/2)+' 0 h '+window.width} stroke="#609198" strokeWidth="40"/>}
    {door.width>0&&<g><path d={'M '+(door.x-door.width/2)+' '+k.roomDepth+' h '+door.width} stroke="#fff1df" strokeWidth="45"/><path d={'M '+(door.x-door.width/2)+' '+k.roomDepth+' v '+(-door.width)} stroke="#7b624d" strokeWidth="20" strokeDasharray="35 20"/></g>}
    {runs.map((run,i)=><g key={i} transform={'translate('+positions[i].x+' '+positions[i].z+') rotate('+positions[i].angle+')'} aria-label={runName(i,run)}>
      {run.island&&k.islandStyle==='bar'?<rect x={-run.length/2} y={-run.depth/2} width={run.length} height={run.depth} rx="22" fill="#9d7c61" stroke="#f5e8d6" strokeWidth="14"/>:run.modules.map((m,j)=>{
        const id=m.fixture,x=m.start-run.length/2,cab=m.id&&m.width>=330?m.id:undefined;
        const name=id?fixtureName(id):cab?'Шкаф '+(Number(cab.split(':')[1])+1)+' — '+runName(i,run):undefined;
        const choose=()=>{if(id)onActive(id);else if(cab)onCabinet(cab);};
        return <g key={id??cab??j} className={id?'plan-fixture'+(hover&&active===id?' dragging':''):cab?'plan-cabinet':undefined}
          role={name?'button':undefined} tabIndex={name?0:undefined} aria-label={name} aria-pressed={id?active===id:cab?cabinet===cab:undefined}
          onKeyDown={name?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}}:undefined}
          onPointerDown={id?e=>{choose();drag.current={id,x:e.clientX,y:e.clientY,target:e.currentTarget};e.currentTarget.setPointerCapture(e.pointerId);}:undefined}
          onClick={cab?choose:undefined}>
          <rect x={x+4} y={-run.depth/2+4} width={Math.max(0,m.width-8)} height={run.depth-8} fill={id?(active===id?'#4c675d':'#796653'):cab&&cabinet===cab?'#846043':m.kind==='blind'?'#ad9a81':m.drawers?'#94764e':'#c3a889'} stroke="#eee1cd" strokeWidth="12"/>
          {(id||cab)&&<text x={x+m.width/2} y="34" textAnchor="middle" fill={id||cabinet===cab?'#fff7eb':'#47372b'} fontSize={Math.min(150,m.width*.25)} fontWeight="650">{id?(codes[id]??fixtureName(id)):Number(cab!.split(':')[1])+1}</text>}
        </g>;})}
    </g>)}
    <text x="0" y="-75" textAnchor="middle" fill="#574740" fontSize="118">{k.a/10} см</text>
    </svg><p className="fine">Перетащите технику или пенал. Нажмите на пронумерованный шкаф, чтобы выбрать его.</p></div>;
}
