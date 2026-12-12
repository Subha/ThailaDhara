/* Static reader: no database, editing endpoints, personal notes or account. */
const $=s=>document.querySelector(s);
const state={readOnly:true,basePath:(location.pathname||'/').replace(/index\.html$/,'').replace(/\/?$/,'/'),library:null,dirty:new Set()};
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function option(value,text){const n=el('option',text);n.value=value;return n}
function canLeave(){return true}
function normalized(text){return String(text).normalize('NFC').toLowerCase().replace(/[\s\u200b\u200c\u200d\ufeff]/gu,'')}
const publicData=fetch(state.basePath+'library-data.json').then(r=>{if(!r.ok)throw Error('Library unavailable');return r.json()}).then(book=>{
 const asset=path=>state.basePath+path.replace(/^\//,'');
 for(const v of book.verses)for(const p of v.pages){p.image_url=asset(p.image_url);p.pdf_url=asset(p.pdf_url)}
 for(const doc of book.library.documents)for(const p of Object.values(doc.public_pages))p.pdf=asset(p.pdf);
 return book;
});
async function api(path,data){
 if(data!==undefined)throw Error('This published library is read-only.');
 const book=await publicData;
 if(path==='/api/library')return book.library;
 if(path.startsWith('/api/verse/')){
  const id=decodeURIComponent(path.slice('/api/verse/'.length));const verse=book.verses.find(v=>v.id===id);
  if(!verse)throw Error('பாசுரம் இன்னும் சேர்க்கப்படவில்லை · Verse not published');
  return {verse,pages:verse.pages,work:[],explanation_edit:null};
 }
 if(path.startsWith('/api/verses')){
  const p=new URL(path,'https://reader.invalid').searchParams;
  const terms=(p.get('query')||'').split(/\s+/u).map(normalized).filter(Boolean);
  return book.verses.filter(v=>{
   if(['prabandham','patthu','pathigam','category'].some(k=>p.get(k)&&String(v[k])!==p.get(k)))return false;
   return terms.every(t=>normalized([v.id,v.title,v.text,v.explanation,v.meanings,v.prabandham,v.aliases].join(' ')).includes(t));
  });
 }
 throw Error('Unavailable in the published reader');
}
