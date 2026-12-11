import {normalizeKitchen,normalizeWardrobe,kitchenDefault,legacyKitchenDefault,wardrobeDefault,facade,layouts,tops,tones,kitchenSize,wardrobeSize,kitchenCost,wardrobeCost,money,fixtureName,runName,kitchenPlan,doorCount} from './pricing';
import type {Fixture} from './pricing';
import type {Kitchen,Wardrobe} from './pricing';
export type Draft={kitchen:Kitchen;wardrobe:Wardrobe;mode:'kitchen'|'wardrobe';origin:Partial<Record<'kitchen'|'wardrobe',string>>};
const key='tako-config-v1';
const legacyStarter=JSON.stringify(normalizeKitchen(legacyKitchenDefault));
export function readDraft():Draft{
  try {
    const saved=JSON.parse(localStorage.getItem(key)||'null');
    const share=new URLSearchParams(location.hash.slice(1)).get('config');
    const linked=share?JSON.parse(share.startsWith('{')?share:new TextDecoder().decode(Uint8Array.from(atob(share),c=>c.charCodeAt(0)))):null;
    const mode=linked?.mode==='wardrobe'||(!linked&&saved?.mode==='wardrobe')?'wardrobe':'kitchen';
    const storedKitchen=normalizeKitchen(saved?.kitchen);
    const kitchen=linked?.mode==='kitchen'
      ? normalizeKitchen(linked.version===2?linked.data:{...legacyKitchenDefault,...linked.data})
      : JSON.stringify(storedKitchen)===legacyStarter?kitchenDefault:storedKitchen;
    return {kitchen,wardrobe:normalizeWardrobe(linked?.mode==='wardrobe'?linked.data:saved?.wardrobe),mode,origin:linked?{[mode]:typeof linked.origin==='string'?linked.origin:undefined}:saved?.origin??{}};
  }catch{return {kitchen:kitchenDefault,wardrobe:wardrobeDefault,mode:'kitchen',origin:{}};}
}
export function saveDraft(draft:Draft){try{localStorage.setItem(key,JSON.stringify(draft));}catch{/* storage can be disabled */}}
export function selection<T extends Draft['mode']>(mode:T,draft:Draft){
  const k=draft.kitchen,w=draft.wardrobe;
  const estimate=mode==='kitchen'?kitchenCost(k):wardrobeCost(w);
  const title=mode==='kitchen'?'Кухня':'Шкаф';
  const plan=mode==='kitchen'?kitchenPlan(k):null;
  const positions=plan?.runs.flatMap((run,i)=>run.modules.filter(m=>m.fixture).map(m=>fixtureName(m.fixture as Fixture)+' · '+runName(i,run)+' · '+Math.round((m.start+m.width/2)/10)+' см от начала ряда'))??[];
  const lines=mode==='kitchen'
    ? [layouts[k.layout],kitchenSize(k)+(k.approximate?' (приблизительно)':''),facade[k.material],tones[k.tone]+(k.upper?' / верх: '+tones[k.upper]:''),tops[k.top],k.noUpper?'Без верхних шкафов':k.ceiling?'Шкафы до потолка':'С верхними шкафами',
      'Мойка '+(k.roundSink?'Ø ':'шириной ')+k.sinkWidth/10+' см'+(k.hood?' · '+(k.hoodStyle==='hidden'?'встроенная':'открытая')+' вытяжка':'')+(k.oven?' · духовка под плитой':''),...positions,
      'Ящиков: '+plan?.individualDrawers+' · розеток: '+k.outlets+(k.light?' · подсветка':''),
      ...[...(plan?.missing??[])].map(a=>'Требуется место: '+a)]
    : [wardrobeSize(w),facade[w.material],tones[w.tone],w.construction==='case'?'Корпусный':'Встроенный',(w.doors==='swing'?'Распашные двери: ':'Двери-купе: ')+doorCount(w),{none:'Без зеркала',left:'Зеркало слева',center:'Зеркало по центру',right:'Зеркало справа',all:'Зеркальные вставки на всех дверях'}[w.mirror],'Опоры '+w.supportHeight/10+' см'+(w.plinth?', с цоколем':''),'Зазор до потолка '+w.ceilingGap/10+' см',...w.bays.map((b,i)=>'Секция '+(i+1)+' — полки: '+b.shelves+', ящики: '+b.drawers+(b.drawers?' ('+{bottom:'внизу',middle:'посередине',top:'сверху'}[b.drawerPosition??'bottom']+')':'')+(b.rod?', штанга':'')+(b.loft?', антресоль':''))];
  const origin=draft.origin[mode]||'';
  const description=[title,...lines,...estimate.items.map(item=>item.label+' — '+money(item.value)),'Рыночный ориентир — '+money(estimate.min)+' – '+money(estimate.max),...(origin?['Проект: '+origin]:[])].join('\n');
  return {mode,title,lines,estimate,origin,description,config:mode==='kitchen'?k:w};
}
export function shareLink(draft:Draft){
  const url=new URL(location.pathname,location.origin);
  const original=draft.mode==='kitchen'?kitchenDefault:wardrobeDefault;
  const defaults=Object.entries(original);
  const data=Object.fromEntries(Object.entries(draft[draft.mode]).filter(([key,value])=>JSON.stringify(value)!==JSON.stringify(defaults.find(([k])=>k===key)?.[1])));
  const json=JSON.stringify({version:2,mode:draft.mode,data,origin:draft.origin[draft.mode]});
  url.hash=new URLSearchParams({config:btoa(String.fromCharCode(...new TextEncoder().encode(json)))}).toString();
  return url.href;
}
export async function copy(value:string){
  if(navigator.clipboard){await navigator.clipboard.writeText(value);return;}
  const field=document.createElement('textarea');field.value=value;
  (document.querySelector('dialog[open]')||document.body).append(field);
  field.select();const ok=document.execCommand('copy');field.remove();
  if(!ok) throw new Error('Буфер обмена недоступен');
}
