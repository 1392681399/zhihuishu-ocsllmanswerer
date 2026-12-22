// ==UserScript==
// @name         智慧树 · OCSLLMAnswerer 连续答题
// @namespace    local.ocsllm.zhihuishu
// @version      1.0.0
// @homepageURL  https://github.com/1392681399/zhihuishu-ocsllmanswerer
// @downloadURL  https://raw.githubusercontent.com/1392681399/zhihuishu-ocsllmanswerer/main/zhihuishu-ocs.user.js
// @updateURL    https://raw.githubusercontent.com/1392681399/zhihuishu-ocsllmanswerer/main/zhihuishu-ocs.user.js
// @description  单选、多选、判断，按题提交并继续下一题
// @match        https://*.zhihuishu.com/*
// @match        http://*.zhihuishu.com/*
// @grant        GM_xmlhttpRequest
// @connect      localhost
// @connect      127.0.0.1
// @run-at       document-idle
// ==/UserScript==
(() => {
  'use strict';
  const base = 'http://localhost:5000';
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const clean = s => s.normalize('NFKC').replace(/\s+/g,' ').trim();
  const read = el => clean(el.innerText || el.textContent || '');
  const visible = el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  const find = (root, css) => [...root.querySelectorAll(css)].filter(visible);
  const fail = msg => { throw new Error(msg); };
  const letter = i => String.fromCharCode(65+i);
  const truth = s => /^(对|正确|是|√|✓|true|正确的)$/i.test(s) ? '对' :
    /^(错|错误|否|×|✗|false|错误的|不正确|x)$/i.test(s) ? '错' : '';
  let pending;
  function request(body) {
    return new Promise((resolve,reject) => {
      const error = msg => reject(new Error(msg));
      pending = GM_xmlhttpRequest({
        method: body ? 'POST' : 'GET', url: base + (body ? '/search' : '/'),
        anonymous:true, timeout: body ? 90000 : 5000,
        headers:{'Content-Type':'application/json'}, data: body && JSON.stringify(body),
        onload(r) {
          try {
            const data = JSON.parse(r.responseText);
            if (r.status !== 200 || data.code !== 1) return error(data.msg || '服务返回异常 '+r.status);
            resolve(data);
          } catch { error('服务返回的内容不是 JSON'); }
        },
        onerror:()=>error('连接失败，请检查本地服务及油猴权限'),
        ontimeout:()=>error('请求超时'), onabort:()=>error('已停止')
      });
    });
  }
  function decode(answer,q) {
    const a = clean(String(answer ?? '')).replace(/^(正确)?答案\s*[:为]\s*/,'');
    const exact = s => q.values.reduce((arr,v,i)=> (v===s ? [...arr,i] : arr),[]);
    const parts = exact(a).length ? [a] : q.type==='multiple' && /^[A-Z]{2,}$/.test(a) ?
      [...a] : a.split(/[#、,;|]+|\s+(?=[A-Z](?:\s|$))/).map(s=>s.trim());
    const indexes = parts.map(s=>{
      if (!s) fail('空答案');
      const matches = exact(s);
      const label = s.match(/^([A-Za-z])(?:[.、:) ]+(.+))?$/);
      if (label) {
        const i = label[1].toUpperCase().charCodeAt(0)-65;
        if (i<q.values.length && (!label[2] || label[2]===q.values[i])) {
          if(matches.some(j=>j!==i)) fail('字母与选项内容冲突');
          return i;
        }
      }
      if(matches.length===1) return matches[0];
      if(q.type==='judgement' && truth(s)) {
        const i=q.values.findIndex(v=>truth(v)===truth(s));
        if(i>=0) return i;
      }
      fail('无法唯一匹配答案 '+s);
    });
    if(new Set(indexes).size!==indexes.length || (q.type!=='multiple' && indexes.length!==1))
      fail('答案数量异常');
    return indexes;
  }
  const host=document.createElement('div');
  host.style.cssText='position:fixed;right:14px;top:16%;z-index:2147483647';
  const ui=host.attachShadow({mode:'closed'});
  ui.innerHTML=`<style>
    section{font:14px/1.55 system-ui;color:#17334a;background:#fff;border:1px solid #cadce6;
      width:262px;padding:14px;border-radius:14px;box-shadow:0 6px 28px #122b4326}
    header{display:flex;align-items:center;justify-content:space-between;font-weight:700}
    button{cursor:pointer;border:0;padding:6px 10px;border-radius:7px;background:#e8f1f5;color:#17465a;font:inherit}
    #start{background:#006859;color:white} #stop{color:#a72830;background:#ffeded}
    p{margin:9px 0;overflow-wrap:anywhere;max-height:140px;overflow:auto;white-space:pre-wrap}
    small{color:#526f7c} label{display:block;margin:8px 0} button:disabled{opacity:.5}
    </style><section><header>智慧树 · 本地答题<button id="fold">收起</button></header>
    <main><small>OCSLLMAnswerer · localhost:5000</small>
    <p id="status">打开题目后，先预览识别结果喵</p>
    <p id="detail"></p>
    <button id="check">检测连接</button> <button id="preview">预览本题</button>
    <label><input type="checkbox" id="submit" checked>点击本题提交 / 确定</label>
    <button id="start">连续答题</button> <button id="once">仅选本题</button> <button id="stop">停止</button>
    </main></section>`;
  const $=id=>ui.getElementById(id);
  const status=s=>$('status').textContent=s+'喵';
  $('fold').onclick=()=>{
    const m=ui.querySelector('main');
    m.hidden=!m.hidden;
    $('fold').textContent=m.hidden?'展开':'收起';
  };
  // 每行依次为题目容器、题干、选项、题型。
  const layouts=[
    ['#playTopic-dialog','.topic-title,.topicTitle,.topic-name,.topic > .title,.topic > p','ul .topic-item','.topic-type'],
    ['.examPaper_subject','.subject_describe > div,.smallStem_describe > div:nth-child(2)','.subject_node .nodeLab','.subject_type'],
    ['.questionContent','.questionName .centent-pre','.radio-view li.clearfix,.checkbox-views label.el-checkbox','.letterSortNum'],
    ['div:has(> .questionContent)','.questionContent','.optionUl label','.questionTit'],
    ['.question-area-content','.flex-1 .text-mainText.font-medium','label.user-select.group','div.flex.items-center[class*="mb-"]'],
    ['.exam-item','.quest-title','label','.quest-type'],
    ['.q_main','.question-topic','label','.question_score'],
    ['.question-item','.qeustion-content .markdown-latex-container,.question-title,.question-stem','.option-item','.title-box,.question-type'],
    ['.question-box,.questionBox,.question-container,.question-detail','.question-title,.question-stem,.questionTitle,.stem','.option-item,.optionUl label,label.el-radio,label.el-checkbox','.question-type,.questionTit']
  ];
  function current(){
    for(const [scope,titleSel,optSel,typeSel] of layouts){
      const items=[];
      for(const root of find(document,scope)){
        const heads=find(root,titleSel), nodes=find(root,optSel);
        if(!heads.length || nodes.length<2) continue;
        const title=heads.map(read).filter(Boolean).join(' ');
        const values=nodes.map((n,i)=>{
          const s=read(n);
          return s.replace(new RegExp('^'+letter(i)+'(?:[.、:)]\\s*|\\s+)'),'').trim();
        });
        if(!title || values.some(v=>!v) || nodes.length>26 || [...heads,...nodes].some(n=>n.querySelector('img,canvas')))
          fail('题目含图片或文字不完整，请手动处理');
        const hint=find(root,typeSel).map(read).join(' ')+' '+title.slice(0,14);
        const judge=values.length===2 && values.map(truth).sort().join('')===['对','错'].sort().join('');
        const type=/多选|多项选择/.test(hint)?'multiple':/判断/.test(hint)?'judgement':
          /单选|单项选择/.test(hint)?'single':judge?'judgement':
          root.querySelector('input[type=checkbox],.el-checkbox,.checkbox-views')?'multiple':
          root.querySelector('input[type=radio],.el-radio,.radio-view,.radio')?'single':'';
        if(!type) fail('无法识别题型');
        const options=values.map((v,i)=>letter(i)+'. '+v).join('\n');
        const body={title,options,type};
        items.push({root,nodes,values,type,body,key:JSON.stringify(body)});
      }
      if(items.length>1) fail('检测到多道可见题目，请切到逐题模式');
      if(items.length) return items[0];
    }
    return null;
  }
  function selected(n){
    const input=n.querySelector('input[type=radio],input[type=checkbox]');
    const sel='.is-checked,.checkedIcon,.bg-mainBg,.selected,.checked,.active,[aria-checked=true]';
    return !!(input?.checked || n.matches(sel) || n.querySelector(sel));
  }
  const disabled=n=>n.matches(':disabled,.is-disabled,.disabled,[aria-disabled=true]') || getComputedStyle(n).pointerEvents==='none';
  function button(q,next){
    const selector='button,a,[role=button],.btn,.next-topic,.Topicswitchingbtn,.check_btn,.submit-btn,.next-btn,input[type=button],span,div';
    const candidates=[];
    for(const n of find(document,selector)){
      const t=(n.value || read(n)).replace(/\s/g,'');
      if(!t || /交卷|试卷|整卷|考试|作业|全部|结束|完成练习|最后一题/.test(t)) continue;
      if(n.closest('label,.option-item,.nodeLab,.el-message-box,[role=alertdialog]')) continue;
      const local=q.root.contains(n) || !!n.closest('#playTopic-dialog,.switch-btn-box,.question-footer,.question-actions,.topic-footer');
      const ok=next ? /^(下一题|下题|下一小题|下一道题)[>›»→]?$/.test(t) :
        /^(提交本题|提交答案|确认答案|提交并进入下一题|提交并下一题)$/.test(t) ||
        (local && /^(提交|确定|确认)$/.test(t));
      if(!ok) continue;
      const target=n.closest('button,a,[role=button],.btn,.next-topic,.Topicswitchingbtn,.check_btn,.submit-btn,.next-btn') || n;
      if((target.value || read(target)).replace(/\s/g,'')!==t) continue;
      if(!candidates.includes(target)) candidates.push(target);
    }
    const unique=candidates.filter(n=>!candidates.some(m=>m!==n && n.contains(m)));
    if(unique.length>1) fail('有多个同名按钮，请手动操作');
    return unique[0];
  }
  let epoch=0;
  function busy(v){
    for(const id of ['start','once','preview','check','submit']) $(id).disabled=v;
    $('stop').disabled=!v;
  }
  $('stop').onclick=()=>{
    epoch++; pending?.abort?.(); busy(false); status('已停止');
  };
  async function run(mode){
    const id=++epoch, seen=new Set();
    const guard=()=>{if(epoch!==id) fail('已停止');};
    const pause=async ms=>{await sleep(ms);guard();};
    busy(true);
    try{
      if(mode==='check'){
        status('连接中');
        await request(); guard(); status('本地服务连接成功'); return;
      }
      while(true){
        guard();
        const q=current();
        if(!q) fail('未识别到题目，请打开逐题答题页');
        if(seen.has(q.key)) fail('题目重复，已停止');
        const same=()=>{
          guard();
          const fresh=current();
          if(fresh?.key!==q.key) fail('题目已变化，停止操作');
          return fresh;
        };
        $('detail').textContent=q.body.title+'\n'+q.body.options;
        const info=({single:'单选',multiple:'多选',judgement:'判断'})[q.type];
        if(mode==='preview'){status('已识别'+info+'题');return;}
        await pause(450); same();
        status('第 '+(seen.size+1)+' 题 · '+info+' · 请求中');
        const res=await request(q.body);
        same();
        const wanted=decode(res.answer,q);
        $('detail').textContent+='\n答案 '+res.answer+'\n'+(res.analysis||'');
        status('正在选择 '+wanted.map(letter).join('、'));
        const order=q.type==='multiple' ? [...q.nodes.keys()].filter(i=>!wanted.includes(i)).concat(wanted) : wanted;
        for(const i of order){
          const n=same().nodes[i];
          if(selected(n)===wanted.includes(i)) continue;
          if(disabled(n)) fail('选项不可点击');
          (n.querySelector('.radio-view i.iconfont,.el-checkbox__input') || n).click();
          await pause(320);
        }
        await pause(350);
        const fresh=same();
        if(!fresh.nodes.every((n,i)=>selected(n)===wanted.includes(i))) fail('选中状态未通过核对，请手动检查');
        if(mode==='once'){status('已选择，未提交');return;}
        seen.add(q.key);
        let sent=false,advanced=false;
        if($('submit').checked){
          const b=button(fresh,false);
          if(b){
            if(disabled(b)) fail('提交按钮不可用');
            advanced=/下一题/.test(read(b));
            b.click(); sent=true; status('已点击本题提交，等待页面更新');
            await pause(1400);
          }
        }
        const end=Date.now()+12000;
        let changed=false;
        while(Date.now()<end){
          await pause(250);
          const now=current();
          if(!now) continue;
          if(now.key!==q.key){
            await pause(650);
            if(current()?.key===now.key){changed=true;break;}
            continue;
          }
          if(!advanced){
            const b=button(now,true);
            if(b && !disabled(b)){
              if(!sent && !now.nodes.every((n,i)=>selected(n)===wanted.includes(i))) fail('选项状态改变');
              b.click(); advanced=true; status('已点击下一题，等待切题');
            }
          }
        }
        if(!changed) fail('已处理 '+seen.size+' 题，未检测到新题，请检查末题或提交状态');
      }
    }catch(e){if(epoch===id) status(e.message);}
    finally{if(epoch===id){pending=null;busy(false);}}
  }
  for(const id of ['preview','once','start','check']) $(id).onclick=()=>run(id);
  busy(false);
  if(window===window.top) document.body.append(host);
  else {
    const timer=setInterval(()=>{
      if(layouts.some(([s])=>document.querySelector(s))){
        clearInterval(timer); document.body.append(host);
      }
    },1200);
  }
})();
