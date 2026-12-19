"use strict";
const cases = [
 {title:"새벽 1시 12분",mode:"소음의 출처",brief:"임대 아파트 403호에서 민원이 들어왔다. “새벽 1시 12분만 되면 바로 위에서 의자 끄는 소리가 나요.” 오늘도 같은 시각, 관리실은 소리를 들었다.", map:[["5층","503호 · 공실","승강기"],["4층","403호 · 민원 접수","승강기"],["3층","303호 · 거주 중","승강기"],["1층","관리실 · 복도 센서","승강기"]],records:[
  ["call","민원 메모","403호","월요일과 화요일 새벽 1시 12분, 같은 긁히는 소리. 소리는 몇 초 뒤 끊겼다. 403호 주민은 천장 쪽에서 들었다고 말했다."],
  ["empty","입주 기록","503호","503호는 지난달부터 공실이다. 두 날 모두 사람이 들어간 기록이 없다. 다만 공실이라는 사실만으로는 소리가 난 곳을 특정할 수 없다."],
  ["lift","승강기 운행표","월·화","월요일과 화요일 01:12, 무인 점검 운행 중 승강기가 4층과 5층 사이를 지났다. 같은 구간을 지난 뒤에는 긁히는 소리가 끊겼다."],
  ["trial","관리실 확인 운행","수요일","점검 운행을 끈 수요일 01:12에는 소리가 없었다. 같은 날 01:20에 승강기를 따로 운행하자 4층과 5층 사이에서 같은 긁힘이 재현됐다. 관리실 직원은 승강기 통로 벽에서도 진동을 확인했다."],
  ["cart","미화 근무일지","1층","미화 카트는 00:35에 1층 창고로 들어왔다. 세 날 모두 새벽 1시 이후엔 움직이지 않았다."] ],
  fields:[["소리가 난 곳",["503호 방 안","4~5층 사이 승강기 통로","1층 미화 창고"]],["결정적인 기록",["503호가 공실이라는 기록","월·화 운행과 수요일 재현 기록","민원이 이틀 연속 들어온 기록"]]],
  key:[1,1],wrong:["들린 위치와 실제 소리가 난 곳은 다를 수 있어요. 한 장소에서 소리가 재현된 기록을 찾아보세요.","공실은 한 후보를 지울 뿐이에요. 소리가 멈췄다가 다시 난 조건을 확인해보세요."],
  hint:"같은 시각에 아무 소리도 나지 않은 날이 있어요. 그날 바뀐 게 뭘까요?",
  result:"503호에 연락할 일이 아니었다. 승강기가 4~5층 사이를 지날 때마다 긁힘이 재현됐다. 통로의 진동이 403호 천장 쪽으로 전달됐다. 관리실은 해당 구간을 지정해 설비 점검을 요청했다.",
  route:["4~5층 통로의 진동","403호 천장 쪽으로 전달","승강기 점검 접수"]},
 {title:"똑같은 이름의 상자",mode:"기록의 순서",brief:"302호 김도윤의 상자가 사라졌다. 무인 보관소에는 같은 이름이 적힌 상자가 두 개 있었다. 누가 가져갔는지 지목하기 전에 상자가 실제로 어디로 갔는지 찾아야 한다.",map:[["3층","302호 · 김도윤","수령 문의"],["6층","602호 · 김도윤","수령 완료"],["1층","공용 보관소 · A칸","파란 띠"],["지하","반송 선반","기사 인계"]],records:[
  ["label","최초 배송 기록","18:12","보관소 A칸에 김도윤 이름의 상자 2개가 도착했다. 302호 물건은 번호 814와 파란 띠. 602호 물건은 번호 481과 흰 띠."],
  ["pickup","보관소 수령 기록","18:24","602호 김도윤이 수령 번호 481을 확인하고 흰 띠 상자 하나를 가져갔다. 수령 직후 사진에서 파란 띠 상자는 A칸에 남아 있다."],
  ["return","관리실 인수표","18:33","보관소 청소 전 상자 정리. 번호 814, 파란 띠 상자를 A칸에서 지하 반송 선반으로 옮겼다. 인수표에는 ‘옮김’이라고만 기록됐다."],
  ["van","반송 기사 기록","18:40","기사에게 인계된 건 별도 신청 건 417 한 개다. 번호 814는 목록에 없다."],
  ["check","지하 선반 확인","18:46","지하 반송 선반 두 번째 칸에 번호 814를 재확인했다. 파란 띠가 있는 상자다."] ],
  fields:[["첫 위치 · 18:12",["지하 반송 선반","공용 보관소 A칸","602호 현관"]],["이동 기록 · 18:33",["602호가 흰 띠 상자를 수령","관리실이 파란 띠 상자를 이동","반송 기사가 파란 띠 상자를 인계"]],["마지막 확인 · 18:46",["공용 보관소 A칸","반송 차량","지하 반송 선반"]]],
  key:[1,1,2],wrong:["두 상자 중 번호 814가 처음 어디에 놓였는지 다시 확인해보세요.","602호가 가져간 건 481이에요. 814를 실제로 옮긴 기록을 찾아보세요.","기사가 가져간 번호와 마지막에 선반에서 확인한 번호가 달라요."],
  hint:"‘김도윤’은 한 사람을 가리키지 않아요. 파란 띠와 끝번호 814만 따라가 보세요.",
  result:"602호 주민이 가져간 건 자기 상자였다. 302호의 파란 띠 상자는 관리실이 지하 선반에 옮겼고 반송 차량에는 실리지 않았다. 관리실은 302호에 새 보관 위치를 안내했다.",
  route:["18:12 · 보관소 A칸","18:33 · 관리실이 이동","18:46 · 지하 선반에서 확인"]}
];
cases.push(...extraCases.map(buildCase));
const total=cases.length;
const root=document.querySelector("#view"), storeKey="not-upstairs-cases-v1";
let state={done:{},current:null};
try {const saved=JSON.parse(localStorage.getItem(storeKey)||"null"); if(saved && saved.done && typeof saved.done==="object"){ state={done:Object.fromEntries(cases.map((_,i)=>[i,saved.done[i]===true])),current:Number.isInteger(saved.current)&&saved.current>=0&&saved.current<total?saved.current:null}; }} catch{}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(state));}catch{}}
function focusMain(){root.focus({preventScroll:true});window.scrollTo(0,0);}
const building=`<svg viewBox="0 0 450 270" class="facade" role="img" aria-label="불 꺼진 아파트에 혼자 불이 켜진 관리실"><defs><pattern id="w" width="27" height="23" patternUnits="userSpaceOnUse"><rect x="4" y="4" width="11" height="9" rx="1" fill="#637968"/></pattern></defs><path fill="#131b17" d="M0 227h450v43H0z"/><circle cx="352" cy="62" r="24" fill="#e6bf78"/><path fill="#293a30" d="M51 112h50v115H51zm244-6h50v121h-50zm71 32h36v89h-36z"/><path fill="#0f1713" d="M112 56h178v171H112z"/><path fill="url(#w)" d="M125 69h145v119H125z"/><path fill="#f4cb83" d="M183 96h11v9h-11zm54 46h11v9h-11zm-53 65h32v20h-32z"/><path d="M58 227h343" stroke="#5d7060"/><path d="M93 230h214l20 30H70z" fill="#27362d"/><path d="M198 237v19" stroke="#8c805e" stroke-dasharray="4 7"/></svg>`;
function showHome(focus=true){
 const n=cases.filter((_,i)=>state.done[i]).length;
 const recent=n===total?0:state.current!==null&&!state.done[state.current]?state.current:cases.findIndex((_,i)=>!state.done[i]);
 root.innerHTML=`<section class="hero"><div><div class="meta">생활 추리 · 사건 ${n} / ${total} 해결</div><h1>윗집이<br>아니었다</h1><p>새벽마다 윗집에서 소리가 난다.<br>그런데 윗집은 비어 있다.</p><div class="actions"><button class="btn primary" type="button" data-case="${recent}">${n===total?"첫 사건 다시 보기":n===0&&state.current===null?"첫 사건 열기":"수사 이어하기"}</button></div></div>${building}</section><section aria-label="사건 목록"><div class="cases">${cases.map((c,i)=>`<button class="case" type="button" data-case="${i}"><span class="meta">사건 ${String(i+1).padStart(2,"0")} · ${state.done[i]?"해결":c.mode}</span><strong>${c.title}</strong><span class="muted">${i===0?"윗집에서 난 소리일까?":i===1?"이름은 같고, 번호는 다르다.":c.mode}</span></button>`).join("")}</div></section>`;
 root.querySelectorAll("[data-case]").forEach(b=>b.addEventListener("click",()=>showCase(Number(b.dataset.case))));
 if(focus)focusMain();
}
function firstMismatch(values,key){return key.findIndex((v,i)=>values[i]!==v);}
function introNoise(){
 root.innerHTML=`<section class="cold panel" aria-label="첫 사건 현장"><div class="meta">01:12 · 403호</div><h1>“또 윗집이네요.”</h1><p class="muted">윗집부터 확인해 볼까요?</p><div class="noise-building"><button type="button" class="noise-flat" id="peek" aria-expanded="false" aria-controls="peek-result"><span>5층 · 503호</span><strong>윗집 확인</strong></button><div class="noise-flat occupied"><span>4층 · 403호</span><strong>드르륵</strong></div></div><div id="peek-result" hidden><p class="reveal" role="status">503호는 오늘로 38일째 공실이다.</p><button class="btn primary" id="investigate">관리실 기록 열기</button></div><div class="actions"><button type="button" class="btn" id="back">사건 목록</button></div></section>`;
 const peek=root.querySelector("#peek");
 peek.onclick=()=>{root.querySelector("#peek-result").hidden=false;peek.setAttribute("aria-expanded","true");peek.querySelector("strong").textContent="공실 38일째";};
 root.querySelector("#investigate").onclick=()=>showCase(0,false,true);
 root.querySelector("#back").onclick=()=>showHome();
 focusMain();
}
function showCase(i, replay=false, entered=false){
 const c=cases[i]; if(!c)return;
 state.current=i;save();
 if(i===0&&!state.done[0]&&!entered){introNoise();return;}
 root.innerHTML=`<section class="intro"><div class="actions"><button type="button" class="btn" id="back">사건 목록</button><span class="meta">사건 ${String(i+1).padStart(2,"0")} · ${c.mode}</span></div><h1>${c.title}</h1><p>${c.brief}</p></section><div class="desk"><section class="panel" aria-label="현장 상황"><h2>건물 단면도</h2><div class="scene">${c.map.map(r=>`<div class="floor"><b>${r[0]}</b><span>${r[1]}</span><span>${r[2]}</span></div>`).join("")}</div><details class="assist"><summary>막혔을 때만 힌트 보기</summary><p>${c.hint}</p></details></section><section class="panel" aria-label="확인할 기록"><h2>관리실 기록</h2><div class="stack">${c.records.map(([id,t,time,body])=>`<section><button type="button" class="record" aria-expanded="false" aria-controls="note-${id}"><span>${t}</span><span class="tag">${time}</span></button><div id="note-${id}" class="detail" hidden><p class="note">${body}</p></div></section>`).join("")}</div></section></div><section id="report" class="panel debrief"></section>`;
 root.querySelector("#back").onclick=()=>showHome();
 root.querySelectorAll(".record").forEach(b=>b.onclick=()=>{const d=document.getElementById(b.getAttribute("aria-controls"));d.hidden=!d.hidden;b.setAttribute("aria-expanded",String(!d.hidden));});
 if(state.done[i]&&!replay)result(i,false);else report(i);
 focusMain();
}
function report(i){
 const c=cases[i],area=root.querySelector("#report");
 area.innerHTML=`<h2>민원 답변 작성</h2><p class="muted">${i===0?"소리의 출처와 이를 입증하는 기록을 고르세요.":i===1?"파란 띠 상자의 실제 이동을 시간순으로 기록하세요.":"기록을 읽고 다음 근무자에게 정확한 답을 남기세요."}</p><form><div class="report">${c.fields.map(([label,opts],j)=>`<label class="field">${label}<select name="clue${j}" required><option value="">선택하세요</option>${opts.map((o,k)=>`<option value="${k}">${o}</option>`).join("")}</select></label>`).join("")}</div><div class="actions"><button class="btn primary" type="submit">답변 제출</button></div><p class="feedback" role="status"></p></form>`;
 const f=area.querySelector("form"), feedback=area.querySelector(".feedback");
 f.addEventListener("change",()=>{feedback.textContent="";});
 f.onsubmit=(e)=>{e.preventDefault(); const answer=[...f.querySelectorAll("select")].map(x=>x.value===""?-1:Number(x.value));const bad=firstMismatch(answer,c.key);
 if(bad!==-1){feedback.textContent=c.wrong[bad];return;}state.done[i]=true;save();result(i,true);};
}
function result(i,moveFocus){
 const c=cases[i],p=root.querySelector("#report");p.classList.add("solved");
 p.innerHTML=`<h2 id="verdict" tabindex="-1"><strong>사건 해결</strong> · ${c.title}</h2><p>${c.result}</p>${i===total-1?`<p class="muted">기록철에 남은 미해결 사건: ${total-cases.filter((_,j)=>state.done[j]).length}건</p>`:""}<div class="route" aria-label="사건 정리">${c.route.map(x=>`<span>${x}</span>`).join("")}</div><div class="actions"><button class="btn primary" type="button" id="next">${i<total-1?"다음 사건 열기":"사건 목록으로"}</button><button class="btn" type="button" id="replay">이 사건 다시 풀기</button></div>`;
 p.querySelector("#next").onclick=()=>i<total-1?showCase(i+1):showHome();
 p.querySelector("#replay").onclick=()=>showCase(i,true);
 if(moveFocus)p.querySelector("#verdict").focus();
}
document.getElementById("home").onclick=()=>showHome();
showHome(false);
