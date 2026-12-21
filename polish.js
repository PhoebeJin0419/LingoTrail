'use strict';
let libraryReturn=null,selectedLine='';
function trashList(){return db().trash||(db().trash=[])}
function deleteExpression(id){
let x=getItem(id);if(!x)return;
if(!confirm('将“'+x.word+'”移到回收站？学习记录也会保留，可以恢复。'))return;
trashList().push({item:clone(x),log:db().log[id]?clone(db().log[id]):null,index:db().items.indexOf(x),deleted:day()});
db().items=db().items.filter(v=>v.id!==id);delete db().log[id];save();render()
}
function restoreExpression(id){
let t=trashList().find(v=>v.item.id===id);if(!t||getItem(id))return;
if(!db().folders.some(f=>f.id===t.item.folder))t.item.folder=db().folders[0].id;
db().items.splice(Math.min(t.index,db().items.length),0,t.item);
if(t.log)db().log[id]=t.log;
db().trash=trashList().filter(v=>v!==t);save();showTrash()
}
function showTrash(){
modal('回收站',trashList().length?'<div class="list">'+trashList().map(t=>'<div class="item"><span><strong>'+esc(t.item.word)+'</strong><small class="muted"> · '+esc(t.deleted)+'</small></span><button type="button" class="secondary" data-polish="restore" data-id="'+esc(t.item.id)+'">恢复</button></div>').join('')+'</div>':'<p class="muted">回收站为空。</p>',()=>true,'关闭')
}
const previousLibraryResults=libraryResults;
libraryResults=function(){previousLibraryResults();let el=$('libraryResults');if(el)el.innerHTML=el.innerHTML.replace(/(<button class="ghost" data-action="edit" data-id="([^"]*)">编辑<\/button>)/g,'$1<button class="ghost" data-polish="delete" data-id="$2">删除</button>')};
const previousItemRows=itemRows;
itemRows=function(items,mode){return previousItemRows(items,mode).replace(/(<button class="ghost" data-action="edit" data-id="([^"]*)">编辑<\/button>)/g,'$1<button class="ghost" data-polish="delete" data-id="$2">删除</button>')};
const previousStart=start;
start=function(id,origin=view){
if(view==='groups'){
libraryReturn={tab:libraryTab,folder:folderFilter,tag:tagFilter,status:statusFilter,query:libraryQuery,group:sceneGroup,child:sceneChild,scroll:window.scrollY||0};
openReader(first(getItem(id))?'review':'new',id);
if(reading){reading.ids=[id];reading.index=0;scenePage()}
}else{libraryReturn=null;previousStart(id,origin)}
};
function returnToLibrary(){
let s=libraryReturn;libraryReturn=null;if(!s){go('groups');return}
stopAudio();reading=null;view='groups';libraryTab=s.tab;folderFilter=s.folder;tagFilter=s.tag;statusFilter=s.status;libraryQuery=s.query;sceneGroup=s.group;sceneChild=s.child;render();window.scrollTo(0,s.scroll)
}
const previousScenePage=scenePage;
scenePage=function(){previousScenePage();if(libraryReturn&&reading){
let main=$('main');main.innerHTML='<div class="actions"><button class="ghost" data-polish="back">← 返回表达库</button></div>'+main.innerHTML
}};
const previousCompleteTrail=completeTrail;
completeTrail=function(rating){
if(libraryReturn&&reading){let s=libraryReturn,id=reading.ids[reading.index];previousCompleteTrail(rating);
if(!reading||reading.done.has(id)){libraryReturn=s;returnToLibrary()}
}else previousCompleteTrail(rating)
};
const previousEditItem=editItem;
editItem=function(id='',prefill={}){
previousEditItem(id,prefill);
let search=$('tagSearch');if(!search)return;
let add=document.createElement('button');add.type='button';add.className='ghost';add.textContent='＋ 新增使用场景';
search.insertAdjacentElement('afterend',add);
add.onclick=()=>{
let name=prompt('新使用场景名称');if(!name?.trim())return;name=name.trim();
if(db().groups.some(g=>g.name===name)){alert('已有同名使用场景。');return}
let g={id:'c'+uid(),name,children:[]};db().groups.push(g);save();
let row=document.createElement('label');row.className='checkline';row.dataset.tagName=name;
let box=document.createElement('input');box.type='checkbox';box.name='cat';box.value=g.id;box.checked=true;
row.append(box,document.createTextNode(name));document.querySelector('.tagChoices').appendChild(row);
box.onchange=()=>{$('tagSummary').textContent='已选 '+document.querySelectorAll('input[name=cat]:checked').length+' 项 ▾'};
$('tagSummary').textContent='已选 '+document.querySelectorAll('input[name=cat]:checked').length+' 项 ▾'
}
};
lookupModal=function(initial='',context=''){
let d=dictionary(initial),selected=db().lastFolder||db().folders[0].id;
if(!db().folders.some(f=>f.id===selected))selected=db().folders[0].id;
modal('查词与收藏',field('单词或短语','lookupTerm',initial)+
'<div class="actions"><button type="button" class="secondary" id="lookupRun">查询本地</button><a class="textLink" id="bilingualLink" target="_blank" rel="noopener noreferrer">打开英汉词典 ↗</a></div><div id="lookupResult"></div>'+
'<div class="field"><label for="lookupMeaning">中文含义（选填）</label><input id="lookupMeaning" value="'+esc(d?.meaning||'')+'"></div>'+
'<div class="field"><label for="lookupFolder">收藏夹</label><div class="inlineField"><select id="lookupFolder">'+folderOptions(selected)+'</select><button type="button" class="ghost" id="lookupFolderAdd" aria-label="新建收藏夹">＋</button></div></div>'+
(context?'<p class="muted">原句 '+esc(context)+'</p>':'')+'<p class="muted">收藏后可稍后分类。需要更多释义时，可打开英汉词典。</p>',
()=>{let word=$('lookupTerm').value.trim();if(!word)return false;let meaning=$('lookupMeaning').value.trim(),folder=$('lookupFolder').value;
if(!db().items.some(x=>x.word.toLowerCase()===word.toLowerCase()&&x.folder===folder&&x.meaning===meaning))db().items.push({id:'u'+uid(),word,meaning,folder,example:context||dictionary(word)?.example||'',translation:'',categories:[],date:day()});
db().lastFolder=folder;save();render();return true},'加入收藏夹');
function updateLink(){$('bilingualLink').href='https://dictionary.cambridge.org/dictionary/english-chinese-simplified/'+encodeURIComponent($('lookupTerm').value.trim())}
$('lookupTerm').oninput=updateLink;updateLink();
$('lookupFolderAdd').onclick=()=>createFolder(f=>{$('lookupFolder').innerHTML=folderOptions(f.id)});
$('lookupRun').onclick=()=>{let d=dictionary($('lookupTerm').value);if(d)$('lookupMeaning').value=d.meaning;$('lookupResult').textContent=d?'已找到本地释义。':'本地未收录，可打开英汉词典或手动填写。'};

$('lookupResult').textContent=d?'已找到本地释义。':'本地未收录，可打开英汉词典或手动填写。'
};
function speakText(text){
if(!('speechSynthesis' in window)||!preferred()){alert('当前没有可用的 Google 英语声音，请在设置中查看。');return}
speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(text);u.voice=preferred();u.lang=u.voice.lang;u.rate=Number(prefs.rate);speechSynthesis.speak(u)
}
explain=function(){
if(!reading)return;let x=getItem(reading.ids[reading.index]);stopAudio();scenePage();
let line=(selectedLine&&String(x.example||'').includes(selectedLine)?selectedLine:'')||x.example||'';
modal('表达解释','<div class="panel"><h3>'+esc(x.word)+'</h3><p>'+esc(x.meaning||'暂无中文含义')+'</p>'+
(line?'<p class="englishLine sourceTranslation">'+esc(line)+'</p>':'')+
'<div class="actions"><button type="button" class="secondary" id="sayTerm">'+(/\s/.test(x.word)?'朗读短语':'朗读单词')+'</button>'+
(line?'<button type="button" class="ghost" id="sayLine">朗读原句</button>':'')+'</div></div>',()=>true,'关闭');
$('sayTerm').onclick=()=>speakText(x.word);if($('sayLine'))$('sayLine').onclick=()=>speakText(line)
};
document.addEventListener('click',e=>{
let h=e.target.closest('.highlight');if(h)selectedLine=h.closest('.dialogueLine')?.querySelector('.englishLine')?.textContent||'';else if(e.target.closest('[data-trail=explain]'))selectedLine='';
let b=e.target.closest('[data-polish]');if(!b)return;
let a=b.dataset.polish,id=b.dataset.id;
if(a==='delete')deleteExpression(id);
if(a==='trash')showTrash();
if(a==='restore')restoreExpression(id);
if(a==='back')returnToLibrary()
},true);
