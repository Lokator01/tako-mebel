import {useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {X, ChevronDown} from 'lucide-react';
import {money} from './pricing';
import type {Estimate} from './pricing';
export const estimateNote='Предварительная стоимость. Точная цена определяется после замера и согласования проекта.';
export function Modal({title,children,onClose,wide=false}:{title:string;children:ReactNode;onClose:()=>void;wide?:boolean}){
  const element=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=element.current;
    const previouslyFocused=document.activeElement;
    dialog?.showModal();
    const old=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{
      dialog?.close();document.body.style.overflow=old;
      if(previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus({preventScroll:true});
    };
  },[]);
  return <dialog ref={element} className={wide?'modal wide':'modal'} aria-label={title} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget) onClose();}}>
    <div className="dialog-content"><button className="icon-btn close" aria-label="Закрыть" onClick={onClose}><X size={21}/></button>{children}</div>
  </dialog>;
}
export function Select<T extends string>({label,value,options,onChange}:{label:string;value:T;options:Partial<Record<T,string>>;onChange:(v:T)=>void}){
  return <label className="field">{label}<span className="select-wrap"><select aria-label={label} value={value} onChange={e=>onChange(e.target.value as T)}>{Object.entries(options).map(([v,n])=><option key={v} value={v}>{String(n)}</option>)}</select><ChevronDown size={16}/></span></label>;
}
export function Size({label,value,min,max,step=10,unit='см',onChange}:{label:string;value:number;min:number;max:number;step?:number;unit?:string;onChange:(v:number)=>void}){
  const [text,setText]=useState<string|null>(null);
  const scale=unit==='см'?10:1;
  const commit=()=>{if(text!==null&&text.trim()&&Number.isFinite(Number(text)))onChange(Math.round(Math.min(max,Math.max(min,Number(text)*scale))));setText(null);};
  return <div className="size-field"><label><span>{label}</span><span className="size-input"><input aria-label={label+' ('+unit+')'} type="number" value={text??value/scale} min={min/scale} max={max/scale} step={1/scale} disabled={min===max} onChange={e=>setText(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}}}/><span>{unit}</span></span></label><input aria-label={label+' — ползунок'} type="range" min={min/scale} max={max/scale} step={step/scale} value={value/scale} disabled={min===max} onChange={e=>{setText(null);onChange(Math.round(Number(e.target.value)*scale));}}/></div>;
}
export function Check({label,value,onChange}:{label:string;value:boolean;onChange:(v:boolean)=>void}){
  return <label className="check"><input type="checkbox" checked={value} onChange={e=>onChange(e.target.checked)}/>{label}</label>;
}
export function Segments<T extends string>({value,options,onChange,label}:{value:T;options:Partial<Record<T,string>>;onChange:(v:T)=>void;label:string}){
  return <div className="segments" role="group" aria-label={label}>{Object.entries(options).map(([id,name])=><button type="button" key={id} aria-pressed={id===value} onClick={()=>onChange(id as T)}>{String(name)}</button>)}</div>;
}
export function Steps({step,setStep,items}:{step:number;setStep:(i:number)=>void;items:ReactNode[]}){
  return <div className="steps">{['Размеры и конструкция','Материалы и внешний вид','Наполнение и опции'].map((name,i)=><div className="step" key={name}><button type="button" aria-expanded={step===i} aria-controls={'step-'+i} onClick={()=>setStep(step===i?-1:i)}>{name}<ChevronDown size={18}/></button>{step===i&&<div className="step-content" id={'step-'+i}>{items[i]}{i<2&&<button className="btn quiet next" onClick={()=>setStep(i+1)}>Продолжить</button>}</div>}</div>)}</div>;
}
export function Price({estimate,onSend,onCopy,onShare,onReset}:{estimate:Estimate;onSend:()=>void;onCopy:()=>void;onShare:()=>void;onReset:()=>void}){
  const [animated,setAnimated]=useState(estimate.price);
  const value=useRef(estimate.price);
  useEffect(()=>{
    const goal=estimate.price, previous=Number.isFinite(value.current)?Math.max(0,value.current):goal;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){value.current=goal;setAnimated(goal);return;}
    let start:number|undefined;
    let frame=0;
    const run=(time:number)=>{
      start??=time;
      const progress=Math.max(0,Math.min(1,(time-start)/240));
      const eased=1-(1-progress)**2;
      value.current=Math.round(Math.max(Math.min(previous,goal),Math.min(Math.max(previous,goal),previous+(goal-previous)*eased)));
      setAnimated(value.current);
      if(progress<1)frame=requestAnimationFrame(run);
    };
    frame=requestAnimationFrame(run);
    return ()=>cancelAnimationFrame(frame);
  },[estimate.price]);
  return <div className="price-panel"><span className="eyebrow">Предварительная стоимость</span>
    <div className="price-number" data-price={estimate.price}>{money(animated)}</div><p className="range">Ориентир {money(estimate.min)} – {money(estimate.max)}</p>
    <details className="breakdown"><summary>Что входит в стоимость</summary><dl>{estimate.items.map(item=><div key={item.label}><dt>{item.label}</dt><dd>{money(item.value)}</dd></div>)}</dl></details>
    <button className="btn solid full" onClick={onSend}>Отправить проект</button><div className="price-actions"><button onClick={onCopy}>Копировать</button><button onClick={onShare}>Поделиться</button><button onClick={onReset}>Сбросить</button></div><p className="fine">{estimateNote}</p>
  </div>;
}
