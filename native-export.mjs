import{TYPES,progress,validateDraft,computeRows,pageOptions}from './document-model.mjs';
const UTF=new TextEncoder(),enc=s=>UTF.encode(s);
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const x=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',A='http://schemas.openxmlformats.org/drawingml/2006/main',P='http://schemas.openxmlformats.org/presentationml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const RR='http://schemas.openxmlformats.org/package/2006/relationships',CT='http://schemas.openxmlformats.org/package/2006/content-types';
const M='application/vnd.openxmlformats-officedocument.';
const CRC_TABLE=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
const crc32=b=>{let c=0xffffffff;for(const v of b)c=CRC_TABLE[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0};
function bytes(n){return new Uint8Array(n)}
function u16(a,o,v){new DataView(a.buffer).setUint16(o,v,true)}
function u32(a,o,v){new DataView(a.buffer).setUint32(o,v,true)}
function concat(xs){let sum=xs.reduce((n,b)=>n+b.length,0);if(sum>32e6)throw Error('Ficheiro demasiado grande.');let out=bytes(sum),off=0;for(const b of xs){out.set(b,off);off+=b.length}return out}
// Standard ZIP stored entries, CRC32, UTF-8 paths, deterministic metadata, no executable payload.
export function zipStore(files){
 const chunks=[],central=[];let offset=0;
 for(const [name,raw] of Object.entries(files)){
  if(!/^[a-zA-Z0-9_./\[\]-]+$/.test(name)||name.includes('..')||name.startsWith('/'))throw Error('Invalid ZIP path');
  const n=enc(name),data=typeof raw==='string'?enc(raw):raw,crc=crc32(data),l=bytes(30+n.length),c=bytes(46+n.length);
  u32(l,0,0x04034b50);u16(l,4,20);u16(l,6,0x0800);u16(l,12,33);u32(l,14,crc);u32(l,18,data.length);u32(l,22,data.length);u16(l,26,n.length);l.set(n,30);
  u32(c,0,0x02014b50);u16(c,4,20);u16(c,6,20);u16(c,8,0x0800);u16(c,14,33);u32(c,16,crc);u32(c,20,data.length);u32(c,24,data.length);u16(c,28,n.length);u32(c,42,offset);c.set(n,46);
  chunks.push(l,data);central.push(c);offset+=l.length+data.length;
 }
 const dir=concat(central),end=bytes(22);u32(end,0,0x06054b50);u16(end,8,central.length);u16(end,10,central.length);u32(end,12,dir.length);u32(end,16,offset);return concat([...chunks,dir,end]);
}
const rels=items=>XML+'<Relationships xmlns="'+RR+'">'+items.map(([id,type,target])=>'<Relationship Id="'+x(id)+'" Type="'+x(type.startsWith('http')?type:R+'/'+type)+'" Target="'+x(target)+'"/>').join('')+'</Relationships>';
const contentTypes=(parts,images=false)=>XML+'<Types xmlns="'+CT+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+(images?'<Default Extension="png" ContentType="image/png"/>':'')+parts.map(([path,type])=>'<Override PartName="/'+x(path)+'" ContentType="'+x(type)+'"/>').join('')+'</Types>';
function common(d,root,partType){
 const cp='http://schemas.openxmlformats.org/package/2006/metadata/core-properties',dc='http://purl.org/dc/elements/1.1/';
 return {'_rels/.rels':rels([['rId1','officeDocument',root],['rId2','http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties','docProps/core.xml']]),'docProps/core.xml':XML+'<cp:coreProperties xmlns:cp="'+cp+'" xmlns:dc="'+dc+'"><dc:title>'+x(d.title||TYPES[d.type].label)+'</dc:title><dc:creator>'+x(d.author||'')+'</dc:creator><dc:subject>'+x(TYPES[d.type].label)+'</dc:subject><dc:description>Documento preparado no editor local LampMind</dc:description></cp:coreProperties>'};
}
const corePart=['docProps/core.xml','application/vnd.openxmlformats-package.core-properties+xml'];
const isDraft=d=>{const p=progress(d);return !(p.reviewed&&p.complete===p.total&&p.validTitle)};
const paras=s=>String(s??'').split(/\r?\n/);
const wp=(s,style='Normal',pageBreak=false)=>'<w:p><w:pPr><w:pStyle w:val="'+style+'"/>'+(pageBreak?'<w:pageBreakBefore/>':'')+'</w:pPr><w:r><w:t xml:space="preserve">'+x(s)+'</w:t></w:r></w:p>';
const styles=XML+'<w:styles xmlns:w="'+W+'"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/><w:color w:val="183957"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="280" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:before="260" w:after="180"/></w:pPr><w:rPr><w:b/><w:sz w:val="48"/><w:color w:val="12395C"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="260" w:after="100"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/><w:color w:val="164875"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="Caption"/><w:basedOn w:val="Normal"/><w:rPr><w:i/><w:sz w:val="18"/><w:color w:val="54728D"/></w:rPr></w:style></w:styles>';
// Native Word layout shares the same fixed author-selected page options as the HTML/PDF preview.
 function wordLayout(d){
  const p=pageOptions(d),margin={normal:1134,narrow:680,wide:1587}[p.margin],line={regular:372,double:480,compact:300}[p.spacing];
  const font=p.font==='sans'?'Arial':'Georgia',align=p.align==='justify'?'both':'left';
  return {margin,header:Math.min(720,Math.floor(margin/2)),breaks:new Set(p.breaks),
   styles:styles.replace('w:ascii="Calibri" w:hAnsi="Calibri"','w:ascii="'+font+'" w:hAnsi="'+font+'"')
    .replace('<w:sz w:val="22"/>','<w:sz w:val="24"/>')
    .replace('w:line="280" w:lineRule="auto"/>','w:line="'+line+'" w:lineRule="auto"/><w:jc w:val="'+align+'"/>')
  };
 }
 // PNG decode conversion done by browser; no remote fetch. Container stores only PNG.
export async function rasterPng(fig){
 if(!fig||!/^data:image\/(png|jpeg|webp);base64,/.test(fig.data))throw Error('Figura inválida.');
 const b64=fig.data.split(',')[1],raw=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
 const blob=new Blob([raw],{type:fig.data.slice(5,fig.data.indexOf(';'))});
 const im=await createImageBitmap(blob);try{
  if(im.width*im.height>16e6||!im.width||!im.height)throw Error('Dimensões inválidas.');
  const factor=Math.min(1,1200/im.width,1200/im.height),w=Math.max(1,Math.round(im.width*factor)),h=Math.max(1,Math.round(im.height*factor));
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;canvas.getContext('2d').drawImage(im,0,0,w,h);
  const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Figura inválida')),'image/png'));return {bytes:new Uint8Array(await png.arrayBuffer()),w,h};
 }finally{im.close()}
}
async function prepareImages(d,convert){
 const imgs=[];for(let i=0;i<d.sections.length;i++){const f=d.sections[i].figure;if(!f)continue;
  if(typeof convert!=='function')throw Error('A conversão de figuras requer o navegador.');
  const a=await convert(f);if(!a||!(a.bytes instanceof Uint8Array)||a.bytes.length>8e6||a.bytes[0]!==137||a.bytes[1]!==80||!(a.w>0&&a.h>0))throw Error('PNG inválido.');
  imgs.push({...a,index:i,caption:f.caption});
 }return imgs;
}
function docxFigure(img,id,rid){
 const scale=Math.min(5.6*914400/img.w,4.4*914400/img.h),cx=Math.round(img.w*scale),cy=Math.round(img.h*scale);
 return '<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="Figura '+id+'" descr="'+x(img.caption)+'"/><a:graphic xmlns:a="'+A+'"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="Figura '+id+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'+wp(img.caption||'[Legenda por preencher]','Caption');
}
async function docx(d,convert){
 const layout=wordLayout(d),imgs=await prepareImages(d,convert),f=common(d,'word/document.xml'),relationships=[['rId1','styles','styles.xml']];
 const body=[wp(TYPES[d.type].label,'Caption'),wp(d.title||'Sem título','Title'),...(d.author?[wp(d.author)]:[]),...(isDraft(d)?[wp('Rascunho — por completar ou rever','Caption')]:[])];
 if(['monograph','ebook'].includes(d.type)){body.push(wp('Índice','Heading1'));d.sections.forEach((s,i)=>body.push(wp((i+1)+'. '+(s.title||'Secção'))))}
 d.sections.forEach((s,i)=>{body.push(wp(s.title||'Secção','Heading1',layout.breaks.has(s.id)),...paras(s.body||'[Por preencher]').map(t=>wp(t)));const a=imgs.find(x=>x.index===i);if(a){const id=imgs.indexOf(a)+2,rid='rId'+id;f['word/media/image'+id+'.png']=a.bytes;relationships.push([rid,'image','media/image'+id+'.png']);body.push(docxFigure(a,id,rid))}});
 f['word/document.xml']=XML+'<w:document xmlns:w="'+W+'" xmlns:r="'+R+'"><w:body>'+body.join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="'+layout.margin+'" w:right="'+layout.margin+'" w:bottom="'+layout.margin+'" w:left="'+layout.margin+'" w:header="'+layout.header+'" w:footer="'+layout.header+'" w:gutter="0"/></w:sectPr></w:body></w:document>';
 f['word/styles.xml']=layout.styles;f['word/_rels/document.xml.rels']=rels(relationships);
 f['[Content_Types].xml']=contentTypes([corePart,['word/document.xml',M+'wordprocessingml.document.main+xml'],['word/styles.xml',M+'wordprocessingml.styles+xml']],imgs.length>0);
 return zipStore(f);
}
const S='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const C=(ref,v,style=0)=>'<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+x(v)+'</t></is></c>';
const N=(ref,v,style=0,formula='')=>'<c r="'+ref+'" s="'+style+'">'+(formula?'<f>'+x(formula)+'</f>':'')+'<v>'+Number(v)+'</v></c>';
function xlsx(d){
 const calc=computeRows(d.rows);if(calc.invalid)throw Error('Corrige as linhas inválidas antes de exportar.');
 const f=common(d,'xl/workbook.xml'),valid=calc.values.filter(r=>r.total!==null),rows=[];
 rows.push('<row r="1">'+C('A1',d.title||'Folha de cálculo',1)+'</row>');
 rows.push('<row r="2">'+C('A2',isDraft(d)?'Rascunho — por completar ou rever':'Revisto pelo autor')+'</row>');
 rows.push('<row r="3">'+['Descrição','Quantidade','Preço unitário (MZN)','Subtotal (MZN)'].map((v,i)=>C('ABCD'[i]+'3',v,1)).join('')+'</row>');
 valid.forEach((r,i)=>{const row=i+4;rows.push('<row r="'+row+'">'+C('A'+row,r.item)+N('B'+row,Number(r.quantity.replace(',','.')),2)+N('C'+row,Number(r.price.replace(',','.')),2)+N('D'+row,r.total/100,2,'ROUND(B'+row+'*C'+row+',2)')+'</row>')});
 const end=valid.length+4;rows.push('<row r="'+end+'">'+C('A'+end,'TOTAL MZN',1)+N('D'+end,calc.total/100,2,valid.length?'SUM(D4:D'+(end-1)+')':'0')+'</row>');
 f['xl/workbook.xml']=XML+'<workbook xmlns="'+S+'" xmlns:r="'+R+'"><sheets><sheet name="Orçamento" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Area" localSheetId="0">&apos;Orçamento&apos;!$A$1:$D$'+end+'</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';
 f['xl/_rels/workbook.xml.rels']=rels([['rId1','worksheet','worksheets/sheet1.xml'],['rId2','styles','styles.xml']]);
 f['xl/worksheets/sheet1.xml']=XML+'<worksheet xmlns="'+S+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:D'+end+'"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols><col min="1" max="1" width="40" customWidth="1"/><col min="2" max="4" width="24" customWidth="1"/></cols><sheetData>'+rows.join('')+'</sheetData><mergeCells count="2"><mergeCell ref="A1:D1"/><mergeCell ref="A2:D2"/></mergeCells><pageMargins left="0.35" right="0.35" top="0.5" bottom="0.5" header="0.25" footer="0.25"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
 f['xl/styles.xml']=XML+'<styleSheet xmlns="'+S+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF135DA6"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 f['[Content_Types].xml']=contentTypes([corePart,['xl/workbook.xml',M+'spreadsheetml.sheet.main+xml'],['xl/worksheets/sheet1.xml',M+'spreadsheetml.worksheet+xml'],['xl/styles.xml',M+'spreadsheetml.styles+xml']]);
 return zipStore(f);
}
const PNS=' xmlns:p="'+P+'" xmlns:a="'+A+'" xmlns:r="'+R+'"';
const grp='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
const clrMap='<p:clrMap accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" bg1="lt1" bg2="lt2" folHlink="folHlink" hlink="hlink" tx1="dk1" tx2="dk2"/>';
const override='<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>';
const sw=12192000,sh=6858000;
function textShape(id,name,txt,X,Y,cx,cy,sz,colour,bold=false){
 const paragraphs=paras(txt).map(line=>'<a:p><a:pPr marL="0" indent="0"/><a:r><a:rPr lang="pt-PT" sz="'+sz+'" b="'+(bold?'1':'0')+'"><a:solidFill><a:srgbClr val="'+colour+'"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>'+x(line)+'</a:t></a:r><a:endParaRPr lang="pt-PT" sz="'+sz+'"/></a:p>').join('');
 return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+x(name)+'"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="'+X+'" y="'+Y+'"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0"><a:normAutofit/></a:bodyPr><a:lstStyle/>'+paragraphs+'</p:txBody></p:sp>';
}
function rect(id,X,Y,cx,cy,colour){return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="Faixa"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="'+X+'" y="'+Y+'"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="'+colour+'"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>'}
function slideFigure(img){
 const maxW=4800000,maxH=3550000,scale=Math.min(maxW/img.w,maxH/img.h),cx=Math.round(img.w*scale),cy=Math.round(img.h*scale),X=6880000+Math.round((maxW-cx)/2),Y=1900000+Math.round((maxH-cy)/2);
 return '<p:pic><p:nvPicPr><p:cNvPr id="7" name="Figura" descr="'+x(img.caption)+'"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="'+X+'" y="'+Y+'"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>'+textShape(8,'Legenda',img.caption||'[Legenda por preencher]',6950000,5500000,4700000,550000,1400,'54728D');
}
function makeSlide(title,body,caption,number,img,isCover=false){
 const shape=[rect(2,0,0,sw,200000,'135DA6'),textShape(3,'Título',title,650000,isCover?1350000:600000,10900000,isCover?2250000:1050000,isCover?3600:3000,'12395C',true),textShape(4,'Conteúdo',body,650000,isCover?3800000:1800000,img?5900000:10850000,isCover?1400000:4300000,isCover?2100:2200,'183957'),textShape(5,'Rodapé',caption+(number?' · '+number:''),650000,6400000,10900000,350000,1200,'54728D')];
 if(img)shape.push(slideFigure(img));
 return XML+'<p:sld'+PNS+'><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>'+grp+shape.join('')+'</p:spTree></p:cSld>'+override+'</p:sld>';
}
const master=XML+'<p:sldMaster'+PNS+'><p:cSld name="LampMind"><p:spTree>'+grp+'</p:spTree></p:cSld>'+clrMap+'<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>';
const layout=XML+'<p:sldLayout'+PNS+' type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>'+grp+'</p:spTree></p:cSld>'+override+'</p:sldLayout>';
const solid='<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>',line='<a:ln w="9525">'+solid+'<a:prstDash val="solid"/></a:ln>';
const theme=XML+'<a:theme xmlns:a="'+A+'" name="LampMind"><a:themeElements><a:clrScheme name="LampMind">'+Object.entries({dk1:'183957',lt1:'FFFFFF',dk2:'12395C',lt2:'EEF4FA',accent1:'135DA6',accent2:'347EBA',accent3:'54728D',accent4:'C4DDF2',accent5:'1C6B55',accent6:'D0952E',hlink:'135DA6',folHlink:'54728D'}).map(([k,v])=>'<a:'+k+'><a:srgbClr val="'+v+'"/></a:'+k+'>').join('')+'</a:clrScheme><a:fontScheme name="LampMind"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="LampMind"><a:fillStyleLst>'+solid.repeat(3)+'</a:fillStyleLst><a:lnStyleLst>'+line.repeat(3)+'</a:lnStyleLst><a:effectStyleLst>'+('<a:effectStyle><a:effectLst/></a:effectStyle>').repeat(3)+'</a:effectStyleLst><a:bgFillStyleLst>'+solid.repeat(3)+'</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';
async function pptx(d,convert){
 const imgs=await prepareImages(d,convert),f=common(d,'ppt/presentation.xml'),relationships=[['rId1','slideMaster','slideMasters/slideMaster1.xml']],parts=[corePart,['ppt/presentation.xml',M+'presentationml.presentation.main+xml'],['ppt/slideMasters/slideMaster1.xml',M+'presentationml.slideMaster+xml'],['ppt/slideLayouts/slideLayout1.xml',M+'presentationml.slideLayout+xml'],['ppt/theme/theme1.xml',M+'theme+xml']];
 f['ppt/slideMasters/slideMaster1.xml']=master;f['ppt/slideLayouts/slideLayout1.xml']=layout;f['ppt/theme/theme1.xml']=theme;
 f['ppt/slideMasters/_rels/slideMaster1.xml.rels']=rels([['rId1','slideLayout','../slideLayouts/slideLayout1.xml'],['rId2','theme','../theme/theme1.xml']]);
 f['ppt/slideLayouts/_rels/slideLayout1.xml.rels']=rels([['rId1','slideMaster','../slideMasters/slideMaster1.xml']]);
 const status=isDraft(d)?'Rascunho — por completar ou rever':'Revisto pelo autor';
 const ss=[{title:d.title||'Sem título',body:d.author||TYPES[d.type].label},...d.sections];let slideIds='';
 ss.forEach((s,i)=>{const j=i+1,rid='rId'+(j+1),a=imgs.find(x=>x.index===i-1);relationships.push([rid,'slide','slides/slide'+j+'.xml']);slideIds+='<p:sldId id="'+(255+j)+'" r:id="'+rid+'"/>';parts.push(['ppt/slides/slide'+j+'.xml',M+'presentationml.slide+xml']);f['ppt/slides/slide'+j+'.xml']=makeSlide(s.title||'Secção',s.body||'[Por preencher]',status,i?i:null,a,i===0);const sr=[['rId1','slideLayout','../slideLayouts/slideLayout1.xml']];if(a){f['ppt/media/image'+j+'.png']=a.bytes;sr.push(['rId2','image','../media/image'+j+'.png'])}f['ppt/slides/_rels/slide'+j+'.xml.rels']=rels(sr)});
 f['ppt/presentation.xml']=XML+'<p:presentation'+PNS+'><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>'+slideIds+'</p:sldIdLst><p:sldSz cx="'+sw+'" cy="'+sh+'" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>';
 f['ppt/_rels/presentation.xml.rels']=rels(relationships);f['[Content_Types].xml']=contentTypes(parts,imgs.length>0);
 return zipStore(f);
}
export async function nativeExport(input,convert=rasterPng){
 const d=validateDraft(input);if(d.type==='sheet')return {extension:'xlsx',mime:M+'spreadsheetml.sheet',bytes:xlsx(d)};
 if(d.type==='slides')return {extension:'pptx',mime:M+'presentationml.presentation',bytes:await pptx(d,convert)};
 return {extension:'docx',mime:M+'wordprocessingml.document',bytes:await docx(d,convert)};
}
