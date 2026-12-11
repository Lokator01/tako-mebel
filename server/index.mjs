import {createServer} from 'node:http';
import {createReadStream,existsSync} from 'node:fs';
import {stat,mkdir,readFile,writeFile,link,unlink} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const envFile=resolve(root,'.env');
if(existsSync(envFile))process.loadEnvFile(envFile);

const dev=process.argv.includes('--dev');
const dist=resolve(root,'dist');
const folder=resolve(process.env.LEADS_DIRECTORY||resolve(root,'data','leads'));
const webhook=process.env.LEADS_WEBHOOK_URL||'';
const adminToken=process.env.LEADS_ADMIN_TOKEN||'';
const maxBody=6*1024*1024;
const vite=dev?await (await import('vite')).createServer({
  root,server:{middlewareMode:true,fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/data/**','**/*.receipt','**/*.tmp','**/leads/**']}},appType:'spa',
}):null;
const names={question:'Вопрос',measure:'Замер',project:'Проект',individual:'Индивидуальный расчёт'};
const active=new Map();
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const contentTypes={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const respond=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
async function readJson(req){
  if(!req.headers['content-type']?.startsWith('application/json'))throw Object.assign(new Error('Ожидается JSON.'),{status:415});
  if(Number(req.headers['content-length'])>maxBody)throw Object.assign(new Error('Размер заявки превышает допустимый.'),{status:413});
  const chunks=[];let total=0;
  for await(const chunk of req){
    total+=chunk.length;
    if(total>maxBody)throw Object.assign(new Error('Размер заявки превышает допустимый.'),{status:413});
    chunks.push(chunk);
  }
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw Object.assign(new Error('Не удалось прочитать данные заявки.'),{status:400});}
}
function validate(data){
  const bad=(message)=>{throw Object.assign(new Error(message),{status:422});};
  if(!data||typeof data!=='object'||!uuid.test(data.id)||!Object.hasOwn(names,data.kind)||data.consent!==true)bad('Проверьте тип заявки и согласие на обработку данных.');
  const field=(key,max)=>typeof data[key]==='string'?data[key].trim().slice(0,max):'';
  const name=field('name',100),address=field('contact',160),comment=field('comment',3000);
  const number=address.replace(/\D/g,'');
  if(name.length<2||!/^[+\d\s().-]+$/.test(address)||![10,11].includes(number.length))bad('Укажите имя и номер телефона.');
  if(data.kind==='question'&&!comment)bad('Напишите ваш вопрос.');
  const lead={id:data.id,kind:data.kind,name,contact:address,comment,consent:true,type:field('type',100),size:field('size',140),material:field('material',140),budget:field('budget',100),description:field('description',8000),createdAt:new Date().toISOString()};
  const url=field('projectUrl',7000);
  try{
    const parsed=new URL(url);
    if(parsed.protocol==='https:'||parsed.protocol==='http:'&&['127.0.0.1','localhost'].includes(parsed.hostname))lead.projectUrl=parsed.href;
  }catch{/* project URLs are optional for callers sending general enquiries */}
  if(data.project&&JSON.stringify(data.project).length<24000)lead.project=data.project;
  if(data.attachment){
    const {name,type,data:value}=data.attachment;
    if(typeof name!=='string'||typeof type!=='string'||!['image/jpeg','image/png','image/webp','application/pdf'].includes(type)||typeof value!=='string'||!value.startsWith('data:'+type+';base64,'))bad('Допустимы только JPG, PNG, WebP и PDF.');
    const encoded=value.slice(value.indexOf(',')+1);
    const bytes=Buffer.from(encoded,'base64');
    if(bytes.length>4*1024*1024||!bytes.length||encoded!==bytes.toString('base64'))bad('Файл повреждён или превышает 4 МБ.');
    const signature=type==='application/pdf'?bytes.subarray(0,5).toString()==='%PDF-':type==='image/jpeg'?bytes[0]===255&&bytes[1]===216:type==='image/png'?bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')):bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP';
    if(!signature)bad('Содержимое файла не соответствует его формату.');
    lead.attachment={name:name.slice(0,200),type,data:value};
  }
  return lead;
}
async function record(lead){
  await mkdir(folder,{recursive:true});
  const file=resolve(folder,lead.id+'.json');
  const temp=resolve(folder,randomUUID()+'.tmp');
  let fresh=false;
  try{
    await writeFile(temp,JSON.stringify(lead,null,2),{flag:'wx',mode:0o600});
    try{await link(temp,file);fresh=true;}catch(error){if(error.code!=='EEXIST')throw error;}
  }finally{await unlink(temp).catch(()=>{});}
  let status='stored';
  const receiptFile=resolve(folder,lead.id+'.receipt');
  if(!fresh){
    try{status=(await readFile(receiptFile,'utf8')).trim()==='forwarded'?'forwarded':'stored';}catch{}
    return {id:lead.id,status};
  }
  if(webhook){
    try{
      const answer=await fetch(webhook,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':lead.id,...(process.env.LEADS_WEBHOOK_TOKEN?{Authorization:'Bearer '+process.env.LEADS_WEBHOOK_TOKEN}:{})},body:JSON.stringify(lead),signal:AbortSignal.timeout(6000)});
      if(answer.ok){status='forwarded';await writeFile(receiptFile,status,{mode:0o600});}
    }catch{console.error('Не удалось доставить уведомление для заявки',lead.id);}
  }
  return {id:lead.id,status};
}
function authorized(req){
  const token=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+adminToken);
  return Boolean(adminToken)&&token.length===expected.length&&timingSafeEqual(token,expected);
}
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/','http://localhost');
    if(url.pathname==='/api/leads'){
      if(req.method!=='POST'){respond(res,405,{error:'Используйте POST.'});return;}
      if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host){respond(res,403,{error:'Источник запроса не разрешён.'});return;}
      const lead=validate(await readJson(req));
      let promise=active.get(lead.id);
      if(!promise){
        promise=record(lead).finally(()=>active.delete(lead.id));
        active.set(lead.id,promise);
      }
      respond(res,201,await promise);return;
    }
    if(url.pathname.startsWith('/api/leads/')){
      const id=url.pathname.split('/')[3];
      if(req.method!=='GET'||!uuid.test(id)||!authorized(req)){respond(res,404,{error:'Заявка не найдена.'});return;}
      try{respond(res,200,JSON.parse(await readFile(resolve(folder,id+'.json'),'utf8')));}
      catch(error){if(error.code!=='ENOENT')throw error;respond(res,404,{error:'Заявка не найдена.'});}
      return;
    }
    if(url.pathname.startsWith('/api/')){respond(res,404,{error:'Маршрут не найден.'});return;}
    if(vite){vite.middlewares(req,res,()=>respond(res,404,{error:'Страница не найдена.'}));return;}
    if(req.method!=='GET'&&req.method!=='HEAD'){respond(res,405,{error:'Метод не поддерживается.'});return;}
    const file=resolve(dist,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(dist+sep)){respond(res,404,{error:'Страница не найдена.'});return;}
    const info=await stat(file).catch(()=>null);
    if(!info?.isFile()){respond(res,404,{error:'Страница не найдена.'});return;}
    res.writeHead(200,{'Content-Type':contentTypes[extname(file)]||'application/octet-stream','Content-Length':info.size,'X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD'){res.end();return;}
    createReadStream(file).pipe(res);
  }catch(error){
    if(res.headersSent){res.destroy();return;}
    if(!error.status)console.error(error.message);
    respond(res,error.status||500,{error:error.status?error.message:'Не удалось обработать запрос. Повторите попытку.'});
  }
});
const port=Number(process.env.PORT||5173),host=process.env.HOST||'127.0.0.1';
server.listen(port,host,()=>console.log('TAKO · http://'+host+':'+port));
