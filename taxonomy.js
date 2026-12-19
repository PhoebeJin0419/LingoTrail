'use strict';
const SCENE_GROUPS=[
{id:'g-opinion',name:'表达观点',children:[['agree','赞同与共鸣'],['disagree','不同意见'],['evaluate','评价与判断']]},
{id:'g-describe',name:'描述事物',children:[['features','外观与特点'],['sensory','味道与感受'],['place','地点与氛围'],['change','变化与状态']]},
{id:'g-emotion',name:'表达情绪',children:[['positive','开心与惊喜'],['negative','担忧与失落'],['reaction','感受与反应']]},
{id:'g-people',name:'描述人与关系',children:[['personality','性格与身份'],['support','关心与支持'],['social','人际相处']]},
{id:'g-life',name:'日常生活',children:[['routine','习惯与安排'],['food','饮食与点餐'],['shopping','购物与价格'],['travel','出行与办事']]},
{id:'g-work',name:'工作与学习',children:[['collaborate','沟通与协作'],['explain','解释与反馈'],['progress','计划与进展']]},
{id:'g-think',name:'思考与选择',children:[['ideas','想法与发现'],['compare','比较与选择'],['doubt','疑问与推测'],['degree','数量与程度']]},
{id:'g-story',name:'讲述经历',children:[['events','讲述事件'],['memories','回忆与感想'],['actions','动作与过程']]}
].map(g=>({...g,children:g.children.map(([id,name])=>({id:g.id+'-'+id,name}))}));
function publicGroups(){return JSON.parse(JSON.stringify(SCENE_GROUPS))}

const LEGACY_GROUPS=[{"id":"c0","name":"表达观点与回应分歧","children":[{"id":"c0-0","name":"赞同与共鸣"},{"id":"c0-1","name":"协调与针锋相对"},{"id":"c0-2","name":"开放、质疑与认真对待"},{"id":"c0-3","name":"评价变化与反差"}]},{"id":"c1","name":"描述人和相处方式","children":[{"id":"c1-0","name":"性格与真实感"},{"id":"c1-1","name":"困难与支持"},{"id":"c1-2","name":"身体动作与行动能力"},{"id":"c1-3","name":"社会身份"}]},{"id":"c2","name":"出行、排队与办手续","children":[{"id":"c2-0","name":"谈旅程与乘车"},{"id":"c2-1","name":"车票与费用"},{"id":"c2-2","name":"赶时间与排队"},{"id":"c2-3","name":"安全提醒与充值"}]},{"id":"c3","name":"购物、交易与个人财务","children":[{"id":"c3-0","name":"询价与议价"},{"id":"c3-1","name":"市集与卖家"},{"id":"c3-2","name":"消费、收入与财务目标"}]},{"id":"c4","name":"描述食物与点餐","children":[{"id":"c4-0","name":"餐食与食材"},{"id":"c4-1","name":"制作方式与质地"},{"id":"c4-2","name":"初次用餐与菜单"},{"id":"c4-3","name":"摆盘、香气与口味"}]},{"id":"c5","name":"描述地点与公共空间","children":[{"id":"c5-0","name":"建筑状况与拆除"},{"id":"c5-1","name":"风格、氛围与人气"}]},{"id":"c6","name":"生活节奏、动作与想法","children":[{"id":"c6-0","name":"休息与日常习惯"},{"id":"c6-1","name":"动作与选择"},{"id":"c6-2","name":"想法浮现与信息获取"},{"id":"c6-3","name":"数量与程度"},{"id":"c6-4","name":"全力以赴"}]}];
const LEGACY_SCENES={"c0":"g-opinion","c0-0":"g-opinion-agree","c0-1":"g-opinion-disagree","c0-2":"g-think-doubt","c0-3":"g-opinion-evaluate","c1":"g-people","c1-0":"g-people-personality","c1-1":"g-people-support","c1-2":"g-story-actions","c1-3":"g-people-personality","c2":"g-life","c2-0":"g-life-travel","c2-1":"g-life-travel","c2-2":"g-life-routine","c2-3":"g-life-travel","c3":"g-life","c3-0":"g-life-shopping","c3-1":"g-life-shopping","c3-2":"g-think-compare","c4":"g-describe","c4-0":"g-life-food","c4-1":"g-describe-sensory","c4-2":"g-life-food","c4-3":"g-describe-sensory","c5":"g-describe","c5-0":"g-describe-change","c5-1":"g-describe-place","c6":"g-story","c6-0":"g-life-routine","c6-1":"g-story-actions","c6-2":"g-think-ideas","c6-3":"g-think-degree","c6-4":"g-story-actions"};
function migrateTaxonomy(p){
if(p.taxonomyVersion===1)return false;
p.groups=p.groups||[];
let migrated=p.groups.filter(g=>{let old=LEGACY_GROUPS.find(o=>o.id===g.id&&o.name===g.name);return old&&g.children?.length===old.children.length&&g.children.every(c=>old.children.some(v=>v.id===c.id&&v.name===c.name))});
let ids=new Set(migrated.flatMap(g=>[g.id,...g.children.map(c=>c.id)]));
for(let x of p.items){
let cats=x.categories||[],out=[];
for(let id of cats){
if(!ids.has(id)){out.push(id);continue}
let g=migrated.find(g=>g.id===id);
if(g&&g.children.some(c=>cats.includes(c.id)&&ids.has(c.id)))continue;
let mapped=LEGACY_SCENES[id];if(mapped){out.push(mapped);out.push(mapped.split('-').slice(0,2).join('-'))}
}
x.categories=[...new Set(out)]
}
p.groups=p.groups.filter(g=>!migrated.includes(g));
for(let g of publicGroups())if(!p.groups.some(v=>v.id===g.id))p.groups.push(g);
p.taxonomyVersion=1;return true
}
