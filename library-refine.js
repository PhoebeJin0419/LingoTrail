'use strict';
let sceneGroup='',sceneChild='',librarySort=db().librarySort||'recent';
if(!['recent','oldest','az','za'].includes(librarySort))librarySort='recent';
function resetLibraryFilters(){folderFilter='';tagFilter='';statusFilter='';libraryQuery='';sceneGroup='';sceneChild=''}
openLibrary=function(tab='folders',folder=''){
libraryTab=tab;db().libraryTab=tab;resetLibraryFilters();folderFilter=folder;save();go('groups')
};
function inScene(x,id){
if(!id)return true;
if(id==='uncategorized')return !(x.categories||[]).some(c=>!!groupName(c));
let g=db().groups.find(g=>g.id===id);
return (x.categories||[]).includes(id)||!!g?.children.some(c=>x.categories.includes(c.id))
}
function sortedLibrary(items){
let order=new Map(db().items.map((x,i)=>[x.id,i]));
return [...items].sort((a,b)=>{
let tie=order.get(a.id)-order.get(b.id);
if(librarySort==='az'||librarySort==='za'){
let cmp=a.word.localeCompare(b.word,'en',{sensitivity:'base',numeric:true});
return (librarySort==='az'?cmp:-cmp)||tie
}
return librarySort==='oldest'?tie:-tie
})
}
function sortOptions(){return [['recent','最近录入'],['oldest','最早录入'],['az','A → Z'],['za','Z → A']].map(([v,n])=>'<option value="'+v+'" '+(librarySort===v?'selected':'')+'>'+n+'</option>').join('')}
groupsPage=function(){
let folders=db().folders,groups=db().groups;
$('main').innerHTML=head('我的表达库','按来源收藏，按使用场景整理。',btn('＋ 录入内容','add'))+
'<div class="tabs libraryTabs" role="navigation" aria-label="表达库视图">'+
[['folders','我的收藏夹'],['scenes','使用场景'],['all','全部表达']].map(([v,n])=>'<button class="'+(libraryTab===v?'selected':'')+'" data-feature="libTab" data-id="'+v+'" '+(libraryTab===v?'aria-current="page"':'')+'>'+n+'</button>').join('')+'</div>'+
'<div id="libraryBody">'+(libraryTab==='folders'?folderView():libraryTab==='scenes'?sceneView():allView())+'</div><div class="actions"><button class="ghost" data-polish="trash">回收站 · '+(db().trash||[]).length+'</button></div>';
if(libraryTab==='all')bindLibraryFilters()
};
function folderView(){return '<div class="sectionHead"><h2>来源收藏夹</h2><div class="actions compact"><button class="secondary" data-feature="folderNew">＋ 新建收藏夹</button><button class="ghost" data-feature="folderManage">管理收藏夹</button></div></div>'+
'<div class="folderList">'+db().folders.map(f=>{let a=db().items.filter(x=>x.folder===f.id),n=a.filter(first).length;
return '<button class="folderRow" data-feature="folderOpen" data-id="'+esc(f.id)+'"><span><strong>'+esc(f.name)+'</strong><small>已学习 '+n+' / '+a.length+' 条</small></span><span class="progressbar"><i style="width:'+(a.length?100*n/a.length:0)+'%"></i></span><span>→</span></button>'}).join('')+'</div>'}
function sceneView(){
let g=db().groups.find(x=>x.id===sceneGroup),c=g?.children.find(x=>x.id===sceneChild);
if(sceneGroup==='uncategorized')return '<div class="sectionHead"><h2>未分类</h2><button class="ghost" data-feature="sceneBack">返回使用场景</button></div>'+itemRows(db().items.filter(x=>inScene(x,'uncategorized')));
if(g)return '<div class="sectionHead"><h2>'+esc(c?.name||g.name)+'</h2><button class="ghost" data-feature="sceneBack">返回使用场景</button></div>'+
'<div class="children sceneChildren"><button class="chip '+(!c?'chosen':'')+'" data-feature="sceneChild" data-id="">全部 '+esc(g.name)+'</button>'+g.children.map(v=>'<button class="chip '+(c===v?'chosen':'')+'" data-feature="sceneChild" data-id="'+esc(v.id)+'">'+esc(v.name)+'</button>').join('')+'</div>'+
'<div class="sectionHead"><h3>相关表达</h3><span class="muted">按用途浏览</span></div>'+itemRows(db().items.filter(x=>c?x.categories.includes(c.id):inScene(x,g.id)));
return '<div class="sectionHead"><h2>使用场景</h2><div class="actions compact">'+btn('＋ 新建用途','newGroup','','secondary')+btn('管理用途','manage','','ghost')+'</div></div>'+
'<div class="folderList">'+db().groups.map(v=>'<button class="folderRow" data-feature="sceneOpen" data-id="'+esc(v.id)+'"><span><strong>'+esc(v.name)+'</strong><small>'+db().items.filter(x=>inScene(x,v.id)).length+' 条表达 · '+v.children.length+' 个子分类</small></span><span>→</span></button>').join('')+
'<button class="folderRow" data-feature="sceneOpen" data-id="uncategorized"><span><strong>未分类</strong><small>'+db().items.filter(x=>inScene(x,'uncategorized')).length+' 条 · 可稍后整理</small></span><span>→</span></button></div>'
}
function allView(){
return '<div class="libraryFilters"><div class="filters"><input id="libQuery" placeholder="搜索单词、短语或中文" value="'+esc(libraryQuery)+'"><select id="libFolder" aria-label="收藏夹"><option value="">全部收藏夹</option>'+folderOptions(folderFilter)+'</select>'+
'<select id="libTag" aria-label="使用场景"><option value="">全部使用场景</option>'+db().groups.map(g=>'<option value="'+esc(g.id)+'" '+(tagFilter===g.id?'selected':'')+'>'+esc(g.name)+'</option>').join('')+
'<option value="uncategorized" '+(tagFilter==='uncategorized'?'selected':'')+'>未分类</option></select>'+
'<select id="libStatus" aria-label="学习状态"><option value="">全部状态</option>'+['待学习','已学习','待复习'].map(t=>'<option '+(statusFilter===t?'selected':'')+'>'+t+'</option>').join('')+'</select>'+
'<button class="textLink" data-feature="clearFilters">清除筛选</button></div>'+
'<div class="sortBar"><label for="libSort">排序方式</label><select id="libSort">'+sortOptions()+'</select></div></div><div id="libraryResults"></div>'
}
function bindLibraryFilters(){
$('libFolder').value=folderFilter;
$('libQuery').oninput=e=>{libraryQuery=e.target.value;libraryResults()};
$('libFolder').onchange=e=>{folderFilter=e.target.value;libraryResults()};
$('libTag').onchange=e=>{tagFilter=e.target.value;libraryResults()};
$('libStatus').onchange=e=>{statusFilter=e.target.value;libraryResults()};
$('libSort').onchange=e=>{librarySort=e.target.value;db().librarySort=librarySort;save();libraryResults()};libraryResults()
}
libraryResults=function(){
let q=libraryQuery.toLowerCase(),list=sortedLibrary(db().items.filter(x=>
(!folderFilter||x.folder===folderFilter)&&inScene(x,tagFilter)&&(!statusFilter||status(x)===statusFilter)&&[x.word,x.meaning,x.example].join(' ').toLowerCase().includes(q)));
$('libraryResults').innerHTML='<p class="muted">共 '+list.length+' 条</p>'+(list.length?'<div class="list">'+list.map(x=>'<div class="item"><div><div class="word">'+esc(x.word)+'</div><div class="meaning">'+esc(x.meaning||'尚未填写含义')+'</div><div class="muted">'+esc(folderName(x.folder))+' · '+esc(itemGroups(x))+' · '+status(x)+'</div></div><div class="right">'+btn('学习','start',x.id,'secondary')+btn('编辑','edit',x.id,'ghost')+'</div></div>').join('')+'</div>':'<p class="empty">没有符合筛选条件的表达。</p>')
};
lookupModal=function(initial='',context=''){
let d=dictionary(initial),selected=db().lastFolder||db().folders[0].id;
if(!db().folders.some(f=>f.id===selected))selected=db().folders[0].id;
modal('本地查词',field('单词或短语','lookupTerm',initial)+
'<button type="button" class="secondary" id="lookupRun">查询</button><div id="lookupResult"></div>'+
'<div class="field"><label for="lookupMeaning">中文含义（选填）</label><input id="lookupMeaning" value="'+esc(d?.meaning||'')+'"></div>'+
'<div class="field"><label for="lookupFolder">收藏夹</label><div class="inlineField"><select id="lookupFolder">'+folderOptions(selected)+'</select><button type="button" class="ghost" id="lookupFolderAdd" aria-label="新建收藏夹">＋</button></div></div>'+
(context?'<p class="muted">原句 '+esc(context)+'</p>':'')+
'<p class="muted">收藏后进入未分类，可稍后在使用场景中整理。</p>',
()=>{let word=$('lookupTerm').value.trim();if(!word)return false;
let meaning=$('lookupMeaning').value.trim(),folder=$('lookupFolder').value;
let existing=db().items.find(x=>x.word.toLowerCase()===word.toLowerCase()&&x.folder===folder&&x.meaning===meaning);
if(!existing)db().items.push({id:'u'+uid(),word,meaning,folder,example:context||dictionary(word)?.example||'',translation:'',categories:[],date:day()});
db().lastFolder=folder;save();render();return true},'加入收藏夹');
$('lookupFolderAdd').onclick=()=>createFolder(f=>{$('lookupFolder').innerHTML=folderOptions(f.id)});
$('lookupRun').onclick=()=>{let d=dictionary($('lookupTerm').value);$('lookupMeaning').value=d?.meaning||'';$('lookupResult').innerHTML='<p class="muted">'+(d?'已找到本地释义，可自行修改。':'本地词库未收录，可手动填写或稍后补充。')+'</p>'};
$('lookupResult').innerHTML='<p class="muted">'+(d?'本地词库释义，可结合原句修改。':'本地词库未收录，可手动填写或稍后补充。')+'</p>'
};
document.addEventListener('click',e=>{
let b=e.target.closest('[data-feature]');if(!b)return;let a=b.dataset.feature,id=b.dataset.id||'';
if(a==='libTab')openLibrary(id);
if(a==='sceneOpen'){sceneGroup=id;sceneChild='';groupsPage()}
if(a==='sceneBack'){sceneGroup='';sceneChild='';groupsPage()}
if(a==='sceneChild'){sceneChild=id;groupsPage()}
if(a==='clearFilters'){resetLibraryFilters();groupsPage()}
});
const sceneBeforeRefine=scenePage;
scenePage=function(){sceneBeforeRefine();let tools=$('main').querySelector('.readerTools');if(tools){let b=document.createElement('button');b.className='ghost';b.dataset.feature='lookup';b.textContent='本地查词';tools.appendChild(b)}};
