'use strict';
icons.learn=icons.new;
nav.splice(0,nav.length,['home','首页'],['learn','继续学习'],['review','今日复习'],['groups','我的表达库'],['progress','学习成长'],['settings','设置']);
function ensureFeatures(p){
if(!Array.isArray(p.folders)||!p.folders.length)p.folders=[{id:'default',name:'我的收藏夹'}];
for(let x of p.items)if(!p.folders.some(f=>f.id===x.folder))x.folder=p.folders[0].id;
p.tests=p.tests||[];p.libraryTab=p.libraryTab||'folders';
}
for(let p of [state.a,state.b])ensureFeatures(p);
let libraryTab='folders',folderFilter='',tagFilter='',statusFilter='',libraryQuery='',growthRange=30;
const oldHome=home,oldSettings=settingsPage;
function folderName(id){return db().folders.find(f=>f.id===id)?.name||'未归档'}
function status(x){return !first(x)?'待学习':due(x)?'待复习':'已学习'}
function wordCount(p=db()){return p.items.filter(first).length}
function streak(){let dates=new Set(Object.values(db().log).flatMap(r=>(r.history||[]).map(h=>h.date).concat(r.first||[])).filter(Boolean)),n=0,d=new Date();if(!dates.has(day(d)))d.setDate(d.getDate()-1);while(dates.has(day(d))){n++;d.setDate(d.getDate()-1)}return n}
function libraryOpen(tab='folders',folder=''){libraryTab=tab;db().libraryTab=tab;folderFilter=folder;tagFilter='';statusFilter='';libraryQuery='';save();go('groups')}
home=function(){
let n=pending('new').length,r=pending('review').length,last=db().tests.at(-1),folders=db().folders;
$('main').innerHTML=head('今天的英语原句','Your English. Your Trail.',btn('＋ 录入内容','add'))+
'<div class="landscape" aria-label="加拿大班夫国家公园梦莲湖"><a class="photoCredit" href="https://commons.wikimedia.org/wiki/File:Moraine_Lake.jpg" target="_blank" rel="noopener">Moraine Lake · Mike Boehmer / CC BY 2.0</a></div>'+
(db().items.length?'':'<section class="panel"><h2>建立自己的表达库</h2><p class="muted">先录入一个单词或短语，再选择使用场景。你可以随时修改预设场景。</p><button class="secondary" data-action="add">录入第一个表达</button></section>')+
'<div class="journeyActions">'+trailAction('继续学习',n+' 条等待首次学习','new')+trailAction('今日复习',r+' 条到期或逾期','review')+'</div>'+
'<div class="sectionHead"><h2>我的学习概览</h2>'+btn('学习成长','growth','','ghost')+'</div>'+
'<div class="metrics overview"><div class="metric"><span>已学习表达</span><b>'+wordCount()+'</b></div><div class="metric"><span>阅读词汇量粗估</span><b style="font-size:23px">'+(last?esc(last.range):'尚未测评')+'</b><button class="textLink" data-feature="test">'+(last?'重新测评':'开始测评')+'</button></div><div class="metric"><span>连续学习</span><b>'+streak()+' 天</b></div></div>'+
'<div class="sectionHead"><h2>我的收藏夹</h2>'+btn('＋ 新建收藏夹','folderNew','','ghost')+'</div>'+
'<div class="folderList">'+folders.map(f=>{let l=db().items.filter(x=>x.folder===f.id),n=l.filter(first).length;return '<button class="folderRow" data-feature="folderOpen" data-id="'+esc(f.id)+'"><span><strong>'+esc(f.name)+'</strong><small>已学习 '+n+' / '+l.length+' 条</small></span><span class="progressbar"><i style="width:'+(l.length?100*n/l.length:0)+'%"></i></span><span>→</span></button>'}).join('')+'</div>'+
'<p class="readerNote">照片来自加拿大班夫国家公园。学习和收藏记录保存在当前浏览器。</p>'};
function allTags(){return db().groups.flatMap(g=>[g,...g.children])}
function suggest(word,example=''){
let text=(word+' '+example).toLowerCase(),rules=[
[/\b(agree|disagree|opinion|point of view|relate|perspective)\b/,'g-opinion'],
[/\b(look|taste|flavor|texture|appearance|beautiful|rich|atmosphere)\b/,'g-describe'],
[/\b(happy|sad|worried|excited|afraid|anxious|surprised)\b/,'g-emotion'],
[/\b(friend|kind|caring|trust|colleague|support|personality)\b/,'g-people'],
[/\b(food|coffee|meal|menu|travel|ticket|shopping|price)\b/,'g-life'],
[/\b(project|work|study|meeting|feedback|explain)\b/,'g-work'],
[/\b(think|wonder|maybe|compare|choose|doubt|perhaps)\b/,'g-think'],
[/\b(remember|yesterday|happened|once|experience)\b/,'g-story']
];return rules.filter(([r])=>r.test(text)).map(([,id])=>id).filter(id=>db().groups.some(g=>g.id===id))
}
function dictionary(w){
let term=w.toLowerCase().trim(),seed=SEED.items.find(x=>x.word.toLowerCase()===term),lex=LEXICON.find(x=>x.word===term);
return seed?{meaning:seed.meaning,example:seed.example}:lex?{meaning:lex.meaning,example:''}:null
}
function folderOptions(selected){return db().folders.map(f=>'<option value="'+esc(f.id)+'" '+(selected===f.id?'selected':'')+'>'+esc(f.name)+'</option>').join('')}
function createFolder(onDone){
let name=prompt('新收藏夹名称');if(!name?.trim())return;name=name.trim();if(db().folders.some(f=>f.name===name)){alert('已有同名收藏夹。');return}
let f={id:'f'+uid(),name};db().folders.push(f);save();if(onDone)onDone(f);else libraryOpen('folders')
}
function multilineField(label,id,value='',placeholder=''){
return '<div class="field"><label for="'+id+'">'+esc(label)+'</label><textarea id="'+id+'" rows="4" placeholder="'+esc(placeholder)+'">'+esc(value)+'</textarea></div>'
}
editItem=function(id='',prefill={}){
let x=getItem(id)||{word:'',meaning:'',example:'',translation:'',categories:[],date:day(),folder:folderFilter||db().folders[0].id};x={...x,...prefill};
modal(id?'编辑表达':'录入内容',
field('英文单词或短语','mWord',x.word)+field('中文含义（选填）','mMeaning',x.meaning||'','text',false)+
'<div class="field"><label for="mFolder">来源收藏夹</label><div class="inlineField"><select id="mFolder">'+folderOptions(x.folder)+'</select><button type="button" class="ghost" id="addFolderInline">＋</button></div></div>'+
multilineField('原句或对话（选填）','mExample',x.example||'','粘贴原句，或按行输入完整对话')+
multilineField('中文翻译（选填）','mTranslation',x.translation||'','可填写整句或整段对话的中文翻译')+
'<p class="muted">学习时将展示你输入的原文。没有原句也可以先收藏。</p>'+
'<details class="fold"><summary>使用场景（选填）</summary><div>'+
'<div class="field"><label>使用场景</label><details class="fold"><summary id="tagSummary">选择用途 ▾</summary><div><input id="tagSearch" placeholder="搜索用途"><div class="tagChoices">'+db().groups.map(g=>'<div class="tagGroup"><b>'+esc(g.name)+'</b>'+[g,...g.children].map(c=>'<label class="checkline" data-tag-name="'+esc(c.name)+'"><input type="checkbox" name="cat" value="'+esc(c.id)+'" '+(x.categories.includes(c.id)?'checked':'')+'>'+esc(c===g?'整个分类':c.name)+'</label>').join('')+'</div>').join('')+'</div></div></details></div>'+
'<button type="button" id="suggestTags" class="secondary">本地推荐用途</button><p class="muted" id="suggestNote">有原句时可结合原句推荐，标签可自行调整。</p></div></details>',
()=>{let word=$('mWord').value.trim();if(!word)return false;
let cats=[...document.querySelectorAll('input[name=cat]:checked')].map(c=>c.value);for(let g of db().groups)if(g.children.some(c=>cats.includes(c.id))&&!cats.includes(g.id))cats.push(g.id);
let known=dictionary(word),example=$('mExample').value.trim(),translation=$('mTranslation').value.trim();
let v={word,meaning:$('mMeaning').value.trim()||known?.meaning||'',example,translation,folder:$('mFolder').value,categories:cats,date:x.date||day()};
if(id){let old=getItem(id);if(old.word!==v.word||old.example!==v.example||old.translation!==v.translation)delete old.dialogue;Object.assign(old,v)}else db().items.push({...v,id:'u'+uid()});save();render();return true});
$('addFolderInline').onclick=()=>createFolder(f=>{$('mFolder').innerHTML=folderOptions(f.id)});
$('tagSearch').oninput=e=>{let q=e.target.value.toLowerCase();document.querySelectorAll('[data-tag-name]').forEach(el=>el.hidden=!el.dataset.tagName.toLowerCase().includes(q))};
$('suggestTags').onclick=()=>{let cats=suggest($('mWord').value,$('mExample').value);document.querySelectorAll('input[name=cat]').forEach(c=>{if(cats.includes(c.value))c.checked=true});$('suggestNote').textContent=cats.length?'已勾选建议，请确认或调整。':'暂时没有可靠建议，可稍后分类。';updateSummary()};
function updateSummary(){let n=document.querySelectorAll('input[name=cat]:checked').length;$('tagSummary').textContent=n?'已选 '+n+' 项 ▾':'选择用途 ▾'}
document.querySelectorAll('input[name=cat]').forEach(c=>c.onchange=updateSummary);updateSummary();
$('mWord').onblur=()=>{if(!$('mMeaning').value){let d=dictionary($('mWord').value);if(d)$('mMeaning').value=d.meaning}
if(!id&&!document.querySelector('input[name=cat]:checked')){let cats=suggest($('mWord').value);document.querySelectorAll('input[name=cat]').forEach(c=>{if(cats.includes(c.value))c.checked=true});$('suggestNote').textContent=cats.length?'已根据本地规则建议用途，可自行调整。':'暂时没有可靠建议，可稍后分类。';updateSummary()}};

};
const baseMigrate=migrate;
migrate=function(s){if(s?.version===2&&s.profile)s={a:s.profile,b:state.b};let v=baseMigrate(s);for(let p of [v.a,v.b])ensureFeatures(p);return v};
groupsPage=function(){
let fs=db().folders;
$('main').innerHTML=head('我的表达库','按来源收藏，按使用场景和学习状态筛选。',btn('＋ 录入内容','add'))+
'<div class="tabs"><button class="'+(libraryTab==='folders'?'selected':'')+'" data-feature="tabFolders">我的收藏夹</button><button class="'+(libraryTab==='all'?'selected':'')+'" data-feature="tabAll">全部表达</button>'+btn('本地查词','lookup','','ghost')+'</div>'+
'<div id="libraryBody">'+(libraryTab==='folders'?'<div class="sectionHead"><h2>来源收藏夹</h2><button class="secondary" data-feature="folderNew">＋ 新建收藏夹</button></div><div class="folderList">'+fs.map(f=>{let a=db().items.filter(x=>x.folder===f.id);return '<button class="folderRow" data-feature="folderOpen" data-id="'+esc(f.id)+'"><span><strong>'+esc(f.name)+'</strong><small>'+a.length+' 条 · 已学习 '+a.filter(first).length+' 条</small></span><span>→</span></button>'}).join('')+'</div><div class="actions"><button class="ghost" data-feature="folderManage">管理收藏夹</button></div>':
'<div class="actions">'+btn('新建用途','newGroup','','ghost')+btn('管理用途','manage','','ghost')+'</div><div class="filters"><input id="libQuery" placeholder="搜索单词、短语或中文" value="'+esc(libraryQuery)+'"><select id="libFolder"><option value="">全部收藏夹</option>'+folderOptions(folderFilter)+'</select><select id="libTag"><option value="">全部使用场景</option>'+allTags().map(t=>'<option value="'+esc(t.id)+'" '+(tagFilter===t.id?'selected':'')+'>'+esc(t.name)+'</option>').join('')+'</select><select id="libStatus"><option value="">全部状态</option>'+['待学习','已学习','待复习'].map(t=>'<option '+(statusFilter===t?'selected':'')+'>'+t+'</option>').join('')+'</select></div><div id="libraryResults"></div>')+'</div>';
if(libraryTab==='all'){
$('libFolder').value=folderFilter;$('libQuery').oninput=e=>{libraryQuery=e.target.value;libraryResults()};
$('libFolder').onchange=e=>{folderFilter=e.target.value;libraryResults()};
$('libTag').onchange=e=>{tagFilter=e.target.value;libraryResults()};
$('libStatus').onchange=e=>{statusFilter=e.target.value;libraryResults()};libraryResults()
}
};
function libraryResults(){let q=libraryQuery.toLowerCase(),list=db().items.filter(x=>(!folderFilter||x.folder===folderFilter)&&(!tagFilter||x.categories.includes(tagFilter))&&(!statusFilter||status(x)===statusFilter)&&[x.word,x.meaning,x.example].join(' ').toLowerCase().includes(q));
$('libraryResults').innerHTML='<p class="muted">共 '+list.length+' 条</p><div class="list">'+list.map(x=>'<div class="item"><div><div class="word">'+esc(x.word)+'</div><div class="meaning">'+esc(x.meaning||'尚未填写含义')+'</div><div class="muted">'+esc(folderName(x.folder))+' · '+esc(itemGroups(x))+' · '+status(x)+'</div></div><div class="right">'+btn('学习','start',x.id,'secondary')+btn('编辑','edit',x.id,'ghost')+'</div></div>').join('')+'</div>'}
function openLibrary(tab,folder=''){libraryTab=tab;db().libraryTab=tab;folderFilter=folder;tagFilter='';statusFilter='';libraryQuery='';save();go('groups')}
function folderManage(){
modal('管理收藏夹','<div class="field"><label for="fPick">选择收藏夹</label><select id="fPick">'+folderOptions(folderFilter||db().folders[0].id)+'</select></div>'+
field('名称','fName',folderName(folderFilter||db().folders[0].id))+
'<div class="field"><label for="fMove">移除时将表达转移到</label><select id="fMove"></select></div>'+
'<button type="button" class="ghost" id="fRemove">移除收藏夹</button><p class="muted">表达及复习记录会保留。</p>',
()=>{let f=db().folders.find(f=>f.id===$('fPick').value),n=$('fName').value.trim();if(!n||db().folders.some(v=>v!==f&&v.name===n))return false;f.name=n;save();render();return true});
function update(){let id=$('fPick').value;$('fName').value=folderName(id);let others=db().folders.filter(f=>f.id!==id);$('fMove').innerHTML=others.map(f=>'<option value="'+esc(f.id)+'">'+esc(f.name)+'</option>').join('');$('fRemove').disabled=!others.length}
$('fPick').onchange=update;update();
$('fRemove').onclick=()=>{let id=$('fPick').value,to=$('fMove').value;if(!to||!confirm('移除此收藏夹并转移其中的表达？'))return;
for(let x of db().items)if(x.folder===id)x.folder=to;db().folders=db().folders.filter(f=>f.id!==id);folderFilter='';save();$('modal').close();render()};
}
function lookupModal(initial='',context=''){
let d=dictionary(initial);
modal('本地查词',field('单词或短语','lookupTerm',initial)+
'<button type="button" class="secondary" id="lookupRun">查询</button><div id="lookupResult"></div>'+
'<div class="field"><label for="lookupMeaning">中文含义</label><input id="lookupMeaning" value="'+esc(d?.meaning||'')+'"></div>'+
'<div class="field"><label for="lookupFolder">收藏夹</label><select id="lookupFolder">'+folderOptions(folderFilter||db().folders[0].id)+'</select></div>'+
(context?'<p class="muted">原句 '+esc(context)+'</p>':''),
()=>{let word=$('lookupTerm').value.trim();if(!word)return false;let meaning=$('lookupMeaning').value.trim(),folder=$('lookupFolder').value;
let existing=db().items.find(x=>x.word.toLowerCase()===word.toLowerCase()&&x.folder===folder&&x.meaning===meaning);
if(!existing){db().items.push({id:'u'+uid(),word,meaning,folder,example:context||dictionary(word)?.example||'',translation:'',categories:suggest(word,context),date:day()});save()}
render();return true},'加入收藏夹');
$('lookupRun').onclick=()=>{let d=dictionary($('lookupTerm').value);$('lookupMeaning').value=d?.meaning||'';$('lookupResult').innerHTML='<p class="muted">'+(d?'已找到本地释义，可自行修改。':'本地词库未收录，请手动填写含义或先收藏。')+'</p>'};
$('lookupResult').innerHTML='<p class="muted">'+(d?'本地词库释义，可结合原句修改。':'本地词库未收录，可以手动填写或稍后补充。')+'</p>';
}
// Base, past and participle forms. Variants are separated by |.
const irregularRows=`abide:abode|abided:abode|abided
alight:alighted|alit:alighted|alit
arise:arose:arisen
awake:awoke|awaked:awoken|awaked
babysit:babysat:babysat
backbite:backbit:backbitten
backslide:backslid:backslid|backslidden
be:was|were:been
bear:bore:borne|born
beat:beat:beaten|beat
become:became:become
befall:befell:befallen
beget:begot|begat:begotten|begot
begin:began:begun
behold:beheld:beheld
bend:bent:bent
bereave:bereaved|bereft:bereaved|bereft
beseech:besought|beseeched:besought|beseeched
beset:beset:beset
bet:bet|betted:bet|betted
bid:bid|bade:bid|bidden
bind:bound:bound
bite:bit:bitten
bleed:bled:bled
bless:blessed|blest:blessed|blest
blow:blew:blown
break:broke:broken
breastfeed:breastfed:breastfed
breed:bred:bred
bring:brought:brought
broadcast:broadcast|broadcasted:broadcast|broadcasted
build:built:built
burn:burned|burnt:burned|burnt
burst:burst:burst
bust:bust|busted:bust|busted
buy:bought:bought
cast:cast:cast
catch:caught:caught
chide:chid|chided:chidden|chided
choose:chose:chosen
cling:clung:clung
clothe:clothed|clad:clothed|clad
come:came:come
cost:cost|costed:cost|costed
creep:crept:crept
crossbreed:crossbred:crossbred
cut:cut:cut
daydream:daydreamed|daydreamt:daydreamed|daydreamt
deal:dealt:dealt
dig:dug:dug
disprove:disproved:disproved|disproven
dive:dived|dove:dived
do:did:done
draw:drew:drawn
dream:dreamed|dreamt:dreamed|dreamt
drink:drank:drunk
drive:drove:driven
dwell:dwelt|dwelled:dwelt|dwelled
eat:ate:eaten
fall:fell:fallen
feed:fed:fed
feel:felt:felt
fight:fought:fought
find:found:found
fit:fit|fitted:fit|fitted
flee:fled:fled
fling:flung:flung
fly:flew:flown
forbear:forbore:forborne
forbid:forbade|forbad:forbidden
forecast:forecast|forecasted:forecast|forecasted
foresee:foresaw:foreseen
foretell:foretold:foretold
forget:forgot:forgotten|forgot
forgive:forgave:forgiven
forgo:forwent:forgone
forsake:forsook:forsaken
forswear:forswore:forsworn
freeze:froze:frozen
frostbite:frostbit:frostbitten
get:got:got|gotten
ghostwrite:ghostwrote:ghostwritten
gild:gilded|gilt:gilded|gilt
give:gave:given
go:went:gone
grind:ground:ground
grow:grew:grown
handstand:handstood:handstood
handwrite:handwrote:handwritten
hang:hung|hanged:hung|hanged
have:had:had
hear:heard:heard
hew:hewed:hewn|hewed
hide:hid:hidden
hit:hit:hit
hold:held:held
housebreak:housebroke:housebroken
hurt:hurt:hurt
inlay:inlaid:inlaid
input:input|inputted:input|inputted
interbreed:interbred:interbred
interweave:interwove|interweaved:interwoven|interweaved
keep:kept:kept
kneel:knelt|kneeled:knelt|kneeled
knit:knit|knitted:knit|knitted
know:knew:known
lay:laid:laid
lead:led:led
lean:leaned|leant:leaned|leant
leap:leaped|leapt:leaped|leapt
learn:learned|learnt:learned|learnt
leave:left:left
lend:lent:lent
let:let:let
lie:lay:lain
light:lit|lighted:lit|lighted
lose:lost:lost
make:made:made
mean:meant:meant
meet:met:met
miscast:miscast:miscast
misdeal:misdealt:misdealt
misdo:misdid:misdone
misgive:misgave:misgiven
mishear:misheard:misheard
mislay:mislaid:mislaid
mislead:misled:misled
misread:misread:misread
misspell:misspelled|misspelt:misspelled|misspelt
mistake:mistook:mistaken
misunderstand:misunderstood:misunderstood
mow:mowed:mown|mowed
offset:offset:offset
outbid:outbid:outbid
outdo:outdid:outdone
outdraw:outdrew:outdrawn
outfight:outfought:outfought
outfly:outflew:outflown
outgrow:outgrew:outgrown
outlay:outlaid:outlaid
outrun:outran:outrun
outsell:outsold:outsold
outshine:outshone|outshined:outshone|outshined
outshoot:outshot:outshot
outthink:outthought:outthought
outwear:outwore:outworn
overbuild:overbuilt:overbuilt
overcome:overcame:overcome
overdo:overdid:overdone
overdraw:overdrew:overdrawn
overeat:overate:overeaten
overfeed:overfed:overfed
overfly:overflew:overflown
overhang:overhung:overhung
overhear:overheard:overheard
overlay:overlaid:overlaid
overlie:overlay:overlain
overpay:overpaid:overpaid
override:overrode:overridden
overrun:overran:overrun
oversee:oversaw:overseen
oversell:oversold:oversold
overshoot:overshot:overshot
oversleep:overslept:overslept
overspend:overspent:overspent
overtake:overtook:overtaken
overthrow:overthrew:overthrown
pay:paid:paid
plead:pleaded|pled:pleaded|pled
proofread:proofread:proofread
prove:proved:proved|proven
put:put:put
quit:quit|quitted:quit|quitted
read:read:read
rebind:rebound:rebound
rebuild:rebuilt:rebuilt
recast:recast:recast
recut:recut:recut
redo:redid:redone
refit:refit|refitted:refit|refitted
regrow:regrew:regrown
rehang:rehung:rehung
rehear:reheard:reheard
relearn:relearned|relearnt:relearned|relearnt
relight:relit|relighted:relit|relighted
remake:remade:remade
remit:remitted:remitted
repay:repaid:repaid
reread:reread:reread
resell:resold:resold
resend:resent:resent
reset:reset:reset
retake:retook:retaken
retell:retold:retold
rethink:rethought:rethought
rewake:rewoke:rewoken
rewind:rewound:rewound
rewrite:rewrote:rewritten
rid:rid|ridded:rid|ridded
ride:rode:ridden
ring:rang:rung
rise:rose:risen
run:ran:run
saw:sawed:sawn|sawed
say:said:said
see:saw:seen
seek:sought:sought
sell:sold:sold
send:sent:sent
set:set:set
sew:sewed:sewn|sewed
shake:shook:shaken
shave:shaved:shaven|shaved
shear:sheared:sheared|shorn
shed:shed:shed
shine:shone|shined:shone|shined
shoe:shod|shoed:shod|shoed
shoot:shot:shot
show:showed:shown|showed
shrink:shrank|shrunk:shrunk|shrunken
shut:shut:shut
sightsee:sightsaw:sightseen
sing:sang:sung
sink:sank|sunk:sunk|sunken
sit:sat:sat
slay:slew:slain
sleep:slept:slept
slide:slid:slid
sling:slung:slung
slink:slunk:slunk
slit:slit:slit
smell:smelled|smelt:smelled|smelt
sneak:sneaked|snuck:sneaked|snuck
sow:sowed:sown|sowed
speak:spoke:spoken
speed:sped|speeded:sped|speeded
speedread:speedread:speedread
spell:spelled|spelt:spelled|spelt
spend:spent:spent
spill:spilled|spilt:spilled|spilt
spin:spun:spun
spit:spat|spit:spat|spit
split:split:split
spoil:spoiled|spoilt:spoiled|spoilt
spoonfeed:spoonfed:spoonfed
spread:spread:spread
spring:sprang|sprung:sprung
stand:stood:stood
steal:stole:stolen
stick:stuck:stuck
sting:stung:stung
stink:stank|stunk:stunk
strew:strewed:strewn|strewed
stride:strode:stridden
strike:struck:struck|stricken
string:strung:strung
strive:strove|strived:striven|strived
swear:swore:sworn
sweat:sweat|sweated:sweat|sweated
sweep:swept:swept
swell:swelled:swollen|swelled
swim:swam:swum
swing:swung:swung
take:took:taken
teach:taught:taught
tear:tore:torn
tell:told:told
think:thought:thought
thrive:thrived|throve:thrived|thriven
throw:threw:thrown
thrust:thrust:thrust
tread:trod:trodden|trod
typeset:typeset:typeset
unbend:unbent:unbent
unbind:unbound:unbound
underbid:underbid:underbid
underdraw:underdrew:underdrawn
underfeed:underfed:underfed
undergo:underwent:undergone
underlie:underlay:underlain
underpay:underpaid:underpaid
undersell:undersold:undersold
understand:understood:understood
undertake:undertook:undertaken
underwrite:underwrote:underwritten
undo:undid:undone
unfreeze:unfroze:unfrozen
unlearn:unlearned|unlearnt:unlearned|unlearnt
unmake:unmade:unmade
unwind:unwound:unwound
uphold:upheld:upheld
upset:upset:upset
wake:woke|waked:woken|waked
wear:wore:worn
weave:wove|weaved:woven|weaved
wed:wed|wedded:wed|wedded
weep:wept:wept
wet:wet|wetted:wet|wetted
win:won:won
wind:wound:wound
withdraw:withdrew:withdrawn
withhold:withheld:withheld
withstand:withstood:withstood
wring:wrung:wrung
write:wrote:written`;
const irregularVerbs=Object.fromEntries(irregularRows.split('\n').map(row=>{
let [base,past,participle]=row.split(':');
return [base,[...new Set([...past.split('|'),...participle.split('|')])]]
}));
Object.assign(irregularVerbs,{
be:[...irregularVerbs.be,'am','is','are','being'],
have:[...irregularVerbs.have,'has','having'],
do:[...irregularVerbs.do,'does','doing'],
go:[...irregularVerbs.go,'goes','going'],
lie:[...irregularVerbs.lie,'lied']
});
function thirdPerson(base){
let special={be:'is',have:'has',do:'does',go:'goes',quiz:'quizzes'};
if(special[base])return special[base];
if(/[^aeiou]y$/.test(base))return base.slice(0,-1)+'ies';
return /(?:s|sh|ch|x|z|o)$/.test(base)?base+'es':base+'s'
}
function ingForms(base){
// Common spelling exceptions and regional variants.
let special={
be:['being'],die:['dying'],lie:['lying'],tie:['tying'],vie:['vying'],
dye:['dyeing'],singe:['singeing'],tinge:['tinging','tingeing'],eye:['eyeing','eying'],age:['aging','ageing'],
queue:['queuing','queueing'],argue:['arguing'],canoe:['canoeing'],hoe:['hoeing'],shoe:['shoeing'],
arc:['arcing'],sync:['syncing'],zinc:['zincing'],quiz:['quizzing'],
begin:['beginning'],forget:['forgetting'],forbid:['forbidding'],babysit:['babysitting'],
input:['inputting'],offset:['offsetting'],overrun:['overrunning'],outrun:['outrunning'],upset:['upsetting'],
reset:['resetting'],recut:['recutting'],refit:['refitting'],typeset:['typesetting'],
admit:['admitting'],commit:['committing'],compel:['compelling'],control:['controlling'],defer:['deferring'],
equip:['equipping'],format:['formatting'],occur:['occurring'],omit:['omitting'],permit:['permitting'],
prefer:['preferring'],refer:['referring'],regret:['regretting'],submit:['submitting'],transfer:['transferring'],
quit:['quitting'],equip:['equipping'],
travel:['traveling','travelling'],cancel:['canceling','cancelling'],label:['labeling','labelling'],
model:['modeling','modelling'],channel:['channeling','channelling'],fuel:['fueling','fuelling'],
worship:['worshiping','worshipping'],focus:['focusing','focussing']
};
if(special[base])return special[base];
if(/ie$/.test(base))return [base.slice(0,-2)+'ying'];
if(/c$/.test(base))return [base+'king'];
if(/e$/.test(base)&&!/(?:ee|oe|ye)$/.test(base))return [base.slice(0,-1)+'ing'];
let double=/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(base)&&base.length<=5;
return [base+(double?base.at(-1):'')+'ing']
}
function regularForms(base){
let consonantY=/[^aeiou]y$/.test(base),endsE=/e$/.test(base),double=/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(base)&&base.length<=5;
let doubled=double?base+base.at(-1):base;
return [thirdPerson(base),
base==='quiz'?'quizzed':/c$/.test(base)?base+'ked':consonantY?base.slice(0,-1)+'ied':endsE?base+'d':doubled+'ed',
...ingForms(base)]
}
function verbForms(w){
let forms=new Set([w]);
let roots=Object.entries(irregularVerbs).filter(([root,variants])=>root===w||variants.includes(w));
if(roots.length){
for(let [root,variants] of roots){
forms.add(root);variants.forEach(v=>forms.add(v));forms.add(thirdPerson(root));ingForms(root).forEach(v=>forms.add(v))
}
return forms
}
let base=w;
if(w.length>4){
let candidates=[];
if(/ies$/.test(w))candidates.push(w.slice(0,-3)+'y');
if(w==='quizzes')candidates.push('quiz');
if(/(?:ch|sh|ss|x|z|o)es$/.test(w))candidates.push(w.slice(0,-2));
if(/ing$/.test(w)){
let stem=w.slice(0,-3);
let ieBases={dying:'die',lying:'lie',tying:'tie',vying:'vie'};
if(ieBases[w])candidates.push(ieBases[w]);
if(/ck$/.test(stem))candidates.push(stem.slice(0,-1));
candidates.push(stem.replace(/(.)\1$/,'$1'),stem,stem+'e');
if(/y$/.test(stem))candidates.push(stem.slice(0,-1)+'ie')
}
if(/ed$/.test(w)){let stem=w.slice(0,-2);candidates.push(stem.replace(/(.)\1$/,'$1'),stem,stem+'e')}
if(/s$/.test(w))candidates.push(w.slice(0,-1),w.slice(0,-2));
base=candidates.find(c=>c.length>=2&&regularForms(c).includes(w))||w
}
forms.add(base);regularForms(base).forEach(v=>forms.add(v));return forms
}
const irregularNouns={
'mother-in-law':['mothers-in-law'],'father-in-law':['fathers-in-law'],'sister-in-law':['sisters-in-law'],'brother-in-law':['brothers-in-law'],quiz:['quizzes'],
child:['children'],person:['people','persons'],man:['men'],woman:['women'],mouse:['mice'],goose:['geese'],tooth:['teeth'],foot:['feet'],ox:['oxen'],louse:['lice'],
policeman:['policemen'],policewoman:['policewomen'],fireman:['firemen'],chairman:['chairmen'],salesman:['salesmen'],businessman:['businessmen'],businesswoman:['businesswomen'],spokesman:['spokesmen'],gentleman:['gentlemen'],manservant:['menservants'],
leaf:['leaves'],life:['lives'],wife:['wives'],knife:['knives'],wolf:['wolves'],shelf:['shelves'],half:['halves'],loaf:['loaves'],calf:['calves'],thief:['thieves'],self:['selves'],elf:['elves'],scarf:['scarves','scarfs'],hoof:['hooves','hoofs'],dwarf:['dwarfs','dwarves'],wharf:['wharves','wharfs'],
potato:['potatoes'],tomato:['tomatoes'],hero:['heroes'],echo:['echoes'],veto:['vetoes'],piano:['pianos'],photo:['photos'],radio:['radios'],video:['videos'],zoo:['zoos'],
analysis:['analyses'],basis:['bases'],crisis:['crises'],thesis:['theses'],diagnosis:['diagnoses'],axis:['axes'],oasis:['oases'],hypothesis:['hypotheses'],parenthesis:['parentheses'],synthesis:['syntheses'],emphasis:['emphases'],synopsis:['synopses'],
criterion:['criteria'],phenomenon:['phenomena'],datum:['data'],medium:['media','mediums'],bacterium:['bacteria'],curriculum:['curricula','curriculums'],memorandum:['memoranda','memorandums'],alumnus:['alumni'],alumna:['alumnae'],syllabus:['syllabuses','syllabi'],cactus:['cacti','cactuses'],fungus:['fungi','funguses'],nucleus:['nuclei'],stimulus:['stimuli'],radius:['radii','radiuses'],focus:['foci','focuses'],formula:['formulas','formulae'],index:['indexes','indices'],appendix:['appendixes','appendices'],matrix:['matrices','matrixes'],vertex:['vertices'],vortex:['vortices','vortexes'],die:['dice'],penny:['pennies','pence'],
sheep:['sheep'],deer:['deer'],fish:['fish','fishes'],aircraft:['aircraft'],species:['species'],series:['series'],means:['means'],offspring:['offspring'],salmon:['salmon'],trout:['trout'],moose:['moose'],bison:['bison'],swine:['swine'],spacecraft:['spacecraft']
};
function nounForms(w,regular=true){
let out=new Set([w]),known=false;
for(let [base,plurals] of Object.entries(irregularNouns)){
if(base===w||plurals.includes(w)){known=true;out.add(base);plurals.forEach(p=>out.add(p))}
}
if(!known&&regular){
let plural=/[^aeiou]y$/.test(w)?w.slice(0,-1)+'ies':/(?:s|x|z|ch|sh)$/.test(w)?w+'es':w+'s';
out.add(plural)
}
return out
}
function sourceTargetIndex(line,word){
let term=String(word||'').trim().replace(/[.!?]+$/,'').replace(/[’‘]/g,"'"),text=String(line||'').replace(/[’‘]/g,"'");
if(!term)return null;
const escapePattern=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const find=pattern=>{let m=new RegExp("(^|[^a-z0-9_'])("+pattern+")(?=$|[^a-z0-9_'])","i").exec(text);return m?{at:m.index+m[1].length,length:m[2].length}:null};
let exact=find(escapePattern(term).replace(/\s+/g,'\\s+'));if(exact)return exact;
let parts=term.toLowerCase().split(/\s+/).map(p=>/^(?:sb|sth)\.$/.test(p)?p.slice(0,-1):p);
let poss=new Set(['my','your','his','her','its','our','their',"one's","someone's","somebody's","sb's","sth's","something's"]);
let placeholders=new Set(['something','someone','somebody','sb','sth']);
const quant={some:'(?:some|any|many|much|several|few|little|a\\s+few|a\\s+little|a\\s+lot\\s+of|lots\\s+of)',many:'(?:many|some|several|few|a\\s+few|a\\s+lot\\s+of|lots\\s+of)',much:'(?:much|some|little|a\\s+little|a\\s+lot\\s+of|lots\\s+of)'};
const alternatives=values=>'(?:'+[...new Set(values)].sort((a,b)=>b.length-a.length).map(escapePattern).join('|')+')';
const token="[a-z]+(?:['-][a-z]+)*";
// Fixed words on both sides delimit a replaceable name or noun phrase.
const slot=token+'(?:\\s+'+token+'){0,7}?';
if(parts.length===1&&(poss.has(parts[0])||placeholders.has(parts[0])||quant[parts[0]]))return null;
const stopNouns=new Set(['a','an','the','to','of','in','on','up','out','off','for','with','at','from','back','normal','it','that','this','and','or','as','by','into','over','under','about','not','is','are','was','were']);
function makePattern(p,i,pluralOnly=false){
if(placeholders.has(p))return slot;
if(poss.has(p))return "(?:my|your|his|her|its|our|their|one's|someone's|somebody's|sb's|sth's|something's)";
if(quant[p]&&i<parts.length-1)return quant[p];
if(pluralOnly)return alternatives([...nounForms(p)].filter(v=>v!==p));
let forms=new Set([p]);
if((i===0||(i===1&&parts[0]==='to'))&&/^[a-z]+$/.test(p)&&!stopNouns.has(p))verbForms(p).forEach(v=>forms.add(v));
if(/^[a-z]+(?:-[a-z]+)*$/.test(p)&&!stopNouns.has(p)&&!poss.has(p)){
// Known irregular nouns can occur inside a phrase; productive plurals are safest at its end.
let known=Object.entries(irregularNouns).some(([b,vs])=>b===p||vs.includes(p));
if(i===parts.length-1||known)nounForms(p,i===parts.length-1).forEach(v=>forms.add(v))
}
return alternatives(forms)
}
let patterns=parts.map((p,i)=>makePattern(p,i));
let hit=find(patterns.join('\\s+'));if(hit)return hit;
// Drop a/an only when the final noun is plural, e.g. make a friend → makes friends.
let article=parts.findIndex((p,i)=>i<parts.length-1&&(p==='a'||p==='an'));
if(article>=0&&/^[a-z]+$/.test(parts.at(-1))&&!stopNouns.has(parts.at(-1))){
let plurals=[...nounForms(parts.at(-1))].filter(v=>v!==parts.at(-1));
if(plurals.length){
let pluralPatterns=patterns.slice();pluralPatterns[pluralPatterns.length-1]=alternatives(plurals);pluralPatterns.splice(article,1);
hit=find(pluralPatterns.join('\\s+'));if(hit)return hit
}
}
if(parts.length>=2&&!parts.some(p=>quant[p]||poss.has(p)||placeholders.has(p))&&!/^(a|an|the|to|in|on|up|out|off|for|with|of|at|from|your|my)$/.test(parts[1]))
return find(patterns[0]+'\\s+(?:some|a\\s+few|a\\s+little|a\\s+lot\\s+of)\\s+'+patterns.slice(1).join('\\s+'));
return null
}
targetMarkup=function(line,x){
function words(t){return t.split(/([A-Za-z]+(?:['’\-][A-Za-z]+)*)/g).map(s=>/^[A-Za-z]/.test(s)?'<button class="lookupWord" data-lookup="'+esc(s)+'">'+esc(s)+'</button>':esc(s)).join('')}
let hit=sourceTargetIndex(line,x.word);
if(!hit)return words(line);
return words(line.slice(0,hit.at))+'<button class="highlight" data-trail="explain">'+esc(line.slice(hit.at,hit.at+hit.length))+'</button>'+words(line.slice(hit.at+hit.length))
};
const previousScene=scenePage;
function contactEmail(){return document.querySelector('meta[name="lingotrail-contact"]')?.content||localStorage.getItem('lingotrail-contact')||''}
function googleVoices(){return 'speechSynthesis' in window?speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang)&&/google/i.test(v.name)):[]}
preferred=function(){let vs=googleVoices();return vs.find(v=>v.name===prefs.voice)||vs.find(v=>/US/i.test(v.lang))||vs[0]};
voices=function(){return googleVoices()};
settingsPage=function(){let vs=googleVoices();$('main').innerHTML=head('设置','管理语音、学习空间和联系信息。')+
'<section class="panel"><h2>Google 英语声音</h2><p class="muted">只显示浏览器提供的 Google 英语声音。部分设备可能没有这些声音。</p>'+
'<div class="field"><label for="voiceSelect">声音</label><select id="voiceSelect"><option value="">自动选择 Google 声音</option>'+vs.map(v=>'<option value="'+esc(v.name)+'" '+(prefs.voice===v.name?'selected':'')+'>'+esc(v.name+' · '+v.lang)+'</option>').join('')+'</select></div>'+
(!vs.length?'<p class="notice">当前浏览器没有提供 Google 英语声音。请尝试 Chrome，或稍后重新打开设置。朗读暂不可用。</p>':'')+
'<div class="field"><label for="speed">语速</label><select id="speed">'+[0.75,0.85,0.95,1,1.1].map(n=>'<option '+(Number(prefs.rate)===n?'selected':'')+' value="'+n+'">'+n+'×</option>').join('')+'</select></div>'+
'<div class="actions">'+btn('试听英语','preview','','secondary')+'</div><p class="muted">Google 声音可能通过在线服务处理朗读文本。</p></section>'+
'<section class="panel"><h2>学习空间</h2>'+btn('修改个人空间名称','rename','','secondary')+'</section>'+
'<section class="panel"><h2>产品反馈</h2><button class="secondary" data-feature="feedback">意见与建议</button></section>'+
'<section class="panel"><h2>学习数据</h2><p class="muted">学习数据自动保存在当前浏览器。备份可用于换设备或恢复。</p><div class="actions"><button class="ghost" data-workspace="reset">重置学习记录</button>'+btn('导出备份','export','','secondary')+btn('导入备份','import','','ghost')+'<input type="file" id="importFile" accept=".json,application/json" hidden></div></section>';
$('main').insertAdjacentHTML('beforeend','<section class="panel"><h2>素材与词库</h2><p class="muted">词频参考：<a href="https://github.com/hermitdave/FrequencyWords" target="_blank" rel="noopener">FrequencyWords 2018</a>，<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>。本地词库选取部分词形并添加中文释义。</p><p class="muted">湖景照片：<a href="https://commons.wikimedia.org/wiki/File:Moraine_Lake.jpg" target="_blank" rel="noopener">Mike Boehmer</a>，<a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0</a>。</p></section>');
$('voiceSelect').onchange=e=>{prefs.voice=e.target.value;savePrefs()};
$('speed').onchange=e=>{prefs.rate=Number(e.target.value);savePrefs()};

};
function feedback(){modal('意见与建议','<div class="field"><label for="fbType">反馈类型</label><select id="fbType"><option>功能建议</option><option>内容问题</option><option>使用体验</option></select></div><div class="field"><label for="fbText">反馈内容</label><textarea id="fbText" required placeholder="写下你的想法"></textarea></div>'+field('联系方式（选填）','fbContact','','text',false)+'<p class="muted">提交会打开邮件客户端。未设置接收邮箱时可复制反馈。</p>',
()=>{let text=$('fbType').value+'\n'+$('fbText').value.trim()+'\n'+$('fbContact').value,mail=contactEmail();if(!$('fbText').value.trim())return false;
if(mail)location.href='mailto:'+encodeURIComponent(mail)+'?subject='+encodeURIComponent('LingoTrail '+$('fbType').value)+'&body='+encodeURIComponent(text);
else{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download='LingoTrail-反馈.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}return true},'发送或保存反馈')}
const featureShell=shell;
shell=function(){featureShell();let side=document.querySelector('.space');if(side&&!$('feedbackLink')){let b=document.createElement('button');b.id='feedbackLink';b.className='feedbackLink';b.dataset.feature='feedback';b.textContent='意见与建议';side.insertBefore(b,side.firstChild)}
let navEl=document.querySelector('#navigation');if(navEl){let m=document.createElement('button');m.className='mobileFeedback';m.dataset.feature='feedback';m.textContent='意见与建议';navEl.appendChild(m)}};

document.addEventListener('click',e=>{
let look=e.target.closest('[data-lookup]');if(look){let x=reading&&getItem(reading.ids[reading.index]);lookupModal(look.dataset.lookup,look.closest('.dialogueLine')?.querySelector('.englishLine')?.textContent||x?.example||'');return}
let b=e.target.closest('[data-feature]');if(!b)return;let a=b.dataset.feature,id=b.dataset.id||'';
if(a==='tabFolders')openLibrary('folders');if(a==='tabAll')openLibrary('all');
if(a==='folderNew')createFolder();if(a==='folderOpen')openLibrary('all',id);if(a==='folderManage')folderManage();
if(a==='lookup')lookupModal();if(a==='feedback')feedback();if(a==='growth')go('progress');if(a==='test')go('assessment');
if(a==='phrase'){let s=window.getSelection()?.toString().trim()||'',x=reading&&getItem(reading.ids[reading.index]);lookupModal(s,x?.example||'')}
});
function shuffle(a){let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function bandBank(){return BANDS.map((end,i)=>LEXICON.filter(w=>w.rank>(i?BANDS[i-1]:0)&&w.rank<=end))}
const assessmentLength=24;
function nextAdaptiveQuestion(d){
let banks=bandBank(),used=new Set(d.questions.map(q=>q.word)),counts=BANDS.map((_,i)=>d.questions.filter(q=>q.band===i).length);
let available=banks.map((b,i)=>({band:i,words:b.filter(w=>!used.has(w.word))})).filter(b=>b.words.length);
if(!available.length)return false;
// Periodic probes cover less-sampled levels; other questions follow the learner's answers.
let target=d.level??1;
available.sort((a,b)=>d.questions.length>0&&d.questions.length%5===0
?counts[a.band]-counts[b.band]||Math.abs(a.band-target)-Math.abs(b.band-target)
:Math.abs(a.band-target)-Math.abs(b.band-target));
let {band,words}=available[0];
for(let w of shuffle(words)){
let options=[w.meaning],pool=shuffle([...banks[band],...LEXICON]);
for(let z of pool)if(z.word!==w.word&&!options.includes(z.meaning)){options.push(z.meaning);if(options.length===4)break}
if(options.length===4){d.questions.push({word:w.word,band,correct:w.meaning,options:shuffle(options)});return true}
}
return false
}
function newAssessment(){
let d={version:2,questions:[],answers:[],index:0,level:1,streak:0};db().testDraft=d;
nextAdaptiveQuestion(d);save();assessmentPage()
}
function assessmentPage(){
shell();let d=db().testDraft;
if(!d){$('main').innerHTML=head('阅读词汇量测评','免费本地探索性测评。')+
'<section class="panel"><h2>开始前</h2><p>约 24 题。题目会根据你的回答调整难度，遇到不认识的词可以跳过。</p><p class="muted">词库经过人工筛选，覆盖参考词频前一万词形中的一小部分。结果仅供粗略参考，无法测量完整词汇量或听说能力。</p><div class="actions"><button class="primary" data-feature="testStart">开始测评</button><button class="ghost" data-feature="growth">返回学习成长</button></div></section>';return}
let q=d.questions[d.index];if(!q){finishAssessment();return}
let total=d.version===2?assessmentLength:d.questions.length;
$('main').innerHTML=head('阅读词汇量测评','可以随时退出，下次继续。',btn('暂时退出','growth','','ghost'))+
'<section class="panel testPanel"><div class="readerProgress"><span>第 '+(d.index+1)+' / '+total+' 题</span><div class="progressbar"><i style="width:'+100*d.index/total+'%"></i></div></div>'+
'<h2 class="testWord">'+esc(q.word)+'</h2><p class="muted">选择最接近的意思。</p><div class="answerOptions">'+q.options.map((o,i)=>'<button class="ghost" data-feature="testAnswer" data-id="'+i+'">'+esc(o)+'</button>').join('')+
'<button class="secondary" data-feature="testAnswer" data-id="-1">不认识 / 跳过</button></div></section>';
}
function answerAssessment(i){
let d=db().testDraft,q=d?.questions[d.index];if(!q||!Number.isInteger(i)||i< -1||i>=q.options.length)return;
let score=i<0?0:q.options[i]===q.correct?1:-1;d.answers.push(score);d.index++;
if(d.version===2){
d.streak=score===1?(d.streak||0)+1:0;
d.level=score===1?Math.min(BANDS.length-1,q.band+(d.streak>=2?1:0)):Math.max(0,q.band-1);
if(d.streak>=2)d.streak=0;
if(d.index>=assessmentLength||!nextAdaptiveQuestion(d)){finishAssessment();return}
}else if(d.index>=d.questions.length){finishAssessment();return}
save();assessmentPage()
}
function finishAssessment(){
let d=db().testDraft;if(!d)return;
let rates=BANDS.map((_,i)=>{let a=d.questions.map((q,n)=>q.band===i?d.answers[n]:null).filter(v=>v!==null);return a.length?Math.max(0,Math.min(1,a.reduce((s,v)=>s+(v===1?1:v===-1?-1/3:0),0)/a.length)):null});
let estimate=0;
for(let i=0;i<BANDS.length;i++){
let rate=rates[i];
if(rate===null){let lower=rates.slice(0,i).reverse().find(v=>v!==null),upper=rates.slice(i+1).find(v=>v!==null);rate=lower!==undefined&&upper!==undefined?(lower+upper)/2:lower??upper??0}
estimate+=rate*(BANDS[i]-(i?BANDS[i-1]:0))
}
let lo=Math.max(0,Math.floor((estimate-2500)/1000)*1000),hi=Math.min(10000,Math.ceil((estimate+2500)/1000)*1000);
db().tests.push({date:day(),range:lo.toLocaleString('en-US')+'–'+hi.toLocaleString('en-US'),correct:d.answers.filter(a=>a===1).length,total:d.answers.length,estimate:Math.round(estimate),method:d.version===2?'adaptive-v2':'curated-v1'});
delete db().testDraft;save();go('progress')
}
const previousGo=go;
go=function(v,g='',c=''){if(v==='assessment'){stopAudio();reading=null;view='assessment';assessmentPage();window.scrollTo(0,0);return}previousGo(v,g,c)};
function growthChart(){
let dates=Object.values(db().log).filter(r=>r.first).map(r=>r.first).sort(),now=day(),startDate=new Date();
startDate.setDate(startDate.getDate()-(growthRange==='all'?0:Number(growthRange)-1));
let startDay=growthRange==='all'?(dates[0]||now):day(startDate),days=[],d=new Date(startDay+'T12:00:00');
while(day(d)<=now&&days.length<10000){days.push(day(d));d.setDate(d.getDate()+1)}
if(!days.length)days=[now];
// Limit the number of interactive points for very long histories.
if(days.length>120){let original=days;days=Array.from({length:120},(_,i)=>original[Math.round(i*(original.length-1)/119)])}
let values=days.map(t=>dates.filter(x=>x<=t).length),max=Math.max(1,...values);
let points=values.map((v,i)=>[42+(days.length===1?0.5:i/(days.length-1))*670,160-v/max*130]);
let line=points.map(p=>p.join(',')).join(' '),last=days.length-1;
let label=i=>days[i]+' · 累计学习 '+values[i]+' 条';
return '<svg class="growthChart" viewBox="0 0 740 195" role="group" aria-label="累计完成首次学习的表达数量曲线"><path d="M42 30V160H712" fill="none" stroke="#b6c9cd"/><path d="M42 95H712 M42 30H712" fill="none" stroke="#e0eaeb" stroke-dasharray="4 5"/><text x="6" y="164">0</text><text x="6" y="34">'+max+'</text><polyline points="'+line+'" fill="none" stroke="#347f91" stroke-width="3" stroke-linejoin="round"/>'+
points.map(([x,y],i)=>'<g class="chartPoint" tabindex="0" role="button" aria-label="'+label(i)+'" data-chart-label="'+label(i)+'"><title>'+label(i)+'</title><circle cx="'+x+'" cy="'+y+'" r="8" fill="transparent"/><circle class="chartDot" cx="'+x+'" cy="'+y+'" r="4" fill="#347f91"/></g>').join('')+
'<text x="42" y="185">'+days[0].slice(5)+'</text><text x="712" y="185" text-anchor="end">'+now.slice(5)+'</text></svg>'+
'<p id="chartDetail" class="chartDetail" aria-live="polite">'+label(last)+'</p><p class="muted chartHint">悬停或点击曲线上的点查看日期与累计数量。</p>'
}
function showChartPoint(e){
let point=e.target.closest('[data-chart-label]'),detail=$('chartDetail');
if(!point||!detail)return;detail.textContent=point.dataset.chartLabel;
document.querySelectorAll('.chartPoint.selected').forEach(p=>p.classList.remove('selected'));point.classList.add('selected')
}
document.addEventListener('pointerover',showChartPoint);
document.addEventListener('focusin',showChartPoint);
document.addEventListener('click',showChartPoint);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('[data-chart-label]')){e.preventDefault();showChartPoint(e)}});
progressPage=function(){let items=db().items,learned=items.filter(first).length,reviewCount=Object.values(db().log).reduce((a,r)=>a+(r.history||[]).filter((h,i)=>i>0).length,0),last=db().tests.at(-1);
$('main').innerHTML=head('学习成长','查看实际学习记录和阅读词汇量粗估。')+
'<div class="metrics"><div class="metric"><span>已学习表达</span><b>'+learned+'</b></div><div class="metric"><span>复习次数</span><b>'+reviewCount+'</b></div><div class="metric"><span>待复习</span><b>'+items.filter(due).length+'</b></div></div>'+
'<section class="panel"><div class="sectionHead"><h2>学习曲线</h2><select id="growthRange"><option value="7">最近 7 天</option><option value="30">最近 30 天</option><option value="all">全部</option></select></div><p class="muted">累计完成首次学习的表达数量</p>'+growthChart()+'</section>'+
'<section class="panel"><div class="sectionHead"><h2>阅读词汇量粗估</h2><button class="secondary" data-feature="test">'+(db().testDraft?'继续测评':last?'重新测评':'开始测评')+'</button></div>'+
'<p class="estimate">'+(last?esc(last.range):'尚未测评')+'</p><p class="muted">仅覆盖参考词频前 10,000 词形的探索性估计，误差可能很大。不能代表主动或听力词汇量。</p>'+
(db().tests.length?'<div class="list">'+db().tests.slice().reverse().map(t=>'<div class="item"><span>'+esc(t.date)+'</span><span>'+esc(t.range)+'</span><span>'+t.correct+' / '+t.total+' 题正确</span></div>').join('')+'</div>':'')+'</section>'+
'<section class="panel"><h2>收藏夹进度</h2>'+db().folders.map(f=>{let a=items.filter(x=>x.folder===f.id),n=a.filter(first).length;return '<div class="chartRow"><span>'+esc(f.name)+'</span><div class="progressbar"><i style="width:'+(a.length?100*n/a.length:0)+'%"></i></div><span>'+n+'/'+a.length+'</span></div>'}).join('')+'</section>'+
'<section class="panel"><h2>学习数据</h2><div class="actions">'+btn('导出备份','export','','secondary')+btn('导入备份','import','','ghost')+'<input type="file" id="importFile" accept=".json,application/json" hidden></div></section>';
$('growthRange').value=String(growthRange);$('growthRange').onchange=e=>{growthRange=e.target.value==='all'?'all':Number(e.target.value);progressPage()};
};
document.addEventListener('click',e=>{
let b=e.target.closest('[data-feature]');if(!b)return;let a=b.dataset.feature;
if(a==='testStart')newAssessment();if(a==='testAnswer')answerAssessment(Number(b.dataset.id));
});
