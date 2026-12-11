import {kitchenCost,kitchenPlan,normalizeKitchen,islandPosition,overlapsKitchenWindow,wallOpening} from './pricing.ts';
import type {Kitchen} from './pricing.ts';
export const estimateSources=[
  {label:'Суворин Мебель · состав и диапазоны цен',url:'https://suvorinmebel.ru/blog/iz-chego-skladyvaetsya-stoimost-kuhni-na-zakaz'},
  {label:'АртПроект, Барнаул · примеры комплектаций',url:'https://www.artproekt.ru/'},
];
export function fromArea(k:Kitchen,area:number){
  const valid=Math.min(48,Math.max(4,area));
  const width=Math.round(Math.sqrt(valid*1.14)*100)*10;
  const depth=Math.round(valid/(width/1000)*100)*10;
  return normalizeKitchen({...k,a:width,roomDepth:depth,b:Math.min(depth,2100),c:Math.min(depth,1850),approximate:true});
}
export function fitNotes(k:Kitchen){
  const result:string[]=[];
  if(k.layout==='island'){
    const p=islandPosition(k);
    if(k.islandLength>k.a-1300||p.z+k.islandDepth/2+650>k.roomDepth)result.push('Проверьте проходы вокруг острова. Можно убрать остров или уточнить размеры комнаты.');
  }
  if(k.layout==='u'){
    if(k.a<2200)result.push('Между боковыми рядами мало места. Попробуйте прямую или угловую планировку.');
    if(Math.max(k.b,k.c)>k.roomDepth)result.push('Боковой ряд длиннее помещения.');
  }else if(k.layout==='corner'&&k.b>k.roomDepth)result.push('Правая сторона длиннее помещения.');
  return result;
}
export function budgetOption(k:Kitchen,budget:number){
  const current=kitchenCost(k);
  if(current.max<=budget)return {config:k,estimate:current,changed:false as const};
  const candidates:Kitchen[]=[
    normalizeKitchen({...k,top:'hpl'}),
    normalizeKitchen({...k,top:'hpl',ceiling:false}),
    normalizeKitchen({...k,top:'hpl',ceiling:false,material:'film'}),
    normalizeKitchen({...k,top:'hpl',ceiling:false,material:'ldsp'}),
    normalizeKitchen({...k,top:'hpl',ceiling:false,material:'ldsp',hardware:false,towers:0,splash:false}),
    normalizeKitchen({...k,top:'hpl',ceiling:false,material:'ldsp',hardware:false,towers:0,splash:false,noUpper:true}),
  ];
  const entries=candidates.map(config=>({config,estimate:kitchenCost(config),changed:true as const})).filter(entry=>entry.estimate.max<current.max);
  return entries.find(entry=>entry.estimate.max<=budget)??entries.sort((a,b)=>a.estimate.max-b.estimate.max)[0]??{config:k,estimate:current,changed:false as const};
}
export const opening=wallOpening;
export function kitchenSummary(k:Kitchen){
  const plan=kitchenPlan(k);
  const hoodBlocked=k.hood&&plan.runs.some(run=>run.modules.some(module=>module.kind==='hob'&&overlapsKitchenWindow(k,run,module)));
  return {plan,notes:[...fitNotes(k),...plan.missing.map(item=>'Не помещается: '+item),...(hoodBlocked?['Окно пересекает место под вытяжку. Переставьте плиту или сдвиньте окно.']:[])]};
}
