let reading=null,playing=false,audioGeneration=0;
icons.learn=icons.new;
const originalShell=shell,originalGo=go;
shell=function(){originalShell();if(view==='scene'&&reading){for(let b of $('navigation').querySelectorAll('button')){let active=b.dataset.go===(reading.mode==='new'?'learn':'review');b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}};
go=function(v,g='',c=''){stopAudio();reading=null;if(v==='review'){openReader('review');return}if(v==='learn'){openReader('new');return}originalGo(v,g,c)};
function pending(mode){return db().items.filter(mode==='new'?x=>!first(x):due).sort((a,b)=>mode==='review'?(db().log[a.id].next||'').localeCompare(db().log[b.id].next||''):0)}
function rememberPosition(){if(!reading||!reading.ids.length)return;db().bookmarks=db().bookmarks||{};db().bookmarks[reading.mode]=reading.ids[reading.index];save()}
function openReader(mode,id=''){
stopAudio();let list=pending(mode);if(id&&!list.some(x=>x.id===id)){let x=getItem(id);if(x){mode=first(x)?'review':'new';list=[x]}}
let bookmark=db().bookmarks?.[mode],chosen=id||bookmark,idx=Math.max(0,list.findIndex(x=>x.id===chosen));
reading={mode,ids:list.map(x=>x.id),index:idx,done:new Set(),retry:new Set(),translation:false,meaning:false,message:''};session=null;view='scene';rememberPosition();render();window.scrollTo(0,0)}
start=function(id){let x=getItem(id);if(x)openReader(first(x)?'review':'new',id)};
function trailAction(title,detail,action){return '<button class="journeyAction" data-trail="'+action+'"><span><strong>'+esc(title)+'</strong><small>'+esc(detail)+'</small></span><span class="arrow" aria-hidden="true">→</span></button>'}
home=function(){let n=pending('new').length,r=pending('review').length;
$('main').innerHTML=head('今天的英语对话','用自己的节奏，在真实语境中积累英语。',btn('录入内容','add'))+
'<div class="landscape" aria-label="加拿大班夫国家公园梦莲湖，雪山、松林和碧绿湖水"><a class="photoCredit" href="https://commons.wikimedia.org/wiki/File:Moraine_Lake.jpg" target="_blank" rel="noopener">Moraine Lake · Mike Boehmer / CC BY 2.0</a></div>'+
'<div class="journeyActions">'+trailAction('继续学习',n+' 条内容等待首次学习','new')+trailAction('今日复习',r+' 条到期或逾期内容','review')+'</div>'+
'<div class="sectionHead"><h2>用途探索</h2>'+btn('查看全部','browse','','ghost')+'</div>'+groupRows(db().groups.slice(0,4))+
'<p class="readerNote">Your English. Your Trail.</p>'};
function sourceLines(x){
return typeof x.example==='string'&&x.example.trim()?x.example.split(/\r?\n/):[]
}
function exampleSearchUrl(word){
return 'https://tatoeba.org/en/sentences/search?from=eng&to=und&query='+encodeURIComponent(String(word||'').trim())
}
function targetMarkup(line){return esc(line)}
scenePage=function(){
if(!reading){openReader('new');return}
let r=reading,x=getItem(r.ids[r.index]);
if(!x){$('main').innerHTML=head(r.mode==='new'?'继续学习':'今日复习')+'<section class="panel"><h2>'+(r.ids.length?'本轮已结束':'暂时没有'+(r.mode==='new'?'待学习内容':'到期内容'))+'</h2><p class="muted">随时可以回来继续。</p><div class="actions"><button class="primary" data-trail="home">返回首页</button></div></section>';shell();return}
let lines=sourceLines(x),total=r.ids.length,done=r.done.size;
let showMeaning=r.mode==='new'||r.meaning;
let translation=typeof x.translation==='string'?x.translation.trim():'';
$('main').innerHTML=head(r.mode==='new'?'继续学习':'今日复习',r.mode==='new'?'阅读自己的原句，学完后自行确认。':'阅读学习内容后，选择你的记忆状态。')+
'<section class="reader"><div class="readerInner"><div class="readerTop"><h2>原句学习</h2><div class="readerTools">'+
(r.mode==='review'?'<button class="ghost" data-trail="list">查看清单</button>'+(x.meaning?'<button class="ghost" data-trail="meaning">'+(r.meaning?'隐藏含义':'查看含义')+'</button>':''):'')+
(lines.length?'<button class="secondary" data-trail="audio">'+(playing?'停止朗读':'▷ 朗读原句')+'</button><button class="ghost" data-trail="translate">'+(r.translation?'隐藏中文':'查看中文')+'</button>':'')+
'</div></div><div class="sourceTerm"><strong>'+esc(x.word)+'</strong>'+(x.meaning&&showMeaning?'<span>'+esc(x.meaning)+'</span>':'')+'</div>'+
(lines.length?'<div class="sourceText">'+lines.map(line=>line.trim()?'<div class="dialogueLine sourceLine"><p class="englishLine">'+targetMarkup(line,x)+'</p></div>':'<div class="sourceSpacer" aria-hidden="true"></div>').join('')+'</div>'+
(r.translation?'<div class="sourceTranslation"><h3>中文翻译</h3><p class="translation">'+esc(translation||'尚未填写中文翻译，可以编辑这条表达补充。')+'</p></div>':''):
'<div class="notice">这条表达还没有原句。你可以补充原句或对话，也可以先学习这个单词或短语。</div>')+
'<div class="actions"><button class="ghost" data-action="edit" data-id="'+esc(x.id)+'">编辑原句与含义</button>'+
'<a class="textLink sourceLink" href="'+esc(exampleSearchUrl(x.word))+'" target="_blank" rel="noopener noreferrer">到 Tatoeba 查找更多例句 ↗</a></div>'+
'<p class="readerNote">外部查找只发送目标单词或短语，搜索结果可能包含不同词义。</p></div>'+
'<div class="readerFooter">'+(r.retry?.has(x.id)?'<p class="notice">本轮重新学习，请再次判断记忆状态。</p>':'')+(r.done.has(x.id)?'<p class="muted">这条已完成。</p>':r.mode==='new'?'<div class="feedback"><button class="primary" data-trail="complete">已学完</button></div>':'<p class="muted">这个表达还记得吗？</p><div class="feedback"><button class="primary" data-trail="remember">记得</button><button class="secondary" data-trail="fuzzy">有点模糊</button><button class="ghost" data-trail="forgot">不记得</button></div>')+
'<div class="readerProgress"><span>浏览 '+(r.index+1)+' / '+total+'</span><div class="progressbar"><i style="width:'+100*(r.index+1)/total+'%"></i></div><span>完成 '+done+' / '+total+'</span></div>'+
'<div class="readerNav"><button class="ghost" data-trail="prev" '+(r.index===0?'disabled':'')+'>← 上一个</button><button class="ghost" data-trail="next" '+(r.index===total-1?'disabled':'')+'>下一个 →</button></div>'+
'<p class="readerNote">翻页会保存位置。只有确认学习或选择记忆反馈，才会更新复习计划。</p></div></section>';
shell();
}
function resetReveal(r){r.translation=false;r.meaning=false}
function move(delta){if(!reading)return;stopAudio();reading.index=Math.max(0,Math.min(reading.ids.length-1,reading.index+delta));resetReveal(reading);rememberPosition();scenePage()}
function completeTrail(rating){
let r=reading,x=r&&getItem(r.ids[r.index]);if(!x||r.done.has(x.id))return;
r.retry=r.retry||new Set();
let old=db().log[x.id]||{},now=day(),level,days;
if(r.mode==='new'&&!old.first){level=1;days=1}
else{level=rating===0?0:rating===1?Math.max(1,old.level||0):Math.min(6,(old.level||0)+1);days=rating===0?0:rating===1?1:[0,1,2,4,7,16,30][level]}
db().log[x.id]={first:old.first||now,last:now,next:plus(days),level,attempts:(old.attempts||0)+1,history:[...(old.history||[]),{date:now,rating:rating??2}]};
if(r.mode==='review'&&rating===0&&!r.retry.has(x.id)){
// Revisit once after the other items. A second failure stays due today.
r.retry.add(x.id);
}else{r.done.add(x.id);r.retry.delete(x.id)}
save();stopAudio();resetReveal(r);
let remaining=r.ids.map((id,i)=>({id,i})).filter(z=>!r.done.has(z.id));
if(!remaining.length){db().bookmarks=db().bookmarks||{};delete db().bookmarks[r.mode];save();go('home');return}
let fresh=remaining.filter(z=>!r.retry.has(z.id)),pool=fresh.length?fresh:remaining;
let next=pool.find(z=>z.i>r.index)||pool[0];r.index=next.i;rememberPosition();scenePage();window.scrollTo(0,0);
}
function stopAudio(){audioGeneration++;playing=false;if('speechSynthesis' in window)speechSynthesis.cancel()}
function playDialogue(){if(playing){stopAudio();scenePage();return}
if(!reading)return;let x=getItem(reading.ids[reading.index]),v=preferred();
if(!('speechSynthesis' in window)||!v){alert('请先在设置中选择可用的英语声音。');return}
let lines=sourceLines(x).filter(line=>line.trim()),gen=++audioGeneration;playing=true;scenePage();
function next(i){if(gen!==audioGeneration)return;if(i>=lines.length){playing=false;scenePage();return}
let u=new SpeechSynthesisUtterance(lines[i]);u.voice=v;u.lang=v.lang;u.rate=Number(prefs.rate);
u.onend=()=>next(i+1);u.onerror=()=>{if(gen===audioGeneration){playing=false;scenePage()}};speechSynthesis.speak(u)}
next(0)}
function explain(){if(!reading)return;let x=getItem(reading.ids[reading.index]);stopAudio();scenePage();
modal('表达解释','<div class="panel"><h3>'+esc(x.word)+'</h3><p>'+esc(x.meaning)+'</p><p class="muted">'+esc(itemGroups(x))+'</p>'+(x.example?'<p class="englishLine">'+esc(x.example)+'</p>':'')+'</div>',()=>true,'关闭')}
document.addEventListener('click',e=>{let b=e.target.closest('[data-trail]');if(!b)return;let a=b.dataset.trail;
if(a==='new'||a==='review'){openReader(a);return}
if(a==='home'){go('home');return}
if(a==='list'){stopAudio();reading=null;originalGo('review');return}
if(!reading)return;
if(a==='prev')move(-1);if(a==='next')move(1);
if(a==='translate'){reading.translation=!reading.translation;scenePage()}
if(a==='meaning'){reading.meaning=!reading.meaning;scenePage()}
if(a==='audio')playDialogue();if(a==='explain')explain();
if(a==='complete')completeTrail(2);if(a==='remember')completeTrail(2);if(a==='fuzzy')completeTrail(1);if(a==='forgot')completeTrail(0);
});
render();
