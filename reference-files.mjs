// Local attachment inventory only. Never parse document body, execute content, upload or train a model.
const DOC_LIMIT=10*1024*1024,IMAGE_LIMIT=5*1024*1024;
const known={'pdf':'document','docx':'document','txt':'document','png':'image','jpg':'image','jpeg':'image','webp':'image'};
const decode=new TextDecoder('utf-8',{fatal:true});
function zipCentral(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let e=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===bytes.length){e=i;break}}
 if(e<0)throw Error('DOCX ZIP inválido.');
 const disk=v.getUint16(e+4,true),disk2=v.getUint16(e+6,true),count=v.getUint16(e+10,true),size=v.getUint32(e+12,true),start=v.getUint32(e+16,true);
 if(disk||disk2||!count||count>512||v.getUint16(e+8,true)!==count||start+size!==e)throw Error('Estrutura DOCX não suportada.');
 let off=start,total=0;const names=new Set();
 for(let i=0;i<count;i++){
  if(off+46>e||v.getUint32(off,true)!==0x02014b50)throw Error('Directório ZIP inválido.');
  const flags=v.getUint16(off+8,true),method=v.getUint16(off+10,true),compressed=v.getUint32(off+20,true),raw=v.getUint32(off+24,true),n=v.getUint16(off+28,true),ext=v.getUint16(off+30,true),comment=v.getUint16(off+32,true),local=v.getUint32(off+42,true);
  if((flags&1)||![0,8].includes(method)||!n||off+46+n+ext+comment>e||local+30>start||v.getUint32(local,true)!==0x04034b50||raw>20*1024*1024||(raw>1000000&&raw/Math.max(compressed,1)>200))throw Error('DOCX comprimido ou cifrado fora dos limites.');
  const name=decode.decode(bytes.slice(off+46,off+46+n));
  if(name.includes('..')||name.startsWith('/')||name.includes('\\')||names.has(name)||/(vbaproject|\.bin$|macro|activex|embedding|externallink|oleobject)/i.test(name))throw Error('DOCX com partes inseguras ou não suportadas.');
  names.add(name);total+=raw;if(total>50*1024*1024)throw Error('Expansão DOCX demasiado grande.');
  off+=46+n+ext+comment;
 }
 if(off!==e||!names.has('[Content_Types].xml')||!names.has('word/document.xml'))throw Error('Não é um DOCX reconhecido.');
 return true;
}
export function validateReferenceBytes(name,bytes){
 const ext=name.split('.').pop().toLowerCase(),kind=Object.hasOwn(known,ext)?known[ext]:null;if(!kind)throw Error('Formato não permitido: PDF, DOCX, TXT, PNG, JPEG ou WebP.');
 if(!bytes.length||bytes.length>(kind==='image'?IMAGE_LIMIT:DOC_LIMIT))throw Error('Ficheiro vazio ou acima do limite (documento 10 MB; imagem 5 MB).');
 const head=bytes.subarray(0,16),ascii=(a,b)=>String.fromCharCode(...head.slice(a,b));
 if(ext==='pdf'&&ascii(0,5)!=='%PDF-')throw Error('PDF inválido.');
 if(ext==='docx')zipCentral(bytes);
 if(ext==='txt'){const str=decode.decode(bytes);if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(str))throw Error('TXT contém dados binários.')}
 if(ext==='png'&&!(head[0]===137&&ascii(1,4)==='PNG'&&head[4]===13&&head[5]===10&&head[6]===26&&head[7]===10))throw Error('PNG inválido.');
 if(['jpg','jpeg'].includes(ext)&&!(head[0]===255&&head[1]===216&&head[2]===255))throw Error('JPEG inválido.');
 if(ext==='webp'&&!(ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'))throw Error('WebP inválido.');
 return {name:name.replace(/[\p{C}]/gu,'').slice(0,180),kind,ext,size:bytes.length};
}
export async function readLocalReference(file){
 const ext=file.name.split('.').pop().toLowerCase();
 if(!Object.hasOwn(known,ext)||file.size>(known[ext]==='image'?IMAGE_LIMIT:DOC_LIMIT))throw Error('Formato ou tamanho não permitido.');
 const meta=validateReferenceBytes(file.name,new Uint8Array(await file.arrayBuffer()));
 if(meta.kind==='image'){const im=await createImageBitmap(file);try{if(!im.width||!im.height||im.width*im.height>16e6)throw Error('Imagem com dimensões excessivas.')}finally{im.close()}}
 return {...meta,role:'Instrução',file};
}
