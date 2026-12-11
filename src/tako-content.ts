export const socials={
  vk:'https://vk.ru/tako_mebel',
  telegram:'https://t.me/tako_design',
  maps:'https://2gis.ru/biysk/firm/70000001041500045',
  reviews:'https://2gis.ru/biysk/firm/70000001041500045/tab/reviews',
  yandex:'https://uslugi.yandex.ru/profile/Tako-sprav141499743991',
};
export const phone='+7 964 601-08-88';
export const tel='tel:+79646010888';
export const address='Бийск, ул. Советская, 217/7, ГСК «Берег», бокс Н‑162';
export const photo=(id:string)=>import.meta.env.BASE_URL+'images/tako/'+id+'.webp';
export type Case={id:string;type:string;title:string;cover:string;photos:string[];summary:string;url:string;video?:string};
export const cases:Case[]=[
  {id:'veneer',type:'Кухни',title:'Дубовый шпон и графит',cover:'veneer-2',photos:['veneer-2','veneer-1','veneer-3','veneer-4','veneer-5'],summary:'Матовый графит и дубовый шпон. На крупных планах видны фактура фасадов, столешница и подсветка рабочей зоны.',url:'https://t.me/tako_design/28'},
  {id:'living',type:'Кухни и ТВ-зоны',title:'Кухня-гостиная с рейками',cover:'living-4',photos:['living-4','living-2','living-1','living-3'],summary:'Светлая кухня и ТВ-зона с деревянными рейками в одном интерьере.',url:'https://t.me/tako_design/10',video:'https://t.me/tako_design/14'},
  {id:'island',type:'Кухни',title:'Белый остров',cover:'island-3',photos:['island-3','island-1','island-2','island-4','island-5','island-6','island-7','island-8','island-9'],summary:'Остров в деревянном интерьере. Посмотрите, как устроены фасады, встроенная духовка и выдвижные секции.',url:'https://t.me/tako_design/16'},
];
export const otherWork=[
  {title:'Детская с фурнитурой BLUM',type:'Детская · видео',url:'https://t.me/tako_design/27'},
  {title:'Кухня и мебель для санузла',type:'Барнаул · видео',url:'https://vkvideo.ru/video-104535928_456239182'},
];
