import { createPxlError } from "./errors.js";

// PXL 2.0 parser extracted from the Alpha application without changing its rules.
// Keep this module as the compatibility implementation until golden tests are captured.
const MAX_SCRIPT_LENGTH=100000,MAX_COMMANDS=5000;
const FORBIDDEN_COMMANDS=new Set([]); // Список запретных команд будет добавлен отдельно.
function makeError(code,line,message){return createPxlError(code,line,message)}
export function parsePxl2(source){
  if(source.length>MAX_SCRIPT_LENGTH)return{error:makeError('E001',0,'Скрипт слишком большой. Максимум 100 000 символов.')};
  let lines=source.split(/\r?\n/),lineOffset=0;
  if(lines.length&&/^\s*```[a-zA-Z0-9_-]*\s*$/.test(lines[0])){lines.shift();lineOffset=1;if(lines.length&&/^\s*```\s*$/.test(lines[lines.length-1]))lines.pop();}
  let w=32,h=32,color='#000000',ops=[],commandCount=0,seenCanvas=false;
  for(let i=0;i<lines.length;i++){
    const lineNumber=i+1+lineOffset,raw=lines[i].trim();
    if(!raw||raw.startsWith('#')||raw.startsWith('//'))continue;
    const p=raw.split(/[\s,]+/),cmd=p.shift().toUpperCase(),n=p.map(Number);
    const fail=(code,message)=>({error:makeError(code,lineNumber,message)});
    const need=k=>{if(p.length!==k||n.some(v=>!Number.isSafeInteger(v)))throw makeError('E003',lineNumber,'Ожидается '+k+' целых чисел.');};
    if(!seenCanvas&&cmd!=='CANVAS')return fail('E002','Первая команда должна быть CANVAS.');
    if(FORBIDDEN_COMMANDS.has(cmd))return fail('E008','Запретная команда: '+cmd+'.');
    commandCount++;
    if(commandCount>MAX_COMMANDS)return fail('E007','Превышен лимит: максимум '+MAX_COMMANDS+' команд.');
    try{
      switch(cmd){
        case'CANVAS':
          need(2);w=n[0];h=n[1];
          if(w<1||h<1||w>512||h>512)throw makeError('E004',lineNumber,'Размер холста должен быть от 1 до 512.');
          seenCanvas=true;ops=[];break;
        case'COLOR':
          if(p.length!==1||!/^#[0-9a-fA-F]{6}$/.test(p[0]))throw makeError('E005',lineNumber,'Неверный цвет. Используй формат #RRGGBB.');
          color=p[0];break;
        case'PIXEL':need(2);ops.push({cmd,n,color});break;
        case'LINE':case'RECT':case'OUTLINE':need(4);ops.push({cmd,n,color});break;
        case'CIRCLE':
          need(3);if(n[2]<0||n[2]>512)throw makeError('E006',lineNumber,'Радиус должен быть от 0 до 512.');
          ops.push({cmd,n,color});break;
        case'ERASE':need(2);ops.push({cmd,n});break;
        case'FILL':need(0);ops.push({cmd,color});break;
        case'CLEAR':need(0);ops.push({cmd});break;
        case'EXPORT':need(0);break;
        default:throw makeError('E009',lineNumber,'Неизвестная команда: '+cmd+'.');
      }
    }catch(e){return{error:e.code?e:makeError('E003',lineNumber,e.message||'Некорректная команда.')}};
  }
  if(!seenCanvas)return{error:makeError('E002',0,'Не найдена обязательная команда CANVAS.')};
  return{w,h,ops,commandCount};
}
