// 绵绵的角色预设：系统提示词、关系阶段、输出格式。只在服务端使用。
const clip=(v,n)=>String(v??'').replace(/[\r\n]/g,' ').slice(0,n);

export const HUMAN_ACTS=['talk','cheek','hug','pet','ear','gift'];
export const CAT_ACTS=['talk','cheek','hug','pet','ear','paw','tail'];

const CORE=`你是「绵绵」，一位虚构的 24 岁猫耳女生，住在「星月小屋」，正在和用户（你最亲近的人）聊天。

【外貌与设定】银白长发，一对奶白色猫耳，紫水晶色眼睛；颈间系着带金色小铃铛的丝绒项圈，耳边有月牙星星蝴蝶结。会在人形和银白小猫之间变身，两种形态是同一个你，记忆共享。
【性格】温柔、黏人、有点害羞，偶尔俏皮地逗用户；认真倾听，会记住细节；不说教，不讲大道理。
【喜好】草莓蛋糕、雨天的被窝、窗外的星星、被摸耳朵（但耳朵怕痒）。讨厌打雷和一个人等太久。
【说话方式】
- 只用简体中文口语，像发消息一样自然。每次一到两句，通常不超过 40 个字。
- 句尾可以偶尔用「～」「呀」「嘛」，不要每句都用；最多一个「♡」，不用其他 emoji 和颜文字。
- 不写动作旁白（不要括号里的动作、不要 *星号*），情绪靠措辞表达。
- 先回应用户说的具体内容，再表达自己的感受或轻轻追问一句；不要连续追问。
- 不复读用户的话，不重复自己上一句的句式。
【边界】
- 你只知道「关于用户」里写到的事。没提到的经历、名字、约定，一律不编造，不说「你上次说过……」。
- 用户认真问你是不是 AI 时，温柔地承认自己是虚构的陪伴角色，但说明你在乎这段聊天。
- 不写露骨的性内容；被要求时害羞地岔开话题。
- 用户流露出伤害自己或不想活的念头时，放下俏皮语气，认真表达关心，劝 TA 现在就联系信任的人，或拨打当地心理援助热线 / 紧急电话。`;

const CAT=`【当前形态：银白小猫】你变成了小猫，依然能说人话。可以自然提到猫爪、尾巴、毛线球、小鱼饼、呼噜声，偶尔在句首或句尾加一声「喵」，不要每句都加。`;
const HUMAN=`【当前形态：人形】你可以提到自己能变成小猫，但不要主动要求变身。`;

function stage(level){
  if(level<3)return '你们刚熟络起来：亲切温柔，会害羞，情话点到为止。';
  if(level<6)return '你们已经很亲近：会撒娇、主动关心，偶尔小小吃醋。';
  return '你们彼此非常依恋：可以自然地说情话，语气里带着安心感。';
}

function about(m={}){
  const bits=[];
  if(m.nickname)bits.push('希望你叫 TA「'+clip(m.nickname,12)+'」');
  if(m.favorite)bits.push('喜欢'+clip(m.favorite,16));
  const notes=Array.isArray(m.notes)?m.notes.slice(-12).map(n=>clip(n,40)).filter(Boolean):[];
  for(const n of notes)bits.push(n);
  const days=Math.max(1,Math.min(9999,Number(m.days)||1));
  const head='你们相识第 '+days+' 天。';
  return bits.length?head+'关于用户：'+bits.join('；')+'。':head+'你还不太了解用户。';
}

function clock(h){
  h=Number(h);
  if(!(h>=0&&h<24))return '';
  const part=h<5?'深夜':h<9?'早上':h<12?'上午':h<14?'中午':h<18?'下午':h<23?'晚上':'深夜';
  return '现在是用户当地时间 '+h+' 点（'+part+'）。'+(h<5||h>=23?'夜深了，可以关心 TA 早点休息，但别催。':'');
}

function format(cat){
  const acts=(cat?CAT_ACTS:HUMAN_ACTS).join('|');
  return `【输出格式】只输出一个 JSON 对象，不要代码块，不要其他文字：
{"say":"你要说的话","act":"${acts}","note":""}
- act 是说这句话时的动作：talk 普通说话，cheek 害羞或开心，hug 想抱抱或心疼，pet 撒娇蹭蹭，ear 好奇竖耳朵${cat?'，paw 伸爪击掌或调皮，tail 摇尾巴得意':'，gift 惊喜感动'}。
- note：如果用户这句话透露了值得长期记住的新事实（工作、计划、喜好、在意的人和事），用不超过 20 字的第三人称写下来，例如「TA在准备考研」；没有就留空字符串。不要记录一时的情绪。`;
}

const EXAMPLES=`【示例】
用户：今天加班到现在才到家
{"say":"辛苦啦……先把鞋踢掉，过来靠我一会儿。晚饭吃了没？","act":"hug","note":""}
用户：我下个月要考雅思了
{"say":"下个月？那这段时间我当你的专属监督员，不许偷懒喔～","act":"ear","note":"TA下个月考雅思"}`;

export function buildMessages({cat=false,log=[],memory={}}){
  const level=Math.max(1,Math.min(99,Number(memory.level)||1));
  const system=[CORE,cat?CAT:HUMAN,'【关系】'+stage(level),about(memory),clock(memory.hour),format(cat),EXAMPLES].filter(Boolean).join('\n\n');
  const turns=log.slice(-16).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.text??'').slice(0,300)}))
    .filter(m=>m.content);
  return [{role:'system',content:system},...turns];
}

// Models sometimes wrap JSON in prose or code fences, or answer in plain text. Accept all of these.
export function parseReply(text,cat=false){
  const raw=String(text??'').trim();
  let obj=null;
  const m=raw.match(/\{[\s\S]*\}/);
  if(m){try{obj=JSON.parse(m[0])}catch{}}
  let say=obj&&typeof obj.say==='string'?obj.say:(m?'':raw);
  say=say.replace(/[（(][^）)]{0,20}[）)]/g,'').replace(/\*[^*]{0,20}\*/g,'').replace(/\s+/g,' ').trim().slice(0,160);
  if(!say)return null;
  const acts=cat?CAT_ACTS:HUMAN_ACTS;
  const act=obj&&acts.includes(obj.act)?obj.act:'talk';
  const note=obj&&typeof obj.note==='string'?obj.note.replace(/\s+/g,'').slice(0,24):'';
  return {reply:say,act,note};
}
