import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {Box,Download,Maximize2,Minus,Plus,RotateCcw} from 'lucide-react';
import {contacts} from './brand';
import {swatch} from './catalog';
import {Check,Segments,Select,Size} from './ui';
import {FloorPlan} from './kitchen-plan';
import {budgetOption,estimateSources,fromArea,kitchenSummary} from './kitchen-layout';
import {applianceLabels,cabinetOptions,facade,fixtureName,kitchenCost,layouts,money,normalizeKitchen,runName,tones,tops} from './pricing';
import type {Appliance,CabinetDetail,Fixture,Kitchen,Spot,Tone} from './pricing';
import type {SceneCommand} from './configurator';
const KitchenScene=lazy(()=>import('./kitchen-scene'));
const tabs={size:'Размеры',fixtures:'Техника',material:'Материалы',modules:'Шкафы',room:'Комната'} as const;
const palette:Tone[]=['graphite','milk','cashmere','oak','light','walnut','olive','gray'];
const quick:Appliance[]=['dishwasher','fridge','microwave','washer'];
const shortNames={dishwasher:'Посудомойка',fridge:'Холодильник',microwave:'СВЧ',washer:'Стиральная машина'};
const layoutPaths={straight:'M8 11H57',corner:'M8 31V11H57',u:'M8 31V11H57V31',g:'M8 31V11H57V31H36',island:'M8 10H57 M21 29H45'};
const detailDefault:CabinetDetail={count:1,face:240,flap:'hinge'};
const bodyOptions={...Object.fromEntries(palette.map(t=>[t,tones[t]])),'':'В цвет нижних фасадов'};
const topDescription={hpl:'Доступный вариант для повседневной кухни. Защищайте стыки от стоячей воды и используйте подставку под горячее.',compact:'Тонкая плита с влагостойким сердечником. Кромки и вырезы всё равно нужно правильно обработать.',acrylic:'Можно сформировать плавные переходы и малозаметные стыки. Поверхность чувствительна к царапинам и горячей посуде.',quartz:'Плотный, малопористый материал. Тяжелее других вариантов и требует надёжной опоры. Горячую посуду лучше ставить на подставку.'};
const facadeDescription={ldsp:'Практичный бюджетный вариант. Если вода попадёт в незащищённый стык, плита может разбухнуть.',film:'Плёнка позволяет выбрать фактуру и цвет. Длительное тепло и пар рядом с техникой могут повредить облицовку.',enamel:'Ровный цвет и матовая поверхность. Покрытие требует бережного обращения возле кромок.',veneer:'Тонкий слой натуральной древесины с живым рисунком. Покрытие защищает поверхность, а воду лучше вытирать сразу.'};
export const saveFile=(body:Blob,filename:string)=>{
  const url=URL.createObjectURL(body),a=document.createElement('a');a.href=url;a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
};
function ToneChoices({label,value,onChange}:{label:string;value:Tone;onChange:(t:Tone)=>void}){
  return <div><p className="control-label">{label}</p><div className="samples" role="group" aria-label={label}>{palette.map(t=><button type="button" aria-pressed={t===value} key={t} onClick={()=>onChange(t)}><img src={swatch(t)} alt=""/><span>{tones[t]}</span></button>)}</div></div>;
}
export function EstimateCard({k,onChange,budget,setBudget,onSubmit,onShare,onReset}:{k:Kitchen;onChange:(k:Kitchen)=>void;budget:number;setBudget:(n:number)=>void;onSubmit:()=>void;onShare:()=>void;onReset:()=>void}){
  const estimate=kitchenCost(k),[showBudget,setShowBudget]=useState(false);
  const option=showBudget&&budget>0?budgetOption(k,budget):null;
  return <div className="price-panel tako-estimate" id="config-price">
    <p className="eyebrow">Рыночный ориентир за мебель</p>
    <div className="estimate-range" aria-live="polite">{money(estimate.min)} – {money(estimate.max)}</div>
    <p className="fine">Диапазон по открытым ценам других производителей. Смету TAKO готовит после обсуждения и замера. Техника и подключение оплачиваются отдельно.</p>
    <details className="breakdown"><summary>Что учтено в расчёте</summary><dl>{estimate.items.map(item=><div key={item.label}><dt>{item.label}</dt><dd>{money(item.value)}</dd></div>)}</dl><p className="fine">{estimateSources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label}</a>)}</p></details>
    <details className="breakdown" open={showBudget} onToggle={e=>setShowBudget(e.currentTarget.open)}><summary>Подобрать вариант по бюджету</summary><label className="field">Мой бюджет, ₽<input type="number" inputMode="numeric" min="0" max="20000000" step="1000" value={budget||''} onChange={e=>setBudget(Math.max(0,Math.min(20000000,Number(e.target.value)||0)))} placeholder="Например, 250000"/></label>
      {option&&<div className="budget-option"><p>{option.estimate.max<=budget?'Диапазон укладывается в бюджет.':'Даже простая комплектация может выйти за бюджет.'} {money(option.estimate.min)} – {money(option.estimate.max)}.</p>{option.changed&&<button className="btn quiet" onClick={()=>onChange(option.config)}>Посмотреть {facade[option.config.material]}, {tops[option.config.top]}{option.config.noUpper?' без верхнего ряда':''}</button>}</div>}
    </details>
    <button className="btn solid full" onClick={onSubmit}>Отправить проект</button><div className="price-actions"><button onClick={onShare}>Скопировать ссылку на 3D</button><button onClick={onReset}>Сбросить</button></div>
  </div>;
}
export function KitchenBuilder({k,onChange,budget,setBudget,onSubmit,onShare,onReset}:{k:Kitchen;onChange:(k:Kitchen)=>void;budget:number;setBudget:(n:number)=>void;onSubmit:()=>void;onShare:()=>void;onReset:()=>void}){
  const [tab,setTab]=useState<keyof typeof tabs>('size'),[view,setView]=useState<'3d'|'plan'>('3d'),[room,setRoom]=useState(true),[inside,setInside]=useState(false);
  const [fixture,setFixture]=useState<Fixture>('sink'),[failed,setFailed]=useState(false),[near,setNear]=useState(false);
  const [command,setCommand]=useState<SceneCommand|null>(null),[status,setStatus]=useState(''),[exporting,setExporting]=useState(false);
  const [area,setArea]=useState(''),[moduleId,setModuleId]=useState('');
  const viewport=useRef<HTMLDivElement>(null),panel=useRef<HTMLDivElement>(null);
  const active=view==='3d'&&!failed&&contacts.enable3D;
  const {plan,notes}=kitchenSummary(k);
  const modules=plan.runs.flatMap((run,i)=>run.modules.filter(m=>m.id&&m.width>=330&&!(run.island&&k.islandStyle==='bar')).map((module,j)=>({module,label:runName(i,run)+' · '+(j+1)+' · '+Math.round(module.width/10)+' см'})));
  const selected=modules.find(m=>m.module.id===moduleId)??modules[0];
  const id=selected?.module.id??'',detail=k.cabinetDetails[id]??detailDefault;
  const actual=plan.runs.flatMap((run,i)=>run.modules.filter(m=>m.kind===fixture).map(m=>({run:i,position:Math.round((m.start+m.width/2)/run.length*100)})))[0];
  const spot=k.positions[fixture]??actual??{run:0,position:50};
  useEffect(()=>{
    const node=viewport.current;
    if(!node||near)return;
    const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting)setNear(true);},{rootMargin:'200px'});
    observer.observe(node);return ()=>observer.disconnect();
  },[near]);
  const set=<K extends keyof Kitchen>(key:K,value:Kitchen[K])=>onChange(normalizeKitchen({...k,[key]:value}));
  const move=(name:Fixture,to:Spot)=>set('positions',{...k.positions,[name]:to});
  const setDetail=(delta:Partial<CabinetDetail>)=>set('cabinetDetails',{...k.cabinetDetails,[id]:{...detail,...delta}});
  const toggle=(name:Appliance)=>{
    const has=k.appliances.includes(name);
    if(has&&fixture===name)setFixture('sink');
    if(!has)setFixture(name);
    set('appliances',has?k.appliances.filter(a=>a!==name):[...k.appliances,name]);
  };
  const send=(kind:SceneCommand['kind'])=>setCommand({kind,stamp:performance.now()});
  const openEditor=()=>{setTab('fixtures');setView('plan');};
  function exportFile(result:ArrayBuffer|null){
    setExporting(false);
    if(!result){setStatus('Не удалось выгрузить 3D. Ссылку на проект можно скопировать ниже.');return;}
    saveFile(new Blob([result],{type:'model/gltf-binary'}),'TAKO-кухня.glb');
    setStatus('Модель сохранена. Откройте GLB в просмотрщике с поддержкой glTF.');
  }
  async function fullscreen(){
    try{if(document.fullscreenElement){await document.exitFullscreen();return;}await viewport.current?.requestFullscreen();}
    catch{setStatus('Полноэкранный режим недоступен в этом браузере.');}
  }
  const planView=<FloorPlan k={k} onMove={move} active={fixture} onActive={f=>{setFixture(f);setTab('fixtures');}}/>;
  return <><div className="tako-builder-top" aria-label="Быстро добавить технику">
    <button className="plan-action" onClick={openEditor}>Переставить мойку и плиту</button>
    {quick.map(a=><button key={a} aria-pressed={k.appliances.includes(a)} onClick={()=>toggle(a)}>{k.appliances.includes(a)?'✓ ':''}{shortNames[a as keyof typeof shortNames]}</button>)}
    <button aria-pressed={k.hood} onClick={()=>set('hood',!k.hood)}>Вытяжка</button>
  </div><div className="builder-grid tako-builder"><div className="visual-column">
    <div className="preview-options"><Segments label="Вид проекта" value={active?'3d':'plan'} options={{'3d':'3D‑модель',plan:'План сверху'}} onChange={v=>{setView(v);setFailed(false);}}/><div className="segments">{active&&<><button aria-pressed={room} onClick={()=>setRoom(!room)}>Стены</button><button aria-pressed={inside} onClick={()=>setInside(!inside)}>Открыть шкафы</button></>}</div></div>
    <div ref={viewport} className={'tako-model '+(active?'wardrobe-visual':'tako-model-plan')}>
      {active&&near?<><Suspense fallback={<div className="scene-loading" role="status">Загружаем 3D‑модель…</div>}><KitchenScene config={k} wall={room} inside={inside} command={command} onFailure={()=>setFailed(true)} onExport={exportFile} onLight={()=>set('switchOn',!k.switchOn)}/></Suspense><div className="scene-top"><span className="scene-label">{layouts[k.layout]}</span><button className="icon-btn" aria-label="На весь экран" onClick={()=>void fullscreen()}><Maximize2 size={17}/></button></div>
        <div className="scene-tools"><button className="icon-btn" aria-label="Исходный ракурс" onClick={()=>send('reset')}><RotateCcw size={17}/></button><button className="icon-btn" aria-label="Приблизить" onClick={()=>send('in')}><Plus size={19}/></button><button className="icon-btn" aria-label="Отдалить" onClick={()=>send('out')}><Minus size={19}/></button></div></>:planView}
    </div>
    {failed&&<p className="fine plan-fallback" role="status">В этом браузере доступен интерактивный план. Размеры, техника и материалы сохраняются в ссылке на проект.</p>}
    <div className="model-foot"><p className="fine">{active?'Перетащите для поворота. Нажмите на фасад, чтобы открыть его.':''}</p>{active&&near&&<button className="btn quiet" disabled={exporting} onClick={()=>{setStatus('');setExporting(true);send('export');}}><Download size={16}/>{exporting?'Готовим файл…':'Скачать 3D (.glb)'}</button>}</div>
    {status&&<p className="fine" role="status">{status}</p>}{notes.length>0&&<div className="config-warning" role="status">{notes.map(note=><p key={note}>{note}</p>)}</div>}
  </div><div ref={panel} className="config-panel tako-controls">
    <Segments label="Настройки кухни" value={tab} options={tabs} onChange={setTab}/>
    <div className="tako-setting" aria-label={tabs[tab]}>
      {tab==='size'&&<>
        <div className="layout-options tako-layout" role="group" aria-label="Планировка">{(Object.keys(layouts) as Kitchen['layout'][]).map(l=><button key={l} aria-pressed={l===k.layout} onClick={()=>set('layout',l)}><svg viewBox="0 0 65 42" aria-hidden="true"><path d={layoutPaths[l]} fill="none" stroke="currentColor" strokeWidth="5"/></svg>{layouts[l]}</button>)}</div>
        <form className="area-field" onSubmit={e=>{e.preventDefault();if(Number(area)>0)onChange(fromArea(k,Number(area)));}}><label className="field">Площадь комнаты, м²<input type="number" min="4" max="48" step=".1" value={area} onChange={e=>setArea(e.target.value)} placeholder="Например, 8"/></label><button className="btn quiet" type="submit">Подставить размеры</button></form>
        <Size label="Основная стена" min={Math.max(1200,k.sinkWidth+700)} max={6500} value={k.a} onChange={v=>set('a',v)}/>
        {['corner','u','g'].includes(k.layout)&&<Size label="Правая сторона" min={1200} max={6500} value={k.b} onChange={v=>set('b',v)}/>}
        {['u','g'].includes(k.layout)&&<Size label="Левая сторона" min={1200} max={6500} value={k.c} onChange={v=>set('c',v)}/>}
        {k.layout==='g'&&<Size label="Полуостров" min={650} max={2400} value={k.peninsula} onChange={v=>set('peninsula',v)}/>}
        <Size label="Глубина комнаты" min={1600} max={7500} value={k.roomDepth} onChange={v=>set('roomDepth',v)}/>
        <Size label="Высота потолка" min={2200} max={3600} value={k.height} onChange={v=>set('height',v)}/>
        <Size label="Высота столешницы" min={790} max={1050} value={k.workHeight} onChange={v=>set('workHeight',v)}/>
        {k.approximate&&<p className="fine">Размеры получены из площади. Уточните реальные стороны помещения.</p>}
        {k.layout==='island'&&<><Select label="Наполнение острова" value={k.islandStyle} options={{cabinets:'Шкафы под столешницей',bar:'Два уровня, открытая полка и барные стулья'}} onChange={v=>set('islandStyle',v)}/><Size label="Длина острова" min={900} max={3600} value={k.islandLength} onChange={v=>set('islandLength',v)}/><Size label="Глубина острова" min={600} max={1400} value={k.islandDepth} onChange={v=>set('islandDepth',v)}/><Size label="Смещение острова от центра" min={-2000} max={2000} value={k.islandOffset} onChange={v=>set('islandOffset',v)}/><Size label="Расстояние от шкафов до острова" min={550} max={2000} value={k.islandGap} onChange={v=>set('islandGap',v)}/>{k.islandStyle==='bar'&&<Size label="Барные стулья" min={0} max={4} value={k.stools} unit="шт." step={1} onChange={v=>set('stools',v)}/>}</>}
      </>}
      {tab==='fixtures'&&<>
        <Select label="Переставить на плане" value={fixture} options={Object.fromEntries((['sink',...k.appliances] as Fixture[]).map(name=>[name,fixtureName(name)]))} onChange={setFixture}/>
        <Select label="Сторона" value={String(Math.min(spot.run,plan.runs.length-1))} options={Object.fromEntries(plan.runs.map((r,i)=>[i,runName(i,r)]))} onChange={v=>move(fixture,{...spot,run:Number(v)})}/>
        <Size label="Положение вдоль стороны" min={0} max={100} value={spot.position} unit="%" step={1} onChange={v=>move(fixture,{...spot,position:v})}/>
        {actual&&actual.run!==spot.run&&<p className="fine">На выбранной стороне мало места. Модуль размещён на другой стороне.</p>}
        {actual&&actual.run===spot.run&&Math.abs(actual.position-spot.position)>12&&<p className="fine">Модуль сдвинут к ближайшему свободному месту.</p>}
        <button className="btn outline" onClick={()=>setView(active?'plan':'3d')}>{active?'Перетаскивать на плане':'Посмотреть изменения в 3D'}</button>
        <Select label="Мойка" value={k.roundSink?'round':'rect'} options={{rect:'Прямоугольная',round:'Круглая'}} onChange={v=>set('roundSink',v==='round')}/><Size label={k.roundSink?'Диаметр мойки':'Ширина мойки'} min={300} max={k.roundSink?480:650} value={k.sinkWidth} onChange={v=>set('sinkWidth',v)}/>
        <p className="fine">Мойка и газовая панель включены в эскиз. Коммуникации и модели приборов уточняются при проектировании.</p>
      </>}
      {tab==='material'&&<>
        <Select label="Материал фасадов" value={k.material} options={facade} onChange={v=>set('material',v)}/><p className="fine">{facadeDescription[k.material]}</p>
        <ToneChoices label="Нижние фасады" value={k.tone} onChange={v=>set('tone',v)}/><ToneChoices label="Верхние фасады" value={k.upper||k.tone} onChange={v=>set('upper',v)}/>
        <Select label="Корпус и открытые полки" value={k.body} options={bodyOptions} onChange={v=>set('body',v as Kitchen['body'])}/><Select label="Столешница" value={k.top} options={tops} onChange={v=>set('top',v)}/><p className="fine">{topDescription[k.top]}</p>
        <Check label="Фартук в цвет столешницы" value={k.splash} onChange={v=>set('splash',v)}/>
      </>}
      {tab==='modules'&&<>
        <Check label="Верхние шкафы" value={!k.noUpper} onChange={v=>set('noUpper',!v)}/><Check label="Шкафы до потолка" value={k.ceiling} onChange={v=>set('ceiling',v)}/>
        {!k.noUpper&&!k.ceiling&&<Size label="Высота верхних шкафов" min={320} max={1050} value={k.upperHeight} onChange={v=>set('upperHeight',v)}/>}
        <Size label="Дополнительные пеналы" min={0} max={4} value={k.towers} unit="шт." step={1} onChange={v=>set('towers',v)}/>
        {selected&&<><Select label="Отдельный модуль" value={id} options={Object.fromEntries(modules.map(m=>[m.module.id,m.label]))} onChange={setModuleId}/>
        <Select label="Нижний шкаф" value={k.cabinetOverrides[id]??'default'} options={{...cabinetOptions,drawers:'Выдвижные ящики'}} onChange={v=>onChange(normalizeKitchen({...k,storage:'custom',cabinetOverrides:{...k.cabinetOverrides,[id]:v}}))}/>
        {selected.module.resizable&&<Size label="Ширина модуля" value={Math.round(selected.module.width)} min={selected.module.resizable.min} max={selected.module.resizable.max} onChange={v=>setDetail({width:v})}/>}
        {k.cabinetOverrides[id]==='drawers'&&<><Size label="Количество ящиков" value={detail.count} min={1} max={4} unit="шт." step={1} onChange={v=>setDetail({count:v})}/><Size label="Высота фасада ящика" value={detail.face} min={110} max={Math.min(550,Math.floor((k.workHeight-125)/detail.count))} onChange={v=>setDetail({face:v})}/></>}
        <Select label="Верхний шкаф над модулем" value={detail.flap} options={{hinge:'Распашное открывание',lift:'Подъём вверх',none:'Без верхнего шкафа'}} onChange={v=>setDetail({flap:v})}/><button className="btn quiet" onClick={()=>{setView('3d');setInside(!inside);}}>{inside?'Закрыть все фасады':'Показать наполнение в 3D'}</button></>}
      </>}
      {tab==='room'&&<>
        <Check label="Подсветка рабочей зоны" value={k.light} onChange={v=>set('light',v)}/><Check label="Свет включён" value={k.switchOn} onChange={v=>set('switchOn',v)}/>
        <Size label="Ширина окна" min={0} max={2700} value={k.windowWidth} onChange={v=>set('windowWidth',v)}/>{k.windowWidth>0&&<Size label="Положение окна" min={0} max={100} value={k.windowAt} unit="%" step={1} onChange={v=>set('windowAt',v)}/>}
        <Size label="Ширина двери" min={0} max={1300} value={k.doorWidth} onChange={v=>set('doorWidth',v)}/>{k.doorWidth>0&&<Size label="Положение двери" min={0} max={100} value={k.doorAt} unit="%" step={1} onChange={v=>set('doorAt',v)}/>}
        <Size label="Розетки на фартуке" min={0} max={6} value={k.outlets} unit="шт." step={1} onChange={v=>set('outlets',v)}/>{k.outlets>0&&<Size label="Положение розеток" min={0} max={100} value={k.socketAt} unit="%" step={1} onChange={v=>set('socketAt',v)}/>}
        {k.layout==='island'&&<Check label="Выдвижная розетка в острове" value={k.popSocket} onChange={v=>set('popSocket',v)}/>}
        <p className="fine">Окно расположено на основной стене, дверь — на противоположной. Размер 0 скрывает проём.</p>
      </>}
    </div>
    <button className="btn quiet mobile-to-model" onClick={()=>{setView('3d');viewport.current?.scrollIntoView({block:'start'});}}>К модели</button>
    <EstimateCard k={k} onChange={onChange} budget={budget} setBudget={setBudget} onSubmit={onSubmit} onShare={onShare} onReset={onReset}/>
  </div></div></>;
}
