import {useRef,useState} from 'react';
import type {FormEvent} from 'react';
import {CheckCircle2,Copy,ExternalLink} from 'lucide-react';
import {contacts} from './brand';
import {leadText,submitLead,telegramShare,validPhone} from './leads';
import type {LeadInput,LeadReceipt,LeadSeed} from './leads';
import {copy} from './draft';
import {tel} from './tako-content';
export function LeadForm({seed,onPrivacy}:{seed:LeadSeed;onPrivacy:()=>void}){
  const [receipt,setReceipt]=useState<LeadReceipt|null>(null),[saved,setSaved]=useState<LeadInput|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[copied,setCopied]=useState(false);
  const gate=useRef(false),id=useRef(crypto.randomUUID());
  async function send(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(gate.current)return;
    const values=new FormData(e.currentTarget);
    const get=(key:string)=>String(values.get(key)||'').trim();
    if(get('name').length<2){setError('Введите имя или укажите, как к вам обращаться.');return;}
    if(!validPhone(get('contact'))){setError('Укажите телефон, например +7 900 000-00-00.');return;}
    if(values.get('consent')!=='on'){setError('Подтвердите согласие на обработку данных.');return;}
    const lead:LeadInput={...seed,id:id.current,kind:'project',name:get('name'),contact:get('contact'),comment:get('comment'),consent:true};
    setError('');setSaved(lead);setBusy(true);gate.current=true;
    try{setReceipt(await submitLead(lead));}
    catch(err){setError(err instanceof Error?err.message:'Подтверждение доставки недоступно.');}
    finally{gate.current=false;setBusy(false);}
  }
  async function copyLead(){
    if(!saved)return;
    try{await copy(leadText(saved));setCopied(true);}catch{setError('Не удалось скопировать. Текст доступен в карточке заявки.');}
  }
  if(saved&&receipt)return <div className="receipt"><CheckCircle2 size={26}/><h2>{receipt.status==='forwarded'?'Проект отправлен в TAKO':receipt.status==='stored'?'Заявка принята сайтом':'Заявка готова к отправке'}</h2>
    <p>{receipt.status==='local'?'Откройте Telegram, выберите чат и отправьте сообщение. Получатель сможет открыть ту же модель по ссылке.':receipt.status==='stored'?'Заявка сохранена на сервере. Для разговора о проекте можно позвонить в TAKO.':'В заявку переданы телефон, пожелания и ссылка на модель.'}</p>
    <div className="lead-preview"><strong>{saved.name}</strong><span>{saved.contact}</span><a href={saved.projectUrl} target="_blank" rel="noreferrer">Открыть 3D‑проект <ExternalLink size={14}/></a></div>
    <details className="breakdown"><summary>Параметры, которые получит мастерская</summary><pre>{leadText(saved,false)}</pre></details>
    <div className="actions">{receipt.status!=='forwarded'&&<a className="btn solid" href={telegramShare(saved)} target="_blank" rel="noreferrer">Открыть в Telegram</a>}<button className="btn outline" onClick={()=>void copyLead()}><Copy size={15}/>{copied?'Скопировано':'Копировать заявку'}</button><a className="btn quiet" href={tel}>Позвонить в TAKO</a></div>{error&&<p role="alert" className="form-error">{error}</p>}</div>;
  return <><p className="eyebrow">TAKO · Бийск</p><h2>Отправить проект</h2><p>К заявке приложатся размеры, материалы, техника, рыночный ориентир и ссылка на вашу модель.</p>
    <details className="breakdown"><summary>Что входит в заявку</summary><pre>{seed.description}</pre></details>
    <form className="lead-form" onSubmit={send} noValidate>
      <label className="field">Как к вам обращаться<input name="name" autoComplete="name" maxLength={100} required/></label>
      <label className="field">Номер телефона<input name="contact" autoComplete="tel" type="tel" placeholder="+7" maxLength={32} required/></label>
      <label className="field">Расскажите о пожеланиях, если нужно<textarea name="comment" rows={3} maxLength={1500}/></label>
      <div className="consent"><label className="check"><input name="consent" type="checkbox" required/>Согласен на обработку персональных данных</label><button type="button" className="text-button" onClick={onPrivacy}>Как обрабатываются данные</button></div>
      {error&&<p className="form-error" role="alert">{error}</p>}
      <button className="btn solid full" disabled={busy}>{busy?'Передаём проект…':contacts.leadEndpoint?'Отправить заявку':'Подготовить для Telegram'}</button>
      {error&&saved&&<button type="button" className="btn outline" onClick={()=>{setError('');setReceipt({id:saved.id,status:'local'});}}>Передать через Telegram</button>}
    </form></>;
}
export function Privacy(){
  return <><p className="eyebrow">TAKO</p><h2>Обработка персональных данных</h2><p>Имя, номер телефона и комментарий нужны для ответа на обращение. В ссылке на модель сохраняются параметры мебели. Контактные данные передаются в заявке отдельно.</p><p>При отправке через Telegram получателя выбираете вы. По вопросам об обращении позвоните в TAKO по номеру <a href={tel}>+7 964 601-08-88</a>.</p></>;
}
