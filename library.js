/* Catalogue navigation and autosaved learner work. No build step or framework. */
const readingState={catalog:[],current:null,sequence:0,searchSequence:0,editors:[],view:'all'};
const typeNames={verse:'பாசுரம்',pathigam:'பதிகம்',question:'பயிற்சி',topic:'முன்னுரை',page:'PDF · OCR வரைவு'};
function libraryRoot(){return state.readOnly?(state.basePath||'/'):'/'}
function readingUrl(id){return libraryRoot()+'?verse='+encodeURIComponent(id)}
function sourcePdfUrl(documentId,page){const doc=state.library?.documents?.find(d=>d.id===Number(documentId));return state.readOnly?(doc?.public_pages?.[page]?.pdf||'#'):`/pdf/${documentId}#page=${page}`}
function sourceImageUrl(p){return state.readOnly?p.image_url:'/image/'+p.id}
const paper4Works=['திருக்குறுந்தாண்டகம்','திருநெடுந்தாண்டகம்','பெரிய திருமொழி'];
function isTiruvaymozhi(v){return v.prabandham==='திருவாய்மொழி'}
function hasPathigams(v){return ['திருவாய்மொழி','பெரிய திருமொழி'].includes(v.prabandham)}
function readingType(v){return v.category==='pathigam'&&!hasPathigams(v)?'பிரபந்தம்':typeNames[v.category]||'Reading'}
function sameReadingGroup(a,b){return a.prabandham===b.prabandham&&a.patthu===b.patthu&&a.pathigam===b.pathigam}
function reference(v){if(!hasPathigams(v)&&['verse','pathigam'].includes(v.category))return v.category==='verse'?`${v.prabandham} · ${v.number}`:v.prabandham;const ref=v.category==='verse'?`${v.patthu}.${v.pathigam}.${v.number}`:v.category==='pathigam'?`${v.patthu}.${v.pathigam}`:v.category==='question'?`${v.id.startsWith('P2-E')?'கட்டுரை':'சிறுவினா'} ${v.number}`:v.title;return v.prabandham==='பெரிய திருமொழி'?`பெரிய திருமொழி · ${ref}`:ref}
function sourceLabel(pages){if(!pages.length)return 'Source reference pending';const groups=[];let start=pages[0].number,end=start;for(const p of pages.slice(1)){if(p.number===end+1)end=p.number;else{groups.push(start===end?String(start):`${start}–${end}`);start=end=p.number}}groups.push(start===end?String(start):`${start}–${end}`);return `${pages[0].path.split('/').pop()} · PDF ${pages.length===1?'page':'pages'} ${groups.join(', ')}`}
function detailsBox(title,content){const box=el('details');box.append(el('summary',title));if(typeof content==='string')box.append(el('p',content,'reading-prose'));else box.append(content);return box}
function block(title,text,cls=''){const section=el('section',undefined,cls);section.append(el('h3',title),el('p',text,'reading-prose'));return section}
function explanationSection(data,startEditing=false){
 if(state.readOnly)return block('எளிய விளக்கம்',data.verse.explanation,'explanation-section');
 const v=data.verse,section=el('section',undefined,'explanation-section');
 const heading=el('div',undefined,'explanation-heading');
 heading.append(el('h3',v.category==='question'?'பதில் எழுத உதவும் குறிப்புகள்':v.category==='pathigam'?(hasPathigams(v)?'பதிக அறிமுகம் · எளிய விளக்கம்':'பிரபந்த அறிமுகம் · எளிய விளக்கம்'):'எளிய விளக்கம்'));
 const editButton=el('button','திருத்து · Edit','subtle');heading.append(editButton);
 const text=el('p',v.explanation,'reading-prose'),panel=el('div',undefined,'explanation-editor');panel.hidden=true;
 const area=el('textarea');area.lang='ta';area.setAttribute('aria-label','எளிய விளக்கத்தைத் திருத்துக');area.value=v.explanation;
 const reason=el('input');reason.placeholder='திருத்தக் காரணம் (விருப்பம்)';reason.setAttribute('aria-label','Explanation revision reason');
 const save=el('button','சேமி · Save'),cancel=el('button','ரத்து · Cancel','subtle'),historyButton=el('button','முந்தைய திருத்தங்கள் · History','subtle');
 const prepared=el('button','தயாரிக்கப்பட்ட விளக்கத்தை ஏற்று · Load prepared explanation','subtle');
 const status=el('p',data.explanation_edit?'உங்கள் திருத்தம் · Saved revision '+data.explanation_edit.version:'','saved');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 let saved=data.explanation_edit,dirty=false;
 const tracker={get dirty(){return dirty},async flush(){if(dirty)status.textContent='விளக்கத்தைச் சேமிக்கவும் அல்லது ரத்து செய்யவும் · Save or cancel your explanation edit before leaving.'}};
 readingState.editors.push(tracker);
 function mark(){dirty=true;state.dirty.add(panel);status.textContent='சேமிக்கப்படாத திருத்தம் · Unsaved explanation edit'}
 function clear(){dirty=false;state.dirty.delete(panel)}
 area.oninput=mark;reason.oninput=mark;
 editButton.onclick=()=>{panel.hidden=false;editButton.hidden=true;area.value=v.explanation;reason.value='';};
 cancel.onclick=()=>{clear();panel.hidden=true;editButton.hidden=false;status.textContent=saved?'உங்கள் திருத்தம் · Saved revision '+saved.version:''};
 prepared.onclick=()=>{area.value=v.prepared_explanation||v.explanation;mark()};
 save.onclick=async()=>{save.disabled=true;area.disabled=true;reason.disabled=true;cancel.disabled=true;prepared.disabled=true;try{saved=await api('/api/explanation',{verse_id:v.id,body:area.value,author:$('#author').value||'Learner',version:saved?.version||0,reason:reason.value||'Learner correction'});v.explanation=saved.body;data.explanation_edit=saved;const cached=readingState.catalog.find(r=>r.id===v.id);if(cached)cached.explanation=saved.body;text.textContent=saved.body;clear();panel.hidden=true;editButton.hidden=false;status.textContent='சேமிக்கப்பட்டது · Saved revision '+saved.version;}catch(e){status.textContent='சேமிக்கவில்லை · '+e.message}finally{save.disabled=false;area.disabled=false;reason.disabled=false;cancel.disabled=false;prepared.disabled=false}};
 historyButton.onclick=async()=>{try{const rows=await api(`/api/verse/${encodeURIComponent(v.id)}/explanation-history`);$('#historyBody').replaceChildren();for(const r of rows){const item=el('div',undefined,'revision');item.append(el('strong',`${r.version===0?'Prepared explanation':'Revision '+r.version} · ${r.author}`),el('p',`${r.created_at} · ${r.reason}`,'muted'),el('pre',r.body));const load=el('button','இந்தப் பதிப்பை ஏற்று · Load');load.onclick=()=>{area.value=r.body;mark();$('#history').close()};item.append(load);$('#historyBody').append(item)}if(!rows.length)$('#historyBody').append(el('p','திருத்தங்கள் இன்னும் இல்லை. The prepared explanation is available in the editor.'));$('#history').showModal()}catch(e){status.textContent=e.message}};
 panel.append(el('p','மூல உரையைப் பார்த்துத் திருத்தலாம். சேமித்த விளக்கம் மீண்டும் திறக்கும்போதும் இருக்கும்; பழைய பதிப்புகள் History-இல் இருக்கும்.','muted'),area,reason,save,cancel,historyButton,prepared);
 section.append(heading,text,panel,status);if(startEditing)editButton.onclick();return section;
}
async function flushReading(){for(const edit of readingState.editors)await edit.flush();return !readingState.editors.some(e=>e.dirty)}
async function enterLibrary(){if(!canLeave())return false;if($('#pageWorkspace'))$('#pageWorkspace').hidden=true;$('#verseLibrary').hidden=false;return true}
function setView(view){readingState.view=view;document.querySelectorAll('[data-reading-view]').forEach(n=>n.classList.toggle('active',n.dataset.readingView===view))}
async function searchReadings(){
 const serial=++readingState.searchSequence;const query=$('#verseQuery').value.trim();
 const params=new URLSearchParams({query,prabandham:$('#versePrabandham').value,patthu:$('#versePatthu').value,pathigam:$('#versePathigam').value});
 const selectedGroup=$('#versePathigam').value.split('.');
 if(selectedGroup.length===2){params.set('patthu',selectedGroup[0]);params.set('pathigam',selectedGroup[1])}
 if(readingState.view==='questions')params.set('category','question');
 if(readingState.view==='intro')params.set('category','topic');
 if(['1A','1B','2A','2B','5','intro'].includes(readingState.view))params.set('prabandham','திருவாய்மொழி');
 if(readingState.view==='periya')params.set('prabandham','பெரிய திருமொழி');
 if(readingState.view==='1A')params.set('patthu','1');if(readingState.view==='1B')params.set('patthu','2');
 if(readingState.view==='2A')params.set('patthu','3');if(readingState.view==='2B')params.set('patthu','4');if(readingState.view==='5')params.set('patthu','5');
 $('#verseStatus').textContent='தேடுகிறது…';
 try{let rows=await api('/api/verses?'+params);if(serial!==readingState.searchSequence)return;
 if(readingState.view==='4')rows=rows.filter(v=>paper4Works.includes(v.prabandham));
 if(!query&&!['questions','intro'].includes(readingState.view))rows=rows.filter(v=>$('#versePathigam').value?v.category==='verse':v.category==='pathigam');
 $('#verseResults').replaceChildren();$('#verseStatus').textContent=`${rows.length} முடிவுகள்${query?' · '+query:''}`;
 for(const v of rows){const link=el('a',undefined,'reading-result');link.href=readingUrl(v.id);link.append(el('span',`${readingType(v)} · ${reference(v)}`,'eyebrow'),el('strong',v.title),el('span',sourceLabel(v.pages),'muted'));link.onclick=async e=>{e.preventDefault();await openReading(v.id,true)};$('#verseResults').append(link)}
 if(!rows.length)$('#verseResults').append(el('p','முடிவுகள் இல்லை. வேறு சொல்லையோ 3.1.2 போன்ற பாசுர எண்ணையோ முயற்சிக்கவும்.','source-note'));
 }catch(e){$('#verseStatus').textContent=e.message}
}
function updatePathigams(){
 const chosen=$('#versePrabandham').value,nonTVM=(chosen&&!hasPathigams({prabandham:chosen}))||readingState.view==='4';
 $('#versePatthu').disabled=!!nonTVM;$('#versePathigam').disabled=!!nonTVM;
 if(nonTVM){$('#versePatthu').value='';$('#versePathigam').replaceChildren(option('','இந்தப் பிரபந்தத்தின் பாசுரங்கள்'));return}
 const p=$('#versePatthu').value;const work=chosen||'திருவாய்மொழி';const rows=readingState.catalog.filter(v=>v.prabandham===work&&(!p||String(v.patthu)===p)&&v.pathigam);
 const map=new Map();for(const v of rows)map.set(`${v.patthu}.${v.pathigam}`,v);
 $('#versePathigam').replaceChildren(option('','அனைத்தும்'));const seen=new Set();
 for(const [ref,v]of map){if(!seen.has(ref)){const overview=rows.find(r=>r.category==='pathigam'&&sameReadingGroup(r,v));$('#versePathigam').append(option(p?v.pathigam:ref,`${ref} · ${overview?.title||v.title}`));seen.add(ref)}}
}
function updatePatthus(){
 const chosen=$('#versePrabandham').value||'திருவாய்மொழி';
 const numbers=[...new Set(readingState.catalog.filter(v=>v.prabandham===chosen&&v.patthu>0).map(v=>v.patthu))].sort((a,b)=>a-b);
 $('#versePatthu').replaceChildren(option('','அனைத்தும்'),...numbers.map(n=>option(n,`${n} · பத்து`)));
}
function learnerEditor(kind,data){
 let saved=data.work.find(w=>w.kind===kind);const card=el('div',undefined,'learner-editor');const area=el('textarea');area.lang='ta';area.value=saved?.body||'';area.placeholder=kind==='note'?'உங்கள் குறிப்புகள்… Tamil or English':'உங்கள் பதில்…';area.setAttribute('aria-label',kind==='note'?'என் குறிப்புகள்':'என் பதில்');
 const status=el('span',saved?'சேமிக்கப்பட்டது · Saved':'Type to autosave','saved');status.setAttribute('role','status');status.setAttribute('aria-live','polite');const retry=el('button','Save now','subtle');const history=el('button','History','subtle');history.disabled=!saved;
 card.append(area,status,retry,history);let timer,inflight=null,failed=false;
 const edit={dirty:false,async flush(){clearTimeout(timer);if(inflight)await inflight;if(!edit.dirty)return;const body=area.value;status.textContent='சேமிக்கிறது… Saving';failed=false;
 inflight=(async()=>{try{saved=await api('/api/verse-work',{verse_id:data.verse.id,kind,body,author:$('#author').value||'Learner',version:saved?.version});history.disabled=false;
 if(area.value===body){edit.dirty=false;state.dirty.delete(card);status.textContent='சேமிக்கப்பட்டது · Saved'}else{status.textContent='Unsaved edits';timer=setTimeout(()=>edit.flush(),650)}
 }catch(e){failed=true;status.textContent='சேமிக்கவில்லை · '+e.message;status.classList.add('error')}finally{inflight=null}})();await inflight;}};
 area.oninput=()=>{edit.dirty=true;state.dirty.add(card);status.classList.remove('error');status.textContent='மாற்றங்கள் உள்ளன · Waiting to save';clearTimeout(timer);timer=setTimeout(()=>edit.flush(),650)};
 area.onblur=()=>{if(edit.dirty&&!failed)edit.flush()};retry.onclick=()=>edit.flush();
 history.onclick=async()=>{try{const rows=await api(`/api/verse-work/${saved.id}/history`);$('#historyBody').replaceChildren();for(const r of rows){const entry=el('div',undefined,'revision');entry.append(el('strong',`Revision ${r.version} · ${r.author}`),el('p',r.created_at,'muted'),el('pre',r.body));const load=el('button','Load this revision');load.onclick=()=>{area.value=r.body;area.oninput();$('#history').close()};entry.append(load);$('#historyBody').append(entry)}$('#history').showModal()}catch(e){status.textContent=e.message}};
 readingState.editors.push(edit);return card;
}
// API rows store JSON text; catalogue fixtures/importers may already supply a list.
function externalReferences(value){
 try{const refs=typeof value==='string'?JSON.parse(value||'[]'):value;return Array.isArray(refs)?refs:[]}catch{return[]}
}
function dravidavedaComparison(v){
  if(!v.dravidaveda_url)return detailsBox('Dravidaveda பாசுரம் · இணைப்பு நிலை','இந்தப் பாசுரத்திற்கான Dravidaveda இணைய இணைப்பு இங்கு இன்னும் உறுதிசெய்யப்படவில்லை. மூல PDF பாசுரத்தையும் உரையையும் கீழே படிக்கலாம்.');
  const comparison=el('div');
  comparison.append(el('p','Dravidaveda இணையப் பதிப்பு · மூல PDF வாசிப்புடன் ஒப்பிடலாம்.','muted'));
  comparison.append(el('pre',v.dravidaveda_text||'இணையப் பாசுர வாசிப்பு இங்கு இன்னும் சேர்க்கப்படவில்லை. கீழுள்ள மூல இணைப்பில் படிக்கலாம்.','reading-prose'));
  const source=el('a','Dravidaveda-வில் படிக்க ↗');source.href=v.dravidaveda_url;source.target='_blank';source.rel='noopener';comparison.append(source);
  return detailsBox('Dravidaveda பாசுரம் · ஒப்பிட்டுப் படிக்க',comparison);
}
function pathigamContext(v){
 try{const c=typeof v?.pathigam_context==='string'?JSON.parse(v.pathigam_context||'null'):v?.pathigam_context;return c&&c.avatharikai?c:null}catch{return null}
}
function contextSources(source){
 const box=el('div');if(!source)return box;
 const path=source.source_path||source.path,doc=(state.library?.documents||[]).find(d=>d.path===path);
 if(path)box.append(el('p',path.split('/').pop(),'muted'));
 for(const n of source.pages||[]){
  const href=doc?sourcePdfUrl(doc.id,n):source.url?source.url.split('#')[0]+'#page='+n:null;
  if(href){const a=el('a',`PDF page ${n} ↗`);a.href=href;a.target='_blank';a.rel='noopener';box.append(a,document.createTextNode(' · '))}
 }
 if(source.url&&!(source.pages||[]).length){const a=el('a',source.title||'மூலம் ↗');a.href=source.url;a.target='_blank';a.rel='noopener';box.append(a)}
 return box;
}
function avatharikaiSection(c){
 const section=block('அவதாரிகை · பதிகத்தின் பின்னணி',c.avatharikai,'pathigam-avatharikai');
 section.append(detailsBox('அவதாரிகை · மூல PDF',contextSources(c.avatharikai_source)));return section;
}
function nootrandadiSection(c){
 const section=el('section',undefined,'pathigam-nootrandadi');
 section.append(el('h3',`மணவாள மாமுனிகள் · திருவாய்மொழி நூற்றந்தாதி ${c.nootrandadi_number}`),el('p',`திருவாய்மொழி ${c.patthu}.${c.pathigam} · முழுப் பதிகத்திற்கும் ஒரு சுருக்கப் பாசுரம்`,'muted'),el('pre',c.nootrandadi_text,'reading-prose'),block('நூற்றந்தாதி · எளிய விளக்கம்',c.nootrandadi_explanation));
 if(c.uncertainty)section.append(detailsBox('⚑ வாசிப்புக் குறிப்பு',c.uncertainty));
 section.append(detailsBox('நூற்றந்தாதி · மூலம்',contextSources(c.nootrandadi_source)));return section;
}
async function openReading(id,push=false,editExplanation=false){
 if(!await flushReading())return false;if(!await enterLibrary())return false;const serial=++readingState.sequence;
 try{const data=await api('/api/verse/'+encodeURIComponent(id));if(serial!==readingState.sequence)return false;
 readingState.current=data;readingState.editors=[];const v=data.verse,reader=$('#verseReader');reader.replaceChildren();reader.hidden=false;
 if(push)history.pushState({},'',readingUrl(id));
 const crumb=el('nav',undefined,'reading-crumb');crumb.setAttribute('aria-label','Reading location');const back=el('a','← பொருளடக்கம் · Contents');back.href=libraryRoot();back.onclick=async e=>{e.preventDefault();if(await flushReading()){reader.hidden=true;history.pushState({},'',libraryRoot());$('#verseSearch').scrollIntoView({behavior:'smooth'})}};crumb.append(back,el('span',v.category==='topic'?`${v.prabandham} › முன்னுரை › ${v.title}`:(hasPathigams(v)?`${v.prabandham} › ${v.patthu} பத்து${v.pathigam?' › '+v.pathigam+' பதிகம்':''} › ${reference(v)}`:reference(v))));const parent=readingState.catalog.find(r=>r.category==='pathigam'&&sameReadingGroup(r,v));if(parent&&v.category==='verse'){const a=el('a',hasPathigams(v)?'பதிக அறிமுகம்':'பிரபந்த அறிமுகம்');a.href=readingUrl(parent.id);a.onclick=async e=>{e.preventDefault();await openReading(parent.id,true)};crumb.append(a)}reader.append(crumb);
 reader.append(el('p',sourceLabel(data.pages),'source-line'),el('h2',v.title));
 const groupContext=pathigamContext(v.category==='pathigam'?v:parent);
 if(v.category==='pathigam'&&groupContext)reader.append(avatharikaiSection(groupContext));
 if(v.category==='pathigam'){const list=el('nav',undefined,'verse-links');list.setAttribute('aria-label','இந்தப் பதிகத்தின் பாசுரங்கள்');for(const verse of readingState.catalog.filter(r=>r.category==='verse'&&sameReadingGroup(r,v))){const a=el('a',`${reference(verse)} · ${verse.title}`);a.href=readingUrl(verse.id);a.onclick=async e=>{e.preventDefault();await openReading(verse.id,true)};list.append(a)}reader.append(list)}
 if(v.category==='pathigam'){
  const poems=el('section',undefined,'pathigam-poems');poems.setAttribute('aria-label','பதிகத்தின் முழுப் பாசுரங்கள்');poems.append(el('h3','பாசுரங்கள்'));
  const verses=readingState.catalog.filter(r=>r.category==='verse'&&sameReadingGroup(r,v)).sort((a,b)=>a.number-b.number);
  for(const verse of verses){
   const card=block('பாசுரம் · '+reference(verse),verse.text||'படியெழுத்து சரிபார்ப்பு நிலுவை. மூல ஸ்கானைப் பார்க்கவும்.','original-verse pathigam-poem');
   if((verse.review_status||'').includes('uncertain'))card.append(el('p','⚑ வாசிப்பு உறுதி செய்யப்படவில்லை. இந்தப் பாசுரத்தின் வாசிப்புக் குறிப்பைப் பார்க்கவும்.','notice'));
   card.append(el('p',sourceLabel(verse.pages||[]),'muted'));
   if(verse.explanation){
    const explanation=el('section',undefined,'inline-verse-explanation'),heading=el('div',undefined,'explanation-heading');
    const edit=el('button','திருத்து · Edit','subtle');edit.setAttribute('aria-label',reference(verse)+' விளக்கத்தைத் திருத்துக');
    edit.onclick=()=>openReading(verse.id,true,true);
    heading.append(el('h3','எளிய விளக்கம் · PDF உரையின் அடிப்படையில்'));if(!state.readOnly)heading.append(edit);
    explanation.append(heading,el('p',verse.explanation,'reading-prose'));card.append(explanation);
   }
   if(verse.remember)card.append(block('நினைவில் வைக்க',verse.remember,'remember-block'));
   if(verse.uncertainty)card.append(detailsBox('⚑ வாசிப்புக் குறிப்பு',verse.uncertainty));
   card.append(dravidavedaComparison(verse));
   const link=el('a',state.readOnly?'விளக்கம், மூல ஸ்கான் →':'விளக்கம், மூல ஸ்கான், குறிப்புகள் →');link.href=readingUrl(verse.id);link.onclick=async e=>{e.preventDefault();await openReading(verse.id,true)};card.append(link);poems.append(card);
  }
  if(!verses.length)poems.append(el('p','இந்தப் பதிகத்தின் பாசுரங்கள் இன்னும் சேர்க்கப்படவில்லை.','notice'));
  reader.append(poems);
  if(groupContext?.nootrandadi_text)reader.append(nootrandadiSection(groupContext));
 }
 const grid=el('div',undefined,'verse-reading-grid'),reading=el('div',undefined,'reading-copy');grid.append(reading);reader.append(grid);
 if(v.category==='page'){reading.append(el('p','சரிபார்க்கப்படாத OCR · Read with the scan','notice'),block('OCR வரைவு',v.text||'No OCR text available. Please read the original scan.'))}
 else if(v.text&&['verse','topic'].includes(v.category)){const uncertain=(v.review_status||'').includes('uncertain');if(uncertain)reading.append(el('p','⚑ வாசிப்பு உறுதி செய்யப்படவில்லை. மூல ஸ்கானையும் வாசிப்புக் குறிப்பையும் பார்க்கவும்.','notice'));reading.append(block(v.category==='topic'?'மூலப் பாடல்':(uncertain?'வாசிப்பு வரைவு · ':'பாசுரம் · ')+reference(v),v.text,'original-verse'))}
 if(v.category==='verse')reading.append(dravidavedaComparison(v));
 if(v.category==='verse'&&!v.text)reading.append(el('p','படியெழுத்து சரிபார்ப்பு நிலுவை · Read this verse in the source scan.','notice'));
 if(!v.explanation&&v.category==='verse')reading.append(el('p','இந்தப் பாசுரத்திற்கான தனி விளக்கம் இன்னும் தயாராகவில்லை. பதிக அறிமுகத்தையும் மூல உரையையும் பார்க்கவும்.','notice'));
 if(v.explanation&&!(v.category==='pathigam'&&groupContext&&!data.explanation_edit))reading.append(explanationSection(data,editExplanation));
 if(v.remember)reading.append(block('நினைவில் வைக்க',v.remember,'remember-block'));
 if(v.question&&v.category!=='question')reading.append(block('பயிற்சிக் கேள்வி',v.question,'practice-block'));
 if(!state.readOnly){reading.append(detailsBox('என் குறிப்புகள் · Autosaved notes',learnerEditor('note',data)));
 if(v.question||v.category==='question')reading.append(detailsBox('என் பதில் · My answer',learnerEditor('answer',data)));}
 if(v.meanings)reading.append(detailsBox('சொற்பொருள்',v.meanings));
 if(v.uncertainty){const warning=detailsBox('⚑ வாசிப்புக் குறிப்பு · Unclear readings',v.uncertainty);warning.className='reading-warning';reading.append(warning)}
 reading.append(el('p',v.category==='verse'?'வாசிப்பு நிலையை மேலுள்ள குறிப்புகளில் பார்க்கவும் · பயனர் சரிபார்ப்பு தேவை':v.category==='page'?'OCR எழுத்துகள் சரிபார்க்கப்படவில்லை.':'Study aid · See source and reading notes below.','quality-label'));
 const sources=el('div');sources.append(el('p',v.provenance,'muted'));if(v.category==='question'){const qlink=el('a','Question-bank PDF · page '+(v.id.startsWith('P2-E')?'4':'3')+' ↗');qlink.href='/question-bank#page='+(v.id.startsWith('P2-E')?'4':'3');qlink.target='_blank';qlink.rel='noopener';sources.append(qlink,el('br'))}for(const p of data.pages){const a=el('a',`PDF page ${p.number} ↗`);a.href=sourcePdfUrl(p.document_id,p.number);a.target='_blank';a.rel='noopener';sources.append(a,document.createTextNode(' · '))}for(const external of externalReferences(v.external_sources)){try{const url=new URL(external.url);if(url.protocol!=='https:')continue;const ref=el('a',external.title||'ஒப்பிட்ட இணைய உரை');ref.href=url.href;ref.target='_blank';ref.rel='noopener';sources.append(el('br'),ref,el('p',external.basis==='verse text'?'பாசுர வாசிப்பு ஒப்பீடு':'விளக்க உரை ஒப்பீடு','muted'))}catch{}}reading.append(detailsBox('மூல PDF · ஒப்பிட்ட உரைகள்',sources));
 if(data.pages.length){
  const scanPanel=el('section',undefined,'verse-scan');
  const heading=el('div',undefined,'panel-heading');heading.append(el('h3','மூல ஸ்கான்'));
  const select=el('select');select.setAttribute('aria-label','Source scan page');select.append(...data.pages.map(p=>option(p.id,'PDF page '+p.number)));heading.append(select);
  const zoomLabel=el('label','பெரிதாக்கு · Zoom','scan-zoom');const zoom=el('input');zoom.type='range';zoom.min='100';zoom.max='220';zoom.value='100';zoom.setAttribute('aria-label','Source scan zoom');zoomLabel.append(zoom);
  const viewport=el('div',undefined,'continuous-scans');viewport.setAttribute('aria-label','Continuous source pages');viewport.tabIndex=0;
  const figures=new Map();
  for(const [index,p]of data.pages.entries()){
   const figure=el('figure',undefined,'scan-page');figure.id='source-page-'+p.id;
   figure.append(el('figcaption',`PDF page ${p.number}${index?' · உரை தொடர்ச்சி / continued source':''}`));
   const link=el('a');link.href=sourcePdfUrl(p.document_id,p.number);link.target='_blank';link.rel='noopener';
   const img=el('img');img.alt=`Original source scan · PDF page ${p.number}`;img.src=sourceImageUrl(p);img.loading=index?'lazy':'eager';link.append(img);figure.append(link);viewport.append(figure);figures.set(String(p.id),figure);
  }
  select.onchange=()=>figures.get(select.value)?.scrollIntoView({behavior:'smooth',block:'nearest'});
  zoom.oninput=()=>{for(const figure of figures.values())figure.style.width=zoom.value+'%'};
  scanPanel.append(heading,el('p',data.pages.length>1?'கீழே உருட்டினால் அடுத்த மூலப் பக்கம் தொடரும். ஒரே பக்கத்தில் முந்தைய அல்லது அடுத்த பாசுரத்தின் உரையும் இருக்கலாம்.':'இந்தப் பக்கத்தில் மற்ற பாசுரங்களின் உரையும் இருக்கலாம்.','muted'),zoomLabel,viewport);
  grid.append(scanPanel);
 }

 if(v.category==='verse'&&groupContext?.nootrandadi_text&&v.number===groupContext.verse_count)reader.append(nootrandadiSection(groupContext));
 const neighbors=readingState.catalog.filter(r=>r.category===v.category&&(v.category!=='question'?r.prabandham===v.prabandham&&r.patthu===v.patthu:true));const index=neighbors.findIndex(r=>r.id===v.id);const nav=el('nav',undefined,'reading-pagination');nav.setAttribute('aria-label','Previous and next reading');for(const [label,n]of [['← முந்தையது',neighbors[index-1]],['அடுத்தது →',neighbors[index+1]]]){if(n){const a=el('a',`${label} · ${n.title}`);a.href=readingUrl(n.id);a.onclick=async e=>{e.preventDefault();await openReading(n.id,true)};nav.append(a)}}reader.append(nav);
 reader.scrollIntoView({behavior:'smooth',block:'start'});return true;
 }catch(e){$('#verseStatus').textContent=e.message;return false}
}
async function initReadingLibrary(){
 try{if(!state.library)state.library=await api('/api/library');readingState.catalog=await api('/api/verses');
 $('#readingCoverage').textContent=[[1,'1A',110],[2,'1B',112],[3,'2A',110],[4,'2B',110],[5,'3 · ஐந்தாம் பத்து',110]].map(([n,paper,total])=>`Paper ${paper}: ${readingState.catalog.filter(v=>v.category==='verse'&&isTiruvaymozhi(v)&&v.patthu===n&&v.text&&v.explanation).length}/${total} பாசுர வாசிப்புகள்`).join(' · ')+ ' · '+paper4Works.map((name,i)=>`${name}: ${readingState.catalog.filter(v=>v.category==='verse'&&v.prabandham===name&&v.text&&v.explanation).length}${i<2?'/'+(i?30:20):' பாசுர வாசிப்புகள்'}`).join(' · ');
 $('#versePrabandham').replaceChildren(option('','அனைத்தும்'),...Array.from(new Set(readingState.catalog.map(v=>v.prabandham))).map(p=>option(p,p)));
 updatePatthus();updatePathigams();
 if($('#sourcePageJump'))$('#sourcePageJump').replaceChildren(option('','Choose a PDF page'),...readingState.catalog.filter(v=>v.category==='page').map(v=>option(v.id,v.title)));
 await searchReadings();if(!state.readOnly&&new URLSearchParams(location.search).get('mode')==='pages'){$('#verseLibrary').hidden=true;$('#pageWorkspace').hidden=false}const id=new URLSearchParams(location.search).get('verse');if(id)await openReading(id);
 }catch(e){$('#verseStatus').textContent='Could not load the library: '+e.message}
}
$('#verseSearch').onsubmit=e=>{e.preventDefault();searchReadings()};
let searchTimer;$('#verseQuery').oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(searchReadings,250)};
$('#versePrabandham').onchange=()=>{setView('all');updatePatthus();$('#versePatthu').value='';updatePathigams();searchReadings()};$('#versePatthu').onchange=()=>{updatePathigams();searchReadings()};$('#versePathigam').onchange=searchReadings;
if($('#pageMode'))$('#pageMode').onclick=async()=>{if(await flushReading()){if(!canLeave())return;const source=readingState.current?.pages?.[0];if(source)await openSourcePage(source);$('#verseLibrary').hidden=true;$('#pageWorkspace').hidden=false;history.pushState({},'','/?mode=pages')}};
$('#libraryMode').onclick=async e=>{e.preventDefault();if(await flushReading()&&await enterLibrary()){history.pushState({},'',libraryRoot());$('#verseReader').hidden=true}};
window.addEventListener('popstate',async()=>{if(!await flushReading()){if(readingState.current)history.pushState({},'',readingUrl(readingState.current.verse.id));return;}const params=new URLSearchParams(location.search);if(params.get('verse'))await openReading(params.get('verse'));else{await enterLibrary();$('#verseReader').hidden=true;if(!state.readOnly&&params.get('mode')==='pages'){$('#verseLibrary').hidden=true;$('#pageWorkspace').hidden=false}}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')for(const edit of readingState.editors)if(edit.dirty)edit.flush()});
window.addEventListener('pagehide',()=>{for(const edit of readingState.editors)if(edit.dirty)edit.flush()});
initReadingLibrary();

for(const b of document.querySelectorAll('[data-reading-view]'))b.onclick=async()=>{if(!await flushReading())return;$('#verseReader').hidden=true;history.pushState({},'',libraryRoot());setView(b.dataset.readingView);$('#verseQuery').value='';$('#versePrabandham').value=b.dataset.readingView==='periya'?'பெரிய திருமொழி':['1A','1B','2A','2B','5','intro'].includes(b.dataset.readingView)?'திருவாய்மொழி':'';updatePatthus();$('#versePatthu').value=({'1A':'1','1B':'2','2A':'3','2B':'4','5':'5'})[b.dataset.readingView]||'';updatePathigams();searchReadings()};
if($('#sourcePageJump'))$('#sourcePageJump').onchange=()=>{if($('#sourcePageJump').value)openReading($('#sourcePageJump').value,true)};
