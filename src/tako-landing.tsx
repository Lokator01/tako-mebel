import {useEffect,useState} from 'react';
import {Menu,X,Phone,MapPin,Play,ArrowUpRight,Box} from 'lucide-react';
import {address,cases,otherWork,phone,photo,socials,tel} from './tako-content';
import type {Case} from './tako-content';
const nav=[['Работы','projects'],['3D‑конструктор','constructor'],['Как проектируем','process'],['Контакты','contacts']];
export function TakoHeader(){
  const [open,setOpen]=useState(false),[scrolled,setScrolled]=useState(false);
  useEffect(()=>{
    const update=()=>setScrolled(scrollY>20);const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};
    update();addEventListener('scroll',update,{passive:true});addEventListener('keydown',close);
    return ()=>{removeEventListener('scroll',update);removeEventListener('keydown',close);};
  },[]);
  return <header className={'header tako-header'+(scrolled||open?' opaque':'')}><div className="header-inner"><a className="tako-logo" href="#home" aria-label="TAKO, главная"><img src={photo('logo-1')} alt=""/><span>TAKO</span></a><nav aria-label="Основная навигация" id="nav" className={open?'open':''}>{nav.map(([title,id])=><a href={'#'+id} key={id} onClick={()=>setOpen(false)}>{title}</a>)}</nav><a className="tako-phone" href={tel} aria-label={'Позвонить '+phone}><Phone size={15}/><span>{phone}</span></a><button className="icon-btn menu-toggle" aria-label={open?'Закрыть меню':'Открыть меню'} aria-controls="nav" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div></header>;
}
export function TakoHero(){
  const [image,setImage]=useState('veneer-2');
  return <section className="hero tako-hero" id="home"><div className="tako-hero-photo"><img className="hero-image" src={photo(image)} alt="Кухня TAKO с фасадами из дубового шпона и матовым графитом" fetchPriority="high"/></div><div className="hero-shade"/><div className="container hero-content">
    <p className="eyebrow hero-label"><span/>Бийск · корпусная мебель на заказ</p><h1>Мебель на заказ в Бийске <em>от 3D‑проекта до монтажа</em></h1>
    <p>Посмотрите, как будет устроена ваша мебель, ещё до изготовления. Обсудим планировку, наполнение и материалы, затем изготовим и установим.</p>
    <div className="actions"><a className="btn solid" href={tel}><Phone size={16}/>Обсудить проект</a><a className="btn outline" href="#projects">Посмотреть работы</a></div>
    <a className="hero-builder" href="#constructor"><Box size={17}/>Сделать 3D‑модель кухни</a>
    </div><div className="container tako-hero-views" aria-label="Фотографии кухни">{[['veneer-2','Общий вид'],['veneer-4','Шпон'],['veneer-3','Столешница']].map(([id,label])=><button key={id} onClick={()=>setImage(id)} aria-pressed={id===image}>{label}</button>)}</div></section>;
}
export function TakoProjects({onCase}:{onCase:(item:Case)=>void}){
  return <section className="section container" id="projects"><div className="heading"><div><p className="eyebrow">Портфолио TAKO</p><h2>Работы в интерьере</h2></div><a className="btn quiet" href={socials.telegram} target="_blank" rel="noreferrer">Смотреть проекты в Telegram</a></div>
    <div className="tako-cases">{cases.map(item=><button className="tako-case image-hover" key={item.id} onClick={()=>onCase(item)}><span className="tako-case-photo"><img src={photo(item.cover)} alt={item.title} loading="lazy"/></span><span className="tako-case-meta"><span><span className="eyebrow">{item.type}</span><strong>{item.title}</strong></span><ArrowUpRight size={20}/></span></button>)}</div>
    <div className="tako-work-list">{otherWork.map(item=><a key={item.url} href={item.url} rel="noreferrer" target="_blank"><span>{item.title}<small>{item.type}</small></span><ArrowUpRight size={16}/></a>)}</div>
  </section>;
}
export function TakoCaseDetail({item,onModel}:{item:Case;onModel:()=>void}){
  const [selected,setSelected]=useState(item.cover);
  return <div className="project-detail"><div className="project-pictures"><img src={photo(selected)} alt={item.title}/><div className="tako-thumbs" aria-label="Фотографии проекта">{item.photos.map((id,i)=><button key={id} aria-label={'Фото '+(i+1)} aria-pressed={id===selected} onClick={()=>setSelected(id)}><img alt="" src={photo(id)}/></button>)}</div></div><div><p className="eyebrow">{item.type}</p><h2>{item.title}</h2><p>{item.summary}</p><div className="actions"><button className="btn solid" onClick={onModel}>Открыть пример в 3D</button>{item.video&&<a href={item.video} target="_blank" rel="noreferrer" className="btn outline"><Play size={16}/>Видео</a>}<a className="btn quiet" href={item.url} target="_blank" rel="noreferrer">Публикация TAKO</a></div><p className="fine case-note">Пример в конструкторе передаёт сочетание цветов. Размеры и планировку можно изменить.</p></div></div>;
}
export function TakoProcess(){
  return <section id="process" className="section alternate"><div className="container about-grid tako-process"><figure className="about-photo"><img src={photo('studio-1')} alt="Кухня в 3D на экране в мастерской TAKO" loading="lazy"/><figcaption>Обсуждение 3D-проекта в мастерской TAKO. <a href="https://vk.ru/wall-104535928_1043" target="_blank" rel="noreferrer">Публикация</a></figcaption><details className="breakdown"><summary>Рабочее место проектировщика</summary><img className="studio-secondary" src={photo('studio-2')} alt="Два экрана с моделью кухни в мастерской TAKO" loading="lazy"/></details></figure><div><p className="eyebrow">Работа с TAKO</p><h2>От разговора до монтажа</h2><ol className="phases">
    <li><strong>Обсуждаем задачу</strong><span>Расскажите, как пользуетесь кухней, какую технику планируете и что нужно хранить под рукой.</span></li>
    <li><strong>Показываем 3D-проект</strong><span>Вместе смотрим, где открываются дверцы, как устроено наполнение и как сочетаются материалы.</span></li>
    <li><strong>Изготавливаем и устанавливаем</strong><span>Та же команда готовит мебель по согласованному проекту и монтирует её на месте.</span></li>
    </ol><a className="btn outline" href={tel}>Созвониться с TAKO</a></div></div></section>;
}
export function TakoFooter({onPrivacy}:{onPrivacy:()=>void}){
  return <><section id="contacts" className="contact-section"><div className="container tako-contact"><div><p className="eyebrow">Бийск</p><h2>Обсудим вашу мебель</h2><a className="contact-phone" href={tel}>{phone}</a><p><MapPin size={16}/>{address}. Встречи по предварительной записи.</p><div className="actions"><a className="btn solid" href={tel}>Позвонить</a><a className="btn outline" href={socials.maps} target="_blank" rel="noreferrer">Как добраться</a></div></div><div className="tako-links"><a href={socials.reviews} target="_blank" rel="noreferrer"><strong>5,0 в 2ГИС</strong><span>24 оценки · 21 отзыв · 11 декабря 2026</span></a><a href={socials.vk} target="_blank" rel="noreferrer">ВКонтакте</a><a href={socials.telegram} target="_blank" rel="noreferrer">Смотреть проекты в Telegram</a><a href={socials.yandex} target="_blank" rel="noreferrer">Яндекс Услуги</a></div></div></section><footer className="footer"><div className="container footer-bottom"><span>TAKO · Корпусная мебель по индивидуальным проектам</span><button onClick={onPrivacy}>Обработка персональных данных</button><span>Разработка сайта — Lok Studio</span></div></footer></>;
}
