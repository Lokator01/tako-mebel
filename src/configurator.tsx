import {lazy,Suspense,useEffect,useState,Component,useRef} from 'react';
import type {ReactNode} from 'react';
import {RotateCcw,Maximize,Square,Minus,Plus,Layers,Lightbulb,SlidersHorizontal} from 'lucide-react';
import {Check,Select,Segments,Size,Steps} from './ui';
import {asset,swatch} from './catalog';
import {facade,layouts,tones,tops,kitchenSize,wardrobeSize,normalizeKitchen,normalizeWardrobe,sectionLimits,shelfLimit,drawerLimit,baseBay,doorCount,wardrobeClearHeight,bayGeometry,mirroredDoor,maxSlidingDoors,applianceLabels,kitchenPlan,cabinetOptions} from './pricing';
import type {Appliance,Bay,Kitchen,Wardrobe,Tone,Layout} from './pricing';
import {contacts} from './brand';
const Scene=lazy(()=>import('./wardrobe-scene'));
const woodList:Tone[]=['walnut','oak','light','smoked','cashmere','milk','graphite','olive','gray'];
type View='outside'|'inside'|'hidden';
export type SceneCommand={kind:'front'|'reset'|'in'|'out'|'drawers'|'export'|'switch';stamp:number};
export type Room='studio'|'wall'|'niche';
export type LightMode='auto'|'on'|'off';
function Samples({options,value,onChange}:{options:Tone[];value:Tone;onChange:(t:Tone)=>void}){
  return <div className="samples" role="group" aria-label="Оттенок фасадов">{options.map(t=><button type="button" aria-pressed={t===value} key={t} onClick={()=>onChange(t)}><img src={swatch(t)} alt=""/><span>{tones[t]}</span></button>)}</div>;
}
const presets={clothes:'Для одежды',shelves:'Больше полок',drawers:'Больше ящиков',mixed:'Комбинированное',custom:'Своя настройка'};
export function WardrobeSettings({w,onChange,step,setStep,bay,setBay,editing,setEditing}:{w:Wardrobe;onChange:(w:Wardrobe)=>void;step:number;setStep:(i:number)=>void;bay:number;setBay:(i:number)=>void;editing:boolean;setEditing:(v:boolean)=>void}){
  const [preset,setPreset]=useState<keyof typeof presets>('custom');
  const i=Math.min(bay,w.count-1),b=w.bays[i];
  const set=<K extends keyof Wardrobe>(key:K,value:Wardrobe[K])=>onChange(normalizeWardrobe({...w,[key]:value}));
  const changeBay=(patch:Partial<Bay>)=>{setPreset('custom');set('bays',w.bays.map((section,j)=>j===i?{...section,...patch}:section));};
  const limits=sectionLimits(w.w,w.doors),insideHeight=wardrobeClearHeight(w);
  return <Steps step={step} setStep={setStep} items={[
    <><Segments label="Форма шкафа" value={w.shape} options={{straight:'Прямой',corner:'Угловой'}} onChange={v=>set('shape',v)}/>
    <Segments label="Тип дверей" value={w.doors} options={w.w>=900?{swing:'Распашные',slide:'Купе'}:{swing:'Распашные'}} onChange={v=>set('doors',v)}/>
    <Size label="Ширина" value={w.w} min={450} max={4000} onChange={v=>set('w',v)}/><Size label="Высота" value={w.h} min={1800} max={2800} onChange={v=>set('h',v)}/><Size label="Глубина" value={w.d} min={350} max={800} onChange={v=>set('d',v)}/>
    {w.shape==='corner'&&<><Size label="Боковая сторона" value={w.returnWidth} min={w.d+400} max={2600} onChange={v=>set('returnWidth',v)}/><p className="fine">Боковая секция справа оснащена распашными фасадами.</p></>}
    <Size label="Секции" value={w.count} min={limits.min} max={limits.max} onChange={v=>set('count',v)} unit="шт." step={1}/>
    {w.doors==='slide'?<Size label="Раздвижные полотна" value={doorCount(w)} min={2} max={maxSlidingDoors(w.w)} onChange={v=>set('leaves',v)} unit="шт." step={1}/>:<p className="fine">Распашных дверей: {doorCount(w)}. Для одной двери выберите ширину до 65 см и одну секцию.</p>}
    <p className="fine">Доступно секций: {limits.min}–{limits.max}. Для широких проёмов нагрузку на полки и направляющие проверяет проектировщик.</p>
    <Segments label="Конструкция" value={w.construction} options={{case:'Корпусный',built:'Встроенный'}} onChange={v=>set('construction',v)}/>
    <details className="additional"><summary>Опоры и натяжной потолок</summary><Size label="Зазор до потолка" value={w.ceilingGap} min={0} max={300} onChange={v=>set('ceilingGap',v)}/><Size label="Высота ножек" value={w.supportHeight} min={60} max={160} onChange={v=>set('supportHeight',v)}/><Check label="Закрыть ножки цоколем" value={w.plinth} onChange={v=>set('plinth',v)}/><p className="fine">Высота шкафа включает опоры. Зазор добавляется над корпусом и виден в режиме ниши.</p></details></>,
    <><Select label="Материал фасадов" value={w.material} options={facade} onChange={v=>set('material',v)}/><Samples options={woodList} value={w.tone} onChange={v=>set('tone',v)}/><Select label="Зеркало в рамке" value={w.mirror} options={{none:'Без зеркала',left:'На левой двери',...(doorCount(w)%2===1&&doorCount(w)>2?{center:'На средней двери'}:{}),right:'На правой двери',all:'На всех фасадах'}} onChange={v=>set('mirror',v)}/></>,
    <><Select label="Готовое наполнение" value={preset} options={presets} onChange={v=>{
      setPreset(v);
      if(v==='custom'){setEditing(true);return;}
      set('bays',Array.from({length:w.count},(_,j)=>{
        if(v==='clothes')return {...baseBay(j),rod:true,shelves:0};
        if(v==='shelves')return {rod:false,loft:true,shelves:5,drawers:0};
        if(v==='drawers')return {rod:false,loft:true,shelves:2,drawers:4};
        return j===1?{rod:false,loft:true,shelves:3,drawers:3}:baseBay(j);
      }));
    }}/><Check label="Подсветка шкафа" value={w.light} onChange={v=>set('light',v)}/>
    <details className="additional" open={editing} onToggle={e=>setEditing(e.currentTarget.open)}><summary>Настроить отдельную секцию</summary><div className="segments" role="group" aria-label="Секция шкафа">{w.bays.map((_,j)=><button key={j} aria-pressed={i===j} onClick={()=>setBay(j)}>Секция {j+1}</button>)}</div>
    <Size key={i+'s'} label="Полки" min={0} max={shelfLimit(insideHeight,b)} value={b.shelves} onChange={v=>changeBay({shelves:v})} unit="шт." step={1}/>
    <Size key={i+'d'} label="Ящики" min={0} max={drawerLimit(insideHeight,b)} value={b.drawers} onChange={v=>changeBay({drawers:v})} unit="шт." step={1}/>
    {b.drawers>0&&<Select label="Расположение ящиков" value={b.drawerPosition??'bottom'} options={{bottom:'Внизу',middle:'Посередине',top:'Сверху'}} onChange={v=>changeBay({drawerPosition:v})}/>}
    <Check label="Штанга для одежды" value={b.rod} onChange={v=>changeBay({rod:v})}/><Check label="Антресольная полка" value={b.loft} onChange={v=>changeBay({loft:v})}/>
    <p className="fine">Лимиты учитывают высоту секции и место под штангу, полки и ящики.</p></details></>,
  ]}/>;
}
class SceneBoundary extends Component<{children:ReactNode;fallback:ReactNode},{error:boolean}>{
  state={error:false};static getDerivedStateFromError(){return {error:true};}
  render(){return this.state.error?this.props.fallback:this.props.children;}
}
function Facade2D({w,view,bayIndex}:{w:Wardrobe;view:View;bayIndex:number}){
  const width=w.w/10,height=w.h/10,count=doorCount(w),bayWidth=width/w.count;
  return <svg className="diagram" viewBox={[-18,-20,width+36,height+42].join(' ')} role="img" aria-label={view==='outside'?'Параметрическая схема фасадов':'Параметрическая схема наполнения'}>
    <rect width={width} height={height} rx="1" fill="#6b503d" stroke="#382a20"/>
    {view==='outside'?Array.from({length:count},(_,i)=><g key={i}><rect x={i*width/count+1} y="1" width={width/count-2} height={height-w.supportHeight/10} fill="#aa8a6e" stroke="#42352a"/>{mirroredDoor(w,i)&&<rect x={i*width/count+4} y="4" width={width/count-8} height={height-w.supportHeight/10-6} fill="#c6c1b9"/>}<path d={'M '+((i+1)*width/count-6)+' '+(height*.45)+' v 18'} stroke="#352a21" strokeWidth="1.8"/></g>):w.bays.map((b,i)=>{
      const x=i*bayWidth,g=bayGeometry(w,b), lower=height-g.drawerBase/10;
      const top=height-g.rodY/10;
      return <g key={i}><rect x={x+2} y="2" width={bayWidth-4} height={height-w.supportHeight/10-2} fill={i===bayIndex?'#d4b68f':'#b9a593'}/>
        {b.loft&&<rect x={x+2} y="28" width={bayWidth-4} height="2" fill="#624835"/>}
        {b.rod&&<path d={'M '+(x+4)+' '+top+' h '+(bayWidth-8)} stroke="#514b43" strokeWidth="2"/>}
        {Array.from({length:b.drawers},(_,j)=><g key={j}><rect x={x+3} y={lower-(j+1)*20.5} width={bayWidth-6} height="19.5" fill="#80624c"/><path d={'M '+(x+bayWidth/2-5)+' '+(lower-(j+1)*20.5+8)+' h 10'} stroke="#30231b" strokeWidth="2"/></g>)}
        {g.shelves.map((y,j)=><rect key={j} x={x+2} y={height-y/10} width={bayWidth-4} height="2" fill="#624835"/>)}</g>;
    })}
    <text x={width/2} y={height+15} textAnchor="middle" fill="#49382a" fontSize="8">{wardrobeSize(w)}</text>
  </svg>;
}
export function WardrobeVisual({w,view,setView,bayIndex,onEdit}:{w:Wardrobe;view:View;setView:(v:View)=>void;bayIndex:number;onEdit:()=>void}){
  const [failed,setFailed]=useState(false),[command,setCommand]=useState<SceneCommand|null>(null),[expanded,setExpanded]=useState(false);
  const [room,setRoom]=useState<Room|null>(null),[lighting,setLighting]=useState<LightMode>('auto');
  const scene=useRef<HTMLDivElement>(null);
  const fallback=<div className="fallback"><img src={asset('swatch-oak')} alt="Пример отделки из дуба"/><Facade2D w={w} view={view} bayIndex={bayIndex}/><span>Режим 2D · схема по вашим размерам</span></div>;
  const issue=()=>setFailed(true);
  const is3D=contacts.enable3D&&!failed;
  const send=(kind:SceneCommand['kind'])=>setCommand({kind,stamp:performance.now()});
  const fullscreen=async()=>{
    if(document.fullscreenElement){await document.exitFullscreen();return;}
    if(expanded){setExpanded(false);return;}
    try {if(!scene.current?.requestFullscreen)throw new Error();await scene.current.requestFullscreen();}catch{setExpanded(true);}
  };
  const effectiveRoom=room??(w.construction==='built'||w.ceilingGap?'niche':w.tone==='milk'||w.tone==='light'?'wall':'studio');
  return <div className="wardrobe-view"><div className="preview-options">
    {is3D&&<Segments label="Окружение шкафа" value={effectiveRoom} options={{studio:'Без стены',wall:'У стены',niche:'В нише'}} onChange={setRoom}/>}
    <button className="btn quiet edit-sections" onClick={onEdit}><SlidersHorizontal size={15}/>Настроить секции</button>
  </div><div ref={scene} className={'wardrobe-visual'+(expanded?' expanded':'')} onKeyDown={e=>{if(e.key==='Escape')setExpanded(false);}}>
    {is3D?<SceneBoundary fallback={fallback}><Suspense fallback={<div className="scene-loading" role="status">Загружаем 3D-модель…</div>}><Scene config={w} view={view} command={command} room={effectiveRoom} lighting={lighting} selectedBay={view==='outside'?-1:bayIndex} onFailure={issue}/></Suspense></SceneBoundary>:fallback}
    <div className="scene-top"><Segments label="Вид шкафа" value={view} options={{outside:'Снаружи',inside:'Внутри',...(w.doors==='slide'?{hidden:'Скрыть фасады'}:{})}} onChange={setView}/><button className="icon-btn" title="На весь экран" aria-label="На весь экран" onClick={()=>void fullscreen()}><Maximize size={19}/></button></div>
    {is3D&&<div className="scene-tools">{w.light&&<button className="icon-btn" aria-label={'Подсветка: '+{auto:'авто',on:'включена',off:'выключена'}[lighting]} title={'Подсветка: '+{auto:'авто',on:'включена',off:'выключена'}[lighting]} onClick={()=>setLighting(lighting==='auto'?'on':lighting==='on'?'off':'auto')}><Lightbulb size={18}/></button>}<button className="icon-btn" aria-label="Фронтальный вид" title="Фронтальный вид" onClick={()=>send('front')}><Square size={18}/></button><button className="icon-btn" aria-label="Исходный ракурс" title="Исходный ракурс" onClick={()=>send('reset')}><RotateCcw size={18}/></button><button className="icon-btn" aria-label="Приблизить" onClick={()=>send('in')}><Plus size={18}/></button><button className="icon-btn" aria-label="Отдалить" onClick={()=>send('out')}><Minus size={18}/></button><button className="icon-btn" title="Доступная схема 2D" aria-label="Перейти в режим 2D" onClick={()=>setFailed(true)}><Layers size={18}/></button></div>}
    {!is3D&&contacts.enable3D&&<button className="icon-btn retry" aria-label="Вернуться в 3D" title="Вернуться в 3D" onClick={()=>setFailed(false)}><Layers size={18}/></button>}
  </div>{is3D&&(w.light||view!=='outside'&&!!w.bays[bayIndex]?.drawers)&&<div className="light-controls">{w.light&&<><span>Подсветка</span><Segments label="Режим подсветки" value={lighting} options={{auto:'При открытии',on:'Включена',off:'Выключена'}} onChange={setLighting}/></>}
    {view!=='outside'&&!!w.bays[bayIndex]?.drawers&&<button className="btn quiet edit-sections" onClick={()=>{if(w.doors==='slide'&&view!=='hidden')setView('hidden');send('drawers');}}>Выдвинуть или закрыть ящики секции {bayIndex+1}</button>}</div>}</div>;
}
