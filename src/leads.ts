import {contacts} from './brand';
export type LeadSeed={project:unknown;description:string;projectUrl:string;budget?:string};
export type LeadInput=LeadSeed & {id:string;kind:'project';name:string;contact:string;comment:string;consent:true};
export type LeadReceipt={id:string;status:'forwarded'|'stored'|'local'};
export const validPhone=(s:string)=>/^[+\d\s().-]+$/.test(s)&&[10,11].includes(s.replace(/\D/g,'').length);
export async function submitLead(lead:LeadInput):Promise<LeadReceipt>{
  if(!contacts.leadEndpoint)return {id:lead.id,status:'local'};
  const response=await fetch(contacts.leadEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(lead),signal:AbortSignal.timeout(12000)});
  const payload=await response.json().catch(()=>null);
  if(!response.ok||payload?.id!==lead.id||!['forwarded','stored'].includes(payload.status))throw new Error('Сайт не получил подтверждение. Заявку можно передать вручную через Telegram.');
  return payload;
}
export function leadText(lead:LeadInput,withLink=true){
  return ['Проект мебели для TAKO','Имя: '+lead.name,'Телефон: '+lead.contact,lead.budget&&'Бюджет: '+lead.budget,lead.comment&&'Пожелания: '+lead.comment,lead.description,withLink?'3D-проект: '+lead.projectUrl:''].filter(Boolean).join('\n');
}
export function telegramShare(lead:LeadInput){
  const text=leadText({...lead,description:lead.description.split('\n').slice(0,8).join('\n'),comment:lead.comment.slice(0,280)},false);
  return 'https://t.me/share/url?'+new URLSearchParams({url:lead.projectUrl,text}).toString();
}
