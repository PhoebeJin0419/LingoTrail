'use strict';
function saveStatus(message,failed=false){
let el=$('saveStatus');if(el){el.textContent=message;el.className='saveStatus'+(failed?' saveFailed':'')}
}
save=function(){
try{localStorage.setItem(storageKey,JSON.stringify(state));saveStatus('● 已自动保存')}
catch{saveStatus('保存失败，请导出备份',true);alert('保存失败，请在设置中导出备份。')}
};
let migratedSpace=false;
for(let p of [state.a,state.b])if(migrateTaxonomy(p))migratedSpace=true;
if(migratedSpace)save();else saveStatus('● 本地学习空间');
function resetLearning(){
if(!confirm('清除所有首次学习、复习和测评记录？单词、原句、收藏夹及使用场景会保留。'))return;
db().log={};for(let t of db().trash||[])t.log=null;db().tests=[];delete db().testDraft;delete db().bookmarks;
save();go('settings')
}
document.addEventListener('click',e=>{
let b=e.target.closest('[data-workspace]');if(b?.dataset.workspace==='reset')resetLearning()
});
const migrateBeforeScenes=migrate;
migrate=function(raw){let s=migrateBeforeScenes(raw);for(let p of [s.a,s.b])migrateTaxonomy(p);return s};
render();
