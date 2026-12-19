'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=x=>JSON.parse(JSON.stringify(x));
const uid=()=>Math.random().toString(36).slice(2)+Date.now().toString(36);
function day(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function plus(n){let d=new Date();d.setDate(d.getDate()+n);return day(d)}
const storageKey='lingotrail-workspace-v1';
function fresh(name){return {name,items:clone(SEED.items),groups:clone(SEED.groups),log:{}}}
function migrate(s){if(!s||!s.a||!s.b)throw Error('备份格式不正确');for(let k of ['a','b']){let p=s[k];if(!Array.isArray(p.items)||!p.log)throw Error('备份格式不正确');p.name=p.name||('学习者 '+(k==='a'?'1':'2'));p.groups=p.groups||clone(SEED.groups);
for(let x of p.items){if(!Array.isArray(x.categories)){let seed=SEED.items.find(y=>y.id===x.id);x.categories=seed?clone(seed.categories):[]}if(!x.word||typeof x.id!=='string')throw Error('表达格式不正确')}
for(let r of Object.values(p.log)){r.first=r.first||r.history?.[0]?.date||r.last||day();r.history=r.history||[]}
}return s}
let state;try{state=migrate(JSON.parse(localStorage.getItem(storageKey)))}catch{state={a:fresh('我的学习空间'),b:{name:'旧版空间',items:[],groups:clone(SEED.groups),log:{}}}}
let profile='a',view='home',selectedGroup='',selectedChild='',query='',session=null,modalSubmit=null;
let prefs={voice:'',rate:0.95};try{prefs={...prefs,...JSON.parse(localStorage.getItem('english-studio-voice')||'{}')}}catch{}
const db=()=>state[profile];
function save(){try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{alert('保存失败，请在成长记录中导出备份。')}}
function first(x){return !!db().log[x.id]?.first}
function due(x){let r=db().log[x.id];return !!r?.first&&!!r.next&&r.next<=day()}
function getItem(id){return db().items.find(x=>x.id===id)}
function groupName(id){for(let g of db().groups){if(g.id===id)return g.name;let c=g.children.find(c=>c.id===id);if(c)return c.name}return ''}
function itemGroups(x){return (x.categories||[]).map(groupName).filter(Boolean).join(' · ')||'待分类'}
const icons={
home:'<path d="M3 10l9-7 9 7v10H3z M9 20v-7h6v7"/>',
groups:'<path d="M3 6h7l2 3h9v11H3z M3 6V4h7l2 2h8v3"/>',
new:'<path d="M5 4h14v16H5z M8 8h8 M8 12h5"/>',
review:'<path d="M4 12a8 8 0 1 1 2 5 M4 6v6h6 M12 7v5l4 2"/>',
progress:'<path d="M4 20V5 M4 20h17 M8 16v-4 M13 16V8 M18 16V4"/>',
settings:'<path d="M12 3l2 4 4-1 2 3-3 3 3 3-2 3-4-1-2 4-2-4-4 1-2-3 3-3-3-3 2-3 4 1z"/><circle cx="12" cy="12" r="3"/>'
};
function icon(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>'}
const nav=[['home','首页'],['learn','继续学习'],['review','今日复习'],['groups','用途探索'],['progress','成长记录'],['settings','设置']];
function shell(){ $('navigation').innerHTML=nav.map(([v,n])=>'<button data-go="'+v+'" class="'+(view===v?'active':'')+'" '+(view===v?'aria-current="page"':'')+'>'+icon(v)+n+'</button>').join('');
$('spaceName').textContent=db().name;
}
function go(v,g='',c=''){view=v;selectedGroup=g;selectedChild=c;query='';session=null;render();window.scrollTo(0,0)}
function head(title,sub='',action=''){return '<div class="pageHead"><div><h1>'+esc(title)+'</h1>'+(sub?'<p class="sub">'+esc(sub)+'</p>':'')+'</div>'+action+'</div>'}
function btn(text,action,id='',cls='primary'){return '<button class="'+cls+'" data-action="'+action+'" data-id="'+esc(id)+'">'+esc(text)+'</button>'}
function render(){if(view==='learn'){openReader('new');return}shell();if(view==='home')home();else if(view==='groups')groupsPage();else if(view==='new'||view==='review')queuePage();else if(view==='progress')progressPage();else if(view==='settings')settingsPage();else if(view==='scene')scenePage()}
function home(){let dueItems=db().items.filter(due),freshItems=db().items.filter(x=>!first(x)),chosen=dueItems[0]||freshItems[0],learned=db().items.filter(first).length,steady=db().items.filter(x=>(db().log[x.id]?.level||0)>=3).length;
$('main').innerHTML=head('今天，进入英语世界','从一段对话开始，练习听懂和自然接话。',btn('录入内容','add'))+
'<section class="hero">'+art(0,'homeArt')+'<div class="heroContent"><p class="heroLabel">'+(dueItems.length?'今日到期复习':'首次学习')+'</p><h2>'+esc(chosen?itemGroups(chosen).split(' · ')[0]:'今天的练习已完成')+'</h2><p>'+(chosen?'根据学习记录，为你选择下一段情景。':'可以浏览用途探索，或录入新的表达。')+'</p>'+ (chosen?btn('进入今天的情景','start',chosen.id):btn('浏览用途','browse'))+'</div></section>'+
'<div class="metrics"><button class="metric" data-go="review"><span>待复习表达 · 查看清单</span><b>'+dueItems.length+'</b></button><button class="metric" data-go="new"><span>待学习表达</span><b>'+freshItems.length+'</b></button><button class="metric" data-go="progress"><span>已完成首次学习</span><b>'+learned+'</b></button></div>'+
'<div class="sectionHead"><h2>用途探索</h2>'+btn('查看全部','browse','','ghost')+'</div>'+groupRows(db().groups.slice(0,4))+
'<p class="muted" style="margin-top:18px">较熟练表达 '+steady+' 条。复习时间会随每次练习表现调整。</p>'}
function groupRows(gs){return '<div class="groupList">'+gs.map(g=>'<div class="groupRow"><div><button class="name" data-group="'+esc(g.id)+'">'+esc(g.name)+'</button><div class="children">'+g.children.map(c=>'<button class="chip" data-group="'+esc(g.id)+'" data-child="'+esc(c.id)+'">'+esc(c.name)+'</button>').join('')+'</div></div><small>'+db().items.filter(x=>x.categories.includes(g.id)).length+' 条</small></div>').join('')+'</div>'}
function itemRows(items,mode='browse'){if(!items.length)return '<div class="empty">这里暂时没有表达。</div>';return '<div class="list">'+items.map(x=>{let r=db().log[x.id];return '<div class="item"><div><div class="word">'+esc(x.word)+'</div><div class="meaning">'+esc(x.meaning)+'</div><div class="muted">'+esc(itemGroups(x))+(mode==='review'?' · '+(r.next<day()?'已逾期':'今天到期')+' · 上次 '+esc(r.last||r.first):'')+'</div></div><div class="right">'+btn(mode==='new'?'开始学习':mode==='review'?'复习':'练习','start',x.id,'secondary')+(mode==='browse'?btn('编辑','edit',x.id,'ghost'):'')+'</div></div>'}).join('')+'</div>'}
function groupsPage(){let g=db().groups.find(v=>v.id===selectedGroup),c=g?.children.find(v=>v.id===selectedChild);
if(g){let items=db().items.filter(x=>x.categories.includes(c?.id||g.id));$('main').innerHTML=head(c?.name||g.name,'按交流用途浏览表达。',btn('返回分类','browse','','ghost'))+
'<div class="toolbar">'+btn('管理分类','manage',g.id,'ghost')+btn('录入内容','add')+'</div>'+(!c&&g.children.length?'<div class="children">'+g.children.map(v=>'<button class="chip" data-group="'+esc(g.id)+'" data-child="'+esc(v.id)+'">'+esc(v.name)+'</button>').join('')+'</div>':'')+
'<div class="sectionHead"><h2>相关表达</h2><span class="muted">'+items.length+' 条</span></div>'+itemRows(items);return}
let unc=db().items.filter(x=>!x.categories.some(id=>!!groupName(id)));
$('main').innerHTML=head('用途探索','按交流用途寻找表达，分类可以随时调整。',btn('新建分类','newGroup'))+groupRows(db().groups)+
'<div class="sectionHead"><h2>待分类</h2><span class="muted">'+unc.length+' 条</span></div>'+itemRows(unc)+
'<div class="actions">'+btn('管理分类','manage','','ghost')+btn('录入内容','add')+'</div>'}
function queuePage(){let reviewing=view==='review',items=db().items.filter(reviewing?due:x=>!first(x));$('main').innerHTML=head(reviewing?'待复习表达':'待学习表达',reviewing?'今天到期和此前逾期的全部表达。':'完成首次学习后，才会开始安排复习。',items.length?btn(reviewing?'开始今日复习':'开始学习','start',items[0].id):'')+
'<div class="toolbar"><input id="searchInput" placeholder="搜索表达或含义"><select id="groupFilter"><option value="">全部用途</option>'+db().groups.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.name)+'</option>').join('')+'</select></div><div id="queueResults">'+itemRows(items,view)+'</div>';
let update=()=>{let q=$('searchInput').value.toLowerCase(),g=$('groupFilter').value;$('queueResults').innerHTML=itemRows(items.filter(x=>(!g||x.categories.includes(g))&&[x.word,x.meaning].join(' ').toLowerCase().includes(q)),view)};
$('searchInput').oninput=update;$('groupFilter').onchange=update}
function question(){return 'Can you tell me about your experience?'}
function start(id,origin=view){let x=getItem(id);if(!x)return;session={id,queue:['new','review'].includes(origin)?origin:'',shown:false,sub:false,answers:[],feedback:''};view='scene';render();window.scrollTo(0,0)}
function scenePage(){let x=getItem(session.id),q=question(x);
$('main').innerHTML=head(first(x)?'情景复习':'首次情景学习',itemGroups(x),btn('退出情景','exit','','ghost'))+
'<section class="panel"><div class="bubble"><small>场景伙伴</small><p>'+(session.sub?esc(q):'先听听对方说什么…')+'</p><div class="actions">'+btn('▷ 播放语音','speak','','ghost')+btn(session.sub?'隐藏字幕':'显示字幕','subtitle','','ghost')+'</div></div>'+
(session.shown?'<div class="notice"><b>'+esc(x.word)+'</b> · '+esc(x.meaning)+'<br>'+esc(x.example||'暂无例句')+'<div class="actions">'+btn('朗读例句','example','','ghost')+'</div></div>':'<div class="actions">'+btn('查看表达提示','hint','','secondary')+'</div>')+
session.answers.map(a=>'<div class="bubble mine"><small>你</small><p>'+esc(a)+'</p></div>').join('')+
(session.answers.length?'<div class="bubble"><small>场景伙伴</small><p>'+(session.sub?esc(followup()):'听听对方的回应…')+'</p>'+btn('▷ 播放回应','follow','','ghost')+'</div>':'')+
(session.feedback?'<div class="notice">'+esc(session.feedback)+'</div>':'')+
'<form id="replyForm"><div class="field"><label for="answer">用英语回应</label><textarea id="answer" required placeholder="输入回应，也可以用键盘听写"></textarea></div><button class="primary">提交回应</button></form></section>'+
'<section class="panel"><h3>完成本次练习</h3><p class="muted">根据你刚才的表现选择，系统会安排下次复习。</p><div class="actions">'+btn('还没想起来','rate','0','ghost')+btn('提示后想起','rate','1','secondary')+btn('独立说出','rate','2','primary')+btn('跨场景自然使用','rate','3','secondary')+'</div></section>'+
'<p class="muted">当前对话使用本地情景提示。语音由浏览器提供，可在设置中试听。</p>';
$('replyForm').onsubmit=e=>{e.preventDefault();let a=$('answer').value.trim();if(!a)return;session.answers.push(a);let target=x.word.toLowerCase().replace(/[.!?]$/,'');session.feedback=a.toLowerCase().includes(target)?'你使用了目标表达。再换一个场景试着说一遍。':'回应已记录。可以查看提示，试着把表达放进自己的句子。';scenePage()};
}
function followup(){let a=session.answers.at(-1)||'';return /\b(no|not|don't|can't|disagree)\b/i.test(a)?'I understand. What makes you feel that way?':session.answers.length%2?'I see. Could you tell me a little more?':'That makes sense. Can you give me an example?'}
function rate(n){if(!session)return;if(!session.answers.length&&!session.shown){session.shown=true;scenePage();return}let x=getItem(session.id),old=db().log[x.id]||{},now=day(),level=n===0?0:n===1?Math.max(1,old.level||0):Math.min(6,(old.level||0)+(n===3?2:1));
let intervals=[0,1,2,4,7,16,30],days=n===0?0:n===1?1:intervals[level];
db().log[x.id]={first:old.first||now,last:now,next:plus(days),level,attempts:(old.attempts||0)+1,history:[...(old.history||[]),{date:now,rating:n,answers:session.answers}]};save();
let mode=session.queue,wasReview=!!old.first;
if(mode){let xCurrent=session.id;let next=db().items.find(x=>x.id!==xCurrent && (mode==='review'?due(x):!first(x)));if(next){start(next.id,mode);return}go(mode);return}
go(wasReview?'review':'new')}
function progressPage(){let items=db().items,learned=items.filter(first),steady=items.filter(x=>(db().log[x.id]?.level||0)>=3),attempts=Object.values(db().log).reduce((a,r)=>a+(r.attempts||0),0);
$('main').innerHTML=head('成长记录','根据实际练习记录查看进展。')+
'<div class="metrics"><div class="metric"><span>已学表达</span><b>'+learned.length+'</b></div><div class="metric"><span>较熟练表达</span><b>'+steady.length+'</b></div><div class="metric"><span>练习次数</span><b>'+attempts+'</b></div></div>'+
'<section class="panel"><h2>用途成长</h2><p class="muted">绿色表示达到较熟练自评的表达占比。</p>'+db().groups.map(g=>{let l=items.filter(x=>x.categories.includes(g.id)),n=l.filter(x=>steady.includes(x)).length;return '<div class="chartRow"><span>'+esc(g.name)+'</span><div class="progressbar"><i style="width:'+(l.length?100*n/l.length:0)+'%"></i></div><span>'+n+'/'+l.length+'</span></div>'}).join('')+'</section>'+
'<section class="panel"><h2>词汇量估计</h2><p class="muted">目前缺少独立的词频分层测评，暂无法可靠估计整体词汇量。已学表达数量可在上方查看。</p></section>'+
'<section class="panel"><h2>学习数据</h2><p class="muted">备份包含两个空间的表达、分类和练习记录。导入可迁移上一版备份。</p><div class="actions">'+btn('导出备份','export','','secondary')+btn('导入备份','import','','ghost')+'<input type="file" id="importFile" accept=".json,application/json" hidden></div></section>'+
'<div class="sectionHead"><h2>最近练习</h2></div>'+itemRows(learned.sort((a,b)=>(db().log[b.id].last||'').localeCompare(db().log[a.id].last||'')).slice(0,12));}
function voices(){return 'speechSynthesis' in window?speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang)):[]}
function preferred(){let vs=voices();return vs.find(v=>v.name===prefs.voice)||vs.filter(v=>v.localService).sort((a,b)=>score(b)-score(a))[0]}
function score(v){return (/en-US/i.test(v.lang)?3:0)+(/natural|enhanced|premium|samantha|ava|allison/i.test(v.name)?5:0)}
function say(text){if(!('speechSynthesis' in window)){alert('浏览器不支持语音朗读。');return}let v=preferred();if(!v){alert('当前浏览器没有可用的 Google 英语声音，请尝试 Chrome 并查看设置。');return}
speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(text);u.voice=v;u.lang=v.lang;u.rate=Number(prefs.rate);u.onerror=()=>{};speechSynthesis.speak(u)}
function settingsPage(){let vs=voices();$('main').innerHTML=head('设置','管理语音和学习空间。')+
'<section class="panel"><h2>语音播放</h2><p class="muted">声音清晰度取决于系统提供的语音。建议先试听，再选择喜欢的声音。</p>'+
'<div class="field"><label for="voiceSelect">英语声音</label><select id="voiceSelect"><option value="">自动选择本地声音</option>'+vs.map(v=>'<option value="'+esc(v.name)+'" '+(v.name===prefs.voice?'selected':'')+'>'+esc(v.name+' · '+v.lang+(v.localService?' · 本地':' · 在线'))+'</option>').join('')+'</select></div>'+
'<div class="field"><label for="speed">语速</label><select id="speed">'+[0.75,0.85,0.95,1,1.1].map(n=>'<option '+(Number(prefs.rate)===n?'selected':'')+' value="'+n+'">'+n+'×</option>').join('')+'</select></div>'+
'<div class="actions">'+btn('试听英语','preview','','secondary')+'</div><p class="muted">在线声音可能由系统服务处理朗读文本。选择在线声音时会提示确认。</p></section>'+
'<section class="panel"><h2>学习空间</h2><p class="muted">改名不会影响已有学习记录。</p>'+btn('修改当前空间名称','rename','','secondary')+'</section>';
$('voiceSelect').onchange=e=>{let v=voices().find(v=>v.name===e.target.value);if(v&&!v.localService&&!confirm('此声音可能通过在线语音服务处理朗读文本。使用它吗？')){e.target.value=prefs.voice;return}prefs.voice=e.target.value;savePrefs()};
$('speed').onchange=e=>{prefs.rate=Number(e.target.value);savePrefs()}}
function savePrefs(){localStorage.setItem('english-studio-voice',JSON.stringify(prefs))}
function modal(title,body,submit,label='保存'){ $('modalTitle').textContent=title;$('modalBody').innerHTML=body;$('modalActions').innerHTML='<button class="primary" type="submit">'+esc(label)+'</button><button class="ghost" type="button" id="cancelModal">取消</button>';modalSubmit=submit;$('cancelModal').onclick=()=>$('modal').close();$('modal').showModal()}
function field(label,id,val='',type='text',required=true){return '<div class="field"><label for="'+id+'">'+esc(label)+'</label><input id="'+id+'" type="'+type+'" value="'+esc(val)+'" '+(required?'required':'')+'></div>'}
function editItem(id){let x=getItem(id)||{word:'',meaning:'',example:'',categories:[],date:day()};
modal(id?'编辑表达':'录入内容',field('英文表达','mWord',x.word)+field('具体含义','mMeaning',x.meaning)+field('原句或例句','mExample',x.example,'text',false)+field('中文翻译（可选）','mTranslation',x.translation||'','text',false)+field('收集日期','mDate',x.date,'date')+
'<div class="field"><label>用途分类，可多选</label>'+db().groups.map(g=>[g,...g.children].map(c=>'<label class="checkline"><input type="checkbox" name="cat" value="'+esc(c.id)+'" '+(x.categories.includes(c.id)?'checked':'')+'>'+esc(c===g?g.name:'　'+c.name)+'</label>').join('')).join('')+'</div>',
()=>{let cats=[...document.querySelectorAll('input[name=cat]:checked')].map(c=>c.value);for(let g of db().groups)if(g.children.some(c=>cats.includes(c.id))&&!cats.includes(g.id))cats.push(g.id);
let v={word:$('mWord').value.trim(),meaning:$('mMeaning').value.trim(),example:$('mExample').value.trim(),translation:$('mTranslation').value.trim(),date:$('mDate').value,categories:cats};if(!v.word||!v.meaning)return false;if(id)Object.assign(x,v);else db().items.push({...v,id:'u'+uid()});save();render();return true})}
function rename(){modal('修改学习空间名称',field('空间名称','mName',db().name),()=>{let n=$('mName').value.trim();if(!n)return false;db().name=n;save();render();return true})}
function newGroup(parent=''){let g=db().groups.find(g=>g.id===parent);modal(g?'新建子分类':'新建用途分类',field('分类名称','mName'),()=>{let n=$('mName').value.trim();if(!n)return false;let entry={id:'c'+uid(),name:n};if(g)g.children.push(entry);else db().groups.push({...entry,children:[]});save();go('groups');return true})}
function manage(id=''){let g=db().groups.find(g=>g.id===id);let list=db().groups.map(v=>'<option value="'+esc(v.id)+'" '+(v===g?'selected':'')+'>'+esc(v.name)+'</option>').join('');
if(!list){newGroup();return}
modal('管理分类','<div class="field"><label for="mGroup">选择用途</label><select id="mGroup">'+list+'</select></div><div class="field"><label for="mChild">选择层级</label><select id="mChild"></select></div>'+field('新名称','mName',g?.name||db().groups[0].name)+'<div class="actions"><button type="button" class="secondary" id="addChild">新建子分类</button><button type="button" class="ghost" id="removeGroup">移除所选分类</button></div>',
()=>{let target=$('mChild').value||$('mGroup').value,n=$('mName').value.trim();if(!n)return false;let parent=db().groups.find(g=>g.id===$('mGroup').value);let obj=target===parent.id?parent:parent.children.find(c=>c.id===target);if(!obj)return false;obj.name=n;save();render();return true},'保存名称');
let update=()=>{let p=db().groups.find(g=>g.id===$('mGroup').value);$('mChild').innerHTML='<option value="">主分类</option>'+p.children.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('');$('mName').value=p.name};
$('mGroup').onchange=update;update();$('mChild').onchange=()=>{$('mName').value=groupName($('mChild').value||$('mGroup').value)};
$('addChild').onclick=()=>{$('modal').close();newGroup($('mGroup').value)};
$('removeGroup').onclick=()=>{let p=db().groups.find(g=>g.id===$('mGroup').value),c=$('mChild').value,ids=c?[c]:[p.id,...p.children.map(x=>x.id)];if(!confirm('移除此分类？表达和复习记录会保留。'))return;for(let x of db().items)x.categories=x.categories.filter(i=>!ids.includes(i));if(c)p.children=p.children.filter(x=>x.id!==c);else db().groups=db().groups.filter(g=>g!==p);save();$('modal').close();go('groups')}}
$('modalForm').onsubmit=e=>{e.preventDefault();if(modalSubmit?.()!==false)$('modal').close()};
$('closeModal').onclick=()=>$('modal').close();

$('renameSpace').onclick=rename;
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;
if(b.dataset.go){go(b.dataset.go);return}
if(b.dataset.group){go('groups',b.dataset.group,b.dataset.child||'');return}
let a=b.dataset.action,id=b.dataset.id||'';if(!a)return;
switch(a){
case 'browse':go('groups');break;
case 'lookup':lookupModal();break;
case 'growth':go('progress');break;
case 'add':editItem();break;
case 'edit':editItem(id);break;
case 'start':start(id);break;
case 'exit':go('home');break;
case 'subtitle':session.sub=!session.sub;scenePage();break;
case 'hint':session.shown=true;scenePage();break;
case 'speak':say(question(getItem(session.id)));break;
case 'follow':say(followup());break;
case 'example':say(getItem(session.id).example||getItem(session.id).word);break;
case 'rate':rate(Number(id));break;
case 'newGroup':newGroup();break;
case 'manage':manage(id);break;
case 'rename':rename();break;
case 'preview':say('Hello! Let me tell you about my day.');break;
case 'export':exportData();break;
case 'import':$('importFile').click();break;
}
});
function exportData(){let url=URL.createObjectURL(new Blob([JSON.stringify({version:2,profile:db()},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='英语学习备份-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
document.addEventListener('change',async e=>{if(e.target.id!=='importFile'||!e.target.files[0])return;
try{let raw=JSON.parse(await e.target.files[0].text()),choice='a';
if(raw.a&&raw.b&&raw.b.items?.length){let pick=prompt('旧版备份包含两个空间。输入 1 导入第一个，输入 2 导入第二个。','1');if(pick===null)return;if(!['1','2'].includes(pick))return;choice=pick==='2'?'b':'a'}
let s=migrate(raw);if(confirm('导入将替换当前个人空间。继续吗？')){state.a=s[choice];profile='a';save();go('home')}}catch{alert('无法读取此备份，请检查文件格式。')}});
if('speechSynthesis' in window){speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>{if(view==='settings')settingsPage()}}
render();
