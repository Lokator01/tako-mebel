import {createRoot} from 'react-dom/client';
import {useEffect,useState} from 'react';
import {Box,PanelsTopLeft,Phone} from 'lucide-react';
import {TakoHeader,TakoHero,TakoProjects,TakoCaseDetail,TakoProcess,TakoFooter} from './tako-landing';
import {tel} from './tako-content';
import type {Case} from './tako-content';
import {KitchenBuilder} from './kitchen-builder';
import {WardrobeVisual,WardrobeSettings} from './configurator';
import {LeadForm,Privacy} from './lead-form';
import {Modal,Price} from './ui';
import {readDraft,saveDraft,selection,shareLink,copy} from './draft';
import type {Draft} from './draft';
import {kitchenDefault,wardrobeDefault,normalizeKitchen,money} from './pricing';
import type {Kitchen} from './pricing';
import './style.css';
import './tako.css';
type Dialog='lead'|'privacy'|'reset';
function App(){
  const [draft,setDraft]=useState(readDraft),[item,setItem]=useState<Case|null>(null);
  const [dialog,setDialog]=useState<Dialog|null>(null),[consent,setConsent]=useState(false),[budget,setBudget]=useState(0);
  const [step,setStep]=useState(0),[view,setView]=useState<'outside'|'inside'|'hidden'>('outside'),[toast,setToast]=useState('');
  const [bay,setBay]=useState(0),[editing,setEditing]=useState(false);
  const {mode,kitchen,wardrobe}=draft;
  const chosen=selection(mode,draft);
  useEffect(()=>saveDraft(draft),[draft]);
  useEffect(()=>{if(!toast)return;const t=window.setTimeout(()=>setToast(''),3600);return ()=>clearTimeout(t);},[toast]);
  useEffect(()=>{
    if(new URLSearchParams(location.hash.slice(1)).has('config'))history.replaceState(null,'','#constructor');
    if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
  },[]);
  const close=()=>setDialog(null);
  const setKitchen=(k:Kitchen)=>setDraft(d=>({...d,kitchen:k}));
  const changeMode=(m:Draft['mode'])=>{setDraft(d=>({...d,mode:m}));setStep(0);setView('outside');setEditing(false);};
  function showExample(project:Case){
    const config=project.id==='veneer'?{layout:'island' as const,a:3800,roomDepth:3650,islandLength:1800,material:'veneer' as const,tone:'graphite' as const,upper:'graphite' as const,body:'oak' as const,top:'compact' as const,splash:true}:{
      layout:'corner' as const,tone:'milk' as const,upper:'cashmere' as const,body:'cashmere' as const,splash:true};
    setDraft(d=>({...d,mode:'kitchen',kitchen:normalizeKitchen({...kitchenDefault,...config}),origin:{...d.origin,kitchen:project.id}}));
    setItem(null);history.pushState(null,'','#constructor');
    requestAnimationFrame(()=>document.getElementById('constructor')?.scrollIntoView());
  }
  async function copyText(value:string,message:string){
    try{await copy(value);setToast(message);}catch{setToast('Буфер обмена недоступен.');}
  }
  const link=()=>shareLink(draft);
  const share=()=>void copyText(link(),'Ссылка на проект скопирована');
  const submit=()=>setDialog('lead');
  const reset=()=>setDialog('reset');
  return <><a href="#projects" className="skip">Перейти к содержанию</a><TakoHeader/><main><TakoHero/><TakoProjects onCase={setItem}/>
    <section id="constructor" className="section alternate"><div className="container">
      <div className="heading"><div><p className="eyebrow">Планировка и материалы</p><h2>Сделать 3D‑модель</h2></div><p>Соберите эскиз своей кухни и передайте его TAKO. На созвоне можно сразу обсудить размеры, технику и наполнение.</p></div>
      <div className="tako-mode" role="group" aria-label="Что спроектировать"><button aria-pressed={mode==='kitchen'} onClick={()=>changeMode('kitchen')}><PanelsTopLeft size={17}/>Кухня</button><button aria-pressed={mode==='wardrobe'} onClick={()=>changeMode('wardrobe')}><Box size={17}/>Шкаф</button><a href={tel}><Phone size={15}/>Обсудить с TAKO</a></div>
      {mode==='kitchen'?<KitchenBuilder k={kitchen} onChange={setKitchen} budget={budget} setBudget={setBudget} onSubmit={submit} onShare={share} onReset={reset}/>:<div className="builder-grid">
        <div className="visual-column"><WardrobeVisual w={wardrobe} view={view} setView={setView} bayIndex={Math.min(bay,wardrobe.count-1)} onEdit={()=>{setView(wardrobe.doors==='slide'?'hidden':'inside');setStep(2);setEditing(true);if(matchMedia('(max-width: 780px)').matches)requestAnimationFrame(()=>document.getElementById('step-2')?.scrollIntoView());}}/></div>
        <div className="config-panel"><h3>Конструктор шкафа</h3><WardrobeSettings w={wardrobe} step={step} setStep={setStep} bay={bay} setBay={setBay} editing={editing} setEditing={setEditing} onChange={v=>{if(v.doors==='swing'&&view==='hidden')setView('inside');setDraft(d=>({...d,wardrobe:v}));}}/>
          <Price estimate={chosen.estimate} onSend={submit} onShare={share} onCopy={()=>void copyText(chosen.description,'Параметры скопированы')} onReset={reset}/>
        </div></div>}
      </div></section><TakoProcess/></main><TakoFooter onPrivacy={()=>setDialog('privacy')}/>
    {item&&<Modal title={item.title} onClose={()=>setItem(null)} wide><TakoCaseDetail key={item.id} item={item} onModel={()=>showExample(item)}/></Modal>}
    {dialog==='lead'&&<Modal title="Отправить проект" onClose={close}><LeadForm seed={{description:chosen.description,project:chosen,projectUrl:link(),budget:budget&&mode==='kitchen'?money(budget):undefined}} onPrivacy={()=>setConsent(true)}/></Modal>}
    {dialog==='privacy'&&<Modal title="Обработка персональных данных" onClose={close}><Privacy/></Modal>}
    {consent&&<Modal title="Обработка персональных данных" onClose={()=>setConsent(false)}><Privacy/></Modal>}
    {dialog==='reset'&&<Modal title="Сбросить настройки" onClose={close}><h2>Сбросить настройки?</h2><p>Текущая конфигурация вернётся к исходной комплектации.</p><div className="actions"><button className="btn solid" onClick={()=>{setDraft(d=>({...d,[mode]:mode==='kitchen'?kitchenDefault:wardrobeDefault,origin:{...d.origin,[mode]:undefined}}));setBudget(0);setStep(0);setView('outside');close();}}>Сбросить</button><button className="btn outline" onClick={close}>Отмена</button></div></Modal>}
    {toast&&<div className="toast" role="status">{toast}</div>}
  </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
