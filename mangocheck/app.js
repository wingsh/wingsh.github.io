!function(){"use strict";var t={name:"필리핀",visaFreeDays:30,arrivalForm:"eTravel",arrivalFormLeadDays:3,wegAge:15},e=t.visaFreeDays,a=function(t){return document.getElementById(t)},n=a("entry"),r=a("exit"),i=a("birth"),l="both";function o(t){if(!t)return null;var e=new Date(t+"T12:00:00");return isNaN(e.getTime())?null:e}function c(t){var e=function(t){return(t<10?"0":"")+t};return t.getFullYear()+"-"+e(t.getMonth()+1)+"-"+e(t.getDate())}function s(t,e){var a=new Date(t.getTime());return a.setDate(a.getDate()+e),a}function u(t,e){return Math.round((e.getTime()-t.getTime())/864e5)}var d=["일","월","화","수","목","금","토"];function v(t){return t.getMonth()+1+"월 "+t.getDate()+"일 ("+d[t.getDay()]+")"}function g(t){return t.getFullYear()+"년 "+v(t)}function h(t,e){var a=e.getFullYear()-t.getFullYear(),n=e.getMonth()-t.getMonth();return(n<0||0===n&&e.getDate()<t.getDate())&&a--,a}var p=null;function f(t){var e=a("toast");e.textContent=t,e.classList.add("show"),clearTimeout(p),p=setTimeout(function(){e.classList.remove("show")},2600)}var y=a("birthTrigger"),m=a("birthCal"),b=null;function x(){var t=o(i.value),e=a("birthDisplayMain"),r=a("birthDisplaySub"),l=a("birthAgePill");if(!t)return e.textContent="날짜를 골라주세요",r.textContent="달력에서 생일을 선택해요",void(l.textContent="");e.textContent=t.getFullYear()+"년 "+(t.getMonth()+1)+"월 "+t.getDate()+"일";var c=o(n.value),s=c?h(t,c):null;null!==s&&s<0&&(s=null),r.textContent=d[t.getDay()]+"요일에 태어났어요"+(null!==s?" · 입국일 기준 만 "+s+"세":""),l.textContent=null!==s?"만 "+s+"세 🎈":"",b||(b={y:t.getFullYear(),m:t.getMonth()})}function k(){var t=null,e=document.activeElement;if(e&&e.classList&&e.classList.contains("cal-day")&&(t=e.getAttribute("data-date")),!b){var n=o(i.value)||new Date;b={y:n.getFullYear(),m:n.getMonth()}}a("calTitle").textContent=b.y+"년 "+(b.m+1)+"월";for(var r=a("calYear"),l=(new Date).getFullYear(),u=Math.max(l,b.y),d=Math.min(l-20,b.y),v="",g=u;g>=d;g--)v+='<option value="'+g+'">'+g+"년</option>";r.innerHTML=v,r.value=String(b.y),a("calMonth").value=String(b.m);for(var h=new Date(b.y,b.m,1),p=h.getDay(),f=s(h,-p),y=o(i.value),m=c(new Date),M="",w=0;w<42;w++){var A=s(f,w),C=c(A),E="cal-day";A.getMonth()!==b.m&&(E+=" is-other"),0===A.getDay()&&(E+=" is-sun"),6===A.getDay()&&(E+=" is-sat"),y&&C===c(y)&&(E+=" is-selected"),C===m&&(E+=" is-today"),M+='<button type="button" class="'+E+'" data-date="'+C+'" aria-label="'+A.getFullYear()+"년 "+(A.getMonth()+1)+"월 "+A.getDate()+'일">'+A.getDate()+"</button>"}if(a("calGrid").innerHTML=M,Array.prototype.forEach.call(a("calGrid").querySelectorAll(".cal-day"),function(t){t.addEventListener("click",function(){i.value=t.getAttribute("data-date");var e=o(i.value);e&&(b={y:e.getFullYear(),m:e.getMonth()}),x(),k(),G()})}),t){var D=a("calGrid").querySelector('.cal-day[data-date="'+t+'"]');D&&D.focus()}}function M(t){m.hidden=!t,y.setAttribute("aria-expanded",t?"true":"false"),a("birthChev").textContent=t?"닫기":"달력 열기",t&&k()}y&&(y.addEventListener("click",function(){M(m.hidden)}),a("calPrev").addEventListener("click",function(){b.m--,b.m<0&&(b.m=11,b.y--),k()}),a("calNext").addEventListener("click",function(){b.m++,b.m>11&&(b.m=0,b.y++),k()}),a("calYear").addEventListener("change",function(){b.y=parseInt(this.value,10),k()}),a("calMonth").addEventListener("change",function(){b.m=parseInt(this.value,10),k()}),a("calDone").addEventListener("click",function(){M(!1),y.focus()}),a("calToday").addEventListener("click",function(){var t=new Date;b={y:t.getFullYear(),m:t.getMonth()},k()}),document.addEventListener("click",function(t){t.target.isConnected&&(m.hidden||a("birthCard").contains(t.target)||M(!1))}));var w={entry:null,exit:null},A={entry:{input:n,trigger:a("entryTrigger"),cal:a("entryCal"),main:a("entryDisplayMain"),sub:a("entryDisplaySub"),chev:a("entryChev"),field:a("entryField"),subText:"입국하는 날"},exit:{input:r,trigger:a("exitTrigger"),cal:a("exitCal"),main:a("exitDisplayMain"),sub:a("exitDisplaySub"),chev:a("exitChev"),field:a("exitField"),subText:"출국하는 날"}};function C(){["entry","exit"].forEach(function(t){var e=A[t],a=o(e.input.value);if(!a)return e.main.textContent="날짜 고르기",void(e.sub.textContent=e.subText);e.main.textContent=a.getMonth()+1+"월 "+a.getDate()+"일 ("+d[a.getDay()]+")",e.sub.textContent=a.getFullYear()+"년 · "+e.subText,w[t]||(w[t]={y:a.getFullYear(),m:a.getMonth()})})}function E(t){var e=A[t],a=null,i=document.activeElement;if(i&&e.cal.contains(i)&&(i.hasAttribute("data-nav")?a='[data-nav="'+i.getAttribute("data-nav")+'"]':i.hasAttribute("data-date")&&(a='[data-date="'+i.getAttribute("data-date")+'"]')),!w[t]){var l=o(e.input.value)||new Date;w[t]={y:l.getFullYear(),m:l.getMonth()}}for(var u=w[t],d=o(n.value),v=o(r.value),g=d&&v&&v>=d?d:null,h=g?v:null,p=new Date(u.y,u.m,1),f=s(p,-p.getDay()),y=c(new Date),m='<div class="cal-top"><button type="button" class="cal-nav" data-nav="-1" aria-label="이전 달">‹</button><div class="cal-title"><strong>'+u.y+"년 "+(u.m+1)+'월</strong></div><button type="button" class="cal-nav" data-nav="1" aria-label="다음 달">›</button></div><div class="cal-week" aria-hidden="true"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span></div><div class="cal-grid">',b=0;b<42;b++){var x=s(f,b),k=c(x),M="cal-day";x.getMonth()!==u.m&&(M+=" is-other"),0===x.getDay()&&(M+=" is-sun"),6===x.getDay()&&(M+=" is-sat"),g&&x>=g&&x<=h&&(M+=" is-in-range"),o(e.input.value)&&k===e.input.value&&(M+=" is-selected"),k===y&&(M+=" is-today"),m+='<button type="button" class="'+M+'" data-date="'+k+'" aria-label="'+x.getFullYear()+"년 "+(x.getMonth()+1)+"월 "+x.getDate()+'일">'+x.getDate()+"</button>"}if(m+='</div><p class="cal-hint">날짜를 누르면 바로 선택돼요.</p>',e.cal.innerHTML=m,Array.prototype.forEach.call(e.cal.querySelectorAll("[data-nav]"),function(e){e.addEventListener("click",function(){u.m+=parseInt(e.getAttribute("data-nav"),10),u.m<0&&(u.m=11,u.y--),u.m>11&&(u.m=0,u.y++),E(t)})}),Array.prototype.forEach.call(e.cal.querySelectorAll(".cal-day"),function(a){a.addEventListener("click",function(){e.input.value=a.getAttribute("data-date");var n=o(e.input.value);n&&(w[t]={y:n.getFullYear(),m:n.getMonth()}),D(t,!1),e.trigger.focus(),G()})}),a){var C=e.cal.querySelector(a);C&&C.focus()}}function D(t,e){var a=A[t];a.cal.hidden=!e,a.trigger.setAttribute("aria-expanded",e?"true":"false"),a.chev.textContent=e?"닫기":"열기",e&&E(t)}["entry","exit"].forEach(function(t){var e=A[t];e.trigger.addEventListener("click",function(){var a=e.cal.hidden;["entry","exit"].forEach(function(e){e!==t&&D(e,!1)}),D(t,a)})}),document.addEventListener("click",function(t){t.target.isConnected&&["entry","exit"].forEach(function(e){var a=A[e];a.cal.hidden||a.field.contains(t.target)||D(e,!1)})}),document.addEventListener("keydown",function(t){"Escape"===t.key&&(m.hidden||(M(!1),y.focus()),["entry","exit"].forEach(function(t){var e=A[t];e.cal.hidden||(D(t,!1),e.trigger.focus())}))});
    // Use Manila's calendar date for countdowns; all entered dates are local trip days.
    var localDay = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    function part(type) { return localDay.find(function (value) { return value.type === type; }).value; }
    var L = o(part("year") + "-" + part("month") + "-" + part("day"));
    // No default trip or birthday, and never repopulate fields from a legacy link.
    n.value = "";
    r.value = "";
    i.value = "";
Array.prototype.forEach.call(document.querySelectorAll(".preset"),function(t){t.addEventListener("click",function(){var e=o(n.value);if(!e)return f("입국일을 먼저 골라주세요."),void a("entryTrigger").focus();r.value=c(s(e,parseInt(t.getAttribute("data-days"),10)-1)),G()})}),Array.prototype.forEach.call(document.querySelectorAll(".seg button"),function(t){t.addEventListener("click",function(){l=t.getAttribute("data-comp"),Array.prototype.forEach.call(document.querySelectorAll(".seg button"),function(e){e.setAttribute("aria-pressed",e===t?"true":"false")}),G()})}),Array.prototype.forEach.call(document.querySelectorAll(".ctab.soon"),function(t){t.addEventListener("click",function(){var e=t.getAttribute("data-soon"),a=e.charCodeAt(e.length-1);f(e+(a>=44032&&a<=55203&&(a-44032)%28!=0?"은":"는")+" 준비 중이에요. 지금은 필리핀부터 완성했어요.")})});var q={cheap:{0:"이 운임은 위탁이 없어요. 부칠 짐이 있으면 따로 사야 해요.",15:"특가로 사도 15kg이 들어 있어요."},regular:{0:"이 운임은 위탁이 없어요. 부칠 짐이 있으면 따로 사야 해요.",15:"이 운임부터 15kg을 무료로 부칠 수 있어요.",20:"이 운임은 20kg까지 무료로 부칠 수 있어요."}};function Y(t){Array.prototype.forEach.call(document.querySelectorAll(".bag-toggle button"),function(e){e.setAttribute("aria-pressed",e.getAttribute("data-bag-mode")===t?"true":"false")}),Array.prototype.forEach.call(document.querySelectorAll(".bag-card"),function(e){var a=parseInt(e.getAttribute("cheap"===t?"data-cheap":"data-regular"),10),n=e.querySelector(".bag-big .kg"),r=e.querySelector(".bag-state");n.textContent=a,n.classList.toggle("zero",0===a);Array.prototype.forEach.call(e.querySelectorAll(".bag-fares .row"),function(e){var a=e.getAttribute("data-fare"),n="all"===a||a===t;e.classList.toggle("is-active",n),n&&e.querySelector(".fname").textContent});var i=q[t][String(a)]||"";e.querySelector('[data-fare="all"]')&&(i="어떤 운임으로 사도 15kg이 들어 있어요."),r.textContent=i,r.className="bag-state "+(0===a?"warn":"ok")})}Array.prototype.forEach.call(document.querySelectorAll(".bag-toggle button"),function(t){t.addEventListener("click",function(){Y(t.getAttribute("data-bag-mode"))})}),Y("cheap");var H={passport:'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8.5 17h7"/></svg>',family:'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',qr:'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM21 14v.01M14 21v.01M18 18h3v3h-3z"/></svg>',pen:'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',stamp:'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21h12M5 17h14M12 3a2.5 2.5 0 0 1 2.5 2.5c0 2-1 3-1 4.5h-3c0-1.5-1-2.5-1-4.5A2.5 2.5 0 0 1 12 3z"/><path d="M8.5 10h7l1 7h-9z"/></svg>',ticket:'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2.5 2.5 0 0 0 0 5v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2.5 2.5 0 0 0 0-5z"/><path d="M13 5v2M13 11v2M13 17v2"/></svg>'};
    var J = {
      today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
      entry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7.5 11 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/></svg>',
      over: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
      exit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10.5V19h11v-8.5"/><path d="M10 19v-5h4v5"/></svg>'
    };
    var officialKids = "https://www.philippinetourism.co.kr/travel/kids";
    var officialWeg = "https://immigration.gov.ph/services/waiver-for-exclusion-ground/";
    var embassyWeg = "https://www.mofa.go.kr/ph-ko/brd/m_3640/view.do?seq=1346259";
    var eTravel = "https://etravel.gov.ph/kr";
    var eTravelFaq = "https://etravel.gov.ph/kr/frequently-asked-questions";

    function documentCard(icon, title, tag, cls, desc, links) {
      return { icon: icon, title: title, tag: tag, cls: cls, desc: desc, links: links || [] };
    }
    function href(url, text) { return { url: url, text: text }; }
    function linkMarkup(link) {
      return '<a href="' + link.url + '" target="_blank" rel="noopener noreferrer">' + link.text + '</a>';
    }
    function docsFor(age) {
      var passport = documentCard("passport", "아이 여권", "기본", "must", "아이도 본인 여권을 준비하고, 출발 전에 공관 안내에서 여권 유효기간 요건을 확인하세요.");
      var ticket = documentCard("ticket", "출국 항공권", "기본", "must", "필리핀에서 나가는 항공권을 보여줄 수 있게 예약 확인서를 준비하세요.");
      var qr = documentCard("qr", "eTravel QR", "기본", "must", "필리핀 현지 도착 시각 기준 72시간 전부터 등록할 수 있어요. 출발 전 가족 각자의 등록과 QR을 확인하세요.", [
        href(eTravel, "공식 eTravel 등록 →"), href(eTravelFaq, "등록 가능 시간 확인 →")
      ]);
      var family = documentCard("family", "영문 가족관계 증빙", "관계 확인", "rec", "어머니만 동반하거나 여권상 성이 다른 경우 등에는 아이와 부모의 관계를 확인할 서류를 준비하세요. 부모 두 명이 함께 가더라도 심사 때 요청될 수 있어요.", [
        href(officialKids, "필리핀 관광부 미성년자 안내 →")
      ]);
      if (l === "one") return {
        docs: [passport, ticket, family, documentCard("pen", "한쪽 부모 동반 시 추가 요건", "별도 확인", "rec", "부모 한 명이 동반하는 경우는 일반적으로 부모 미동반 WEG와 달라요. 아이와 동반 부모의 관계를 입증할 서류와 국적·항공사별 추가 요건을 확인하세요.", [href(officialKids, "필리핀 관광부 부모 동반 안내 →")]), qr],
        summary: "자녀임을 입증할 영문 서류를 확인하세요. 부모 미동반 WEG와 별개로 국적과 항공사에 따라 추가 확인이 필요할 수 있어요."
      };
      if (l === "both") return {
        docs: [passport, ticket, family, qr],
        summary: "부모 동반이라도 아이와의 관계 확인을 요청받을 수 있어요. 가족관계 증빙과 국적·항공사별 추가 요건을 공식 안내에서 확인하세요."
      };
      var officialLinks = [
        href(officialKids, "필리핀 관광부 준비물 확인 →"), href(officialWeg, "필리핀 이민국 WEG 안내 →"), href(embassyWeg, "대사관 온라인 신청 안내 →")
      ];
      if (age === null) return {
        docs: [passport, ticket, documentCard("stamp", "부모 미동반 조건 확인", "나이 확인 필요", "rec", "입국일 기준 나이를 확인하기 전에는 WEG 대상 여부를 판단할 수 없어요. 아이 생년월일을 확인하거나 아래 공식 안내를 보세요.", officialLinks), qr],
        summary: "아이 생년월일을 확인하기 전에는 WEG 필요 여부를 판단할 수 없어요."
      };
      if (age >= t.wegAge) return {
        docs: [passport, ticket, documentCard("pen", "미성년자 단독·인솔 여행 요건", "별도 확인", "rec", "만 15세 미만을 대상으로 한 WEG 연령 조건에는 해당하지 않아요. 다만 국적, 항공사 비동반 소아 규정, 인솔 상황에 따라 추가 서류가 필요할 수 있어요.", officialLinks), qr],
        summary: "만 15세 미만 WEG 연령 조건에 해당하지 않아요. 단독 또는 인솔 여행의 추가 요건은 항공사와 공식 안내에서 확인하세요."
      };
      return {
        docs: [passport, ticket,
          documentCard("stamp", "WEG 적용과 신청 방법", "공식 안내 확인", "must", "만 15세 미만이고 부모와 입국하지 않는다면 WEG 적용을 먼저 확인하세요. 현지에서 부모와 합류하거나 법적 보호자가 있는 경우 등은 이민국에 별도로 확인하세요. 공항 신청과 온라인 신청의 준비 절차가 다를 수 있어요.", officialLinks),
          documentCard("pen", "공증한 부모 동의서·재정보증서", "준비", "must", "부모가 인솔에 동의하고 체류 비용을 부담한다는 영문 서류를 마련해 공증하세요. 아포스티유 준비에 관한 최신 안내도 확인하세요.", [href(officialKids, "공증·아포스티유 안내 →")]),
          documentCard("family", "영문 가족관계 증빙과 여권·항공권 사본", "준비", "must", "영문 가족관계증명서 등과 아이, 동의서에 서명한 부모 측, 동행 인솔자의 여권 사본, 아이의 귀국 항공권 사본을 확인하세요. 온라인 신청 시 증빙과 영수증 원본 지참을 대사관에서 안내해요.", [href(officialKids, "필리핀 관광부 서류 목록 →"), href(embassyWeg, "대사관 안내 →")]),
          qr],
        summary: "공식 준비물의 주요 항목을 정리했어요. 이 목록만으로 입국을 보장하지 않으며, 출발 전에 공식 안내에서 인솔 조건과 서류를 다시 확인하세요."
      };
    }

    var mascot = a("mangoMascot");
    var mascotNormal = mascot && mascot.getAttribute("src");
    var mascotWarning = "./mango-warn.webp";
    function showMascot(overstay) {
      if (!mascot) return;
      var nextSource = overstay ? mascotWarning : mascotNormal;
      if (mascot.getAttribute("src") !== nextSource) mascot.setAttribute("src", nextSource);
    }

    function G() {
      x(); C();
      var entry = o(n.value), exit = o(r.value), birthday = o(i.value);
      var stays = a("stayNum"), pill = a("statusPill"), msg = a("statusMsg"), bubble = a("bubble");
      if (!entry || !exit || exit < entry) {
        showMascot(false);
        stays.textContent = "–";
        pill.className = "status idle";
        pill.textContent = entry && exit ? "출국일이 입국일보다 빨라요" : "날짜를 골라주세요";
        msg.textContent = "필리핀 현지 입국일과 출국일을 모두 고르면 체류 일수를 계산해요.";
        bubble.textContent = "날짜부터 골라볼까요?";
        ["lastFree", "etravelFact", "remainFact", "ageFact"].forEach(function (id) { a(id).textContent = "–"; });
        a("ageHint").textContent = "입국일 기준 만 나이를 계산해요.";
        a("dday").hidden = true;
        a("journeyTrack").innerHTML = "";
        a("docs").innerHTML = "";
        a("docsTitle").textContent = "챙길 서류";
        a("docsSub").textContent = "여행 날짜를 고르면 누구와 가는지에 따라 챙길 서류를 보여드려요.";
        a("steps").innerHTML = "";
        return;
      }

      // This is an estimate that counts the local arrival date as day 1, not a stamp deadline.
      var days = u(entry, exit) + 1, last = s(entry, e - 1);
      showMascot(days > e);
      var remaining = e - days, excess = days - e;
      var dMinusThree = s(entry, -t.arrivalFormLeadDays);
      var age = birthday ? h(birthday, entry) : null;
      var invalidBirthday = age !== null && age < 0;
      if (invalidBirthday) age = null;
      stays.textContent = days;
      if (days <= e) {
        pill.className = "status ok";
        pill.textContent = remaining === 0 ? "입국일부터 세어 30일째예요" : "30일 이내로 계산돼요";
        msg.textContent = "입국일을 1일째로 센 참고값이에요. 실제 체류 기한은 입국 시 받은 허가를 우선 확인하세요.";
        bubble.textContent = remaining <= 3 ? "계산상 기한이 가까워요. 실제 허가를 확인하세요." : "기준을 확인하고 일정을 준비해요.";
      } else {
        pill.className = "status warn";
        pill.textContent = excess + "일 넘어요 — 체류 허가를 확인하세요";
        msg.textContent = "입국일부터 세어 30일째는 " + v(last) + "이에요. 실제 허가 기한을 확인하고 필요한 경우 필리핀 이민국에 체류 연장을 문의하세요.";
        bubble.textContent = "계산상 30일을 넘었어요. 입국 허가를 먼저 확인해요.";
      }
      a("lastFree").innerHTML = v(last) + " <small>참고</small>";
      a("etravelFact").innerHTML = v(dMinusThree) + " <small>도착 시각 기준 72시간 전부터<br>필리핀 현지 시간 · 자정부터 아님</small>";
      a("remainFact").innerHTML = remaining >= 0 ? remaining + "일 <small>남아요</small>" : Math.abs(remaining) + "일 <small>초과</small>";
      a("ageFact").innerHTML = age === null ? "–" : "만 " + age + "세" + (age < t.wegAge ? " <small>WEG 확인 필요</small>" : "");
      a("ageHint").textContent = invalidBirthday ? "생년월일이 입국일보다 늦어요. 생일을 다시 확인해주세요."
        : age === null ? "입국일 기준 만 나이를 계산해요."
        : "입국하는 날 아이는 만 " + age + "세예요." + (age < t.wegAge ? " 동반 형태에 따라 WEG 적용을 확인하세요." : "");
      var countdown = u(L, entry), dday = a("dday");
      dday.hidden = countdown < 0;
      if (countdown >= 0) dday.textContent = countdown ? "입국까지 D-" + countdown : "오늘이 입국일!";

      var journey = [{ ico: "today", label: "오늘", date: L, cls: "" }, { ico: "entry", label: "입국", date: entry, cls: "" }];
      if (days > e) journey.push({ ico: "over", label: "30일째(참고)", date: last, cls: " is-over" });
      journey.push({ ico: "exit", label: "출국", date: exit, cls: " is-home" });
      journey.sort(function (first, second) { return first.date - second.date; });
      a("journeyTrack").innerHTML = journey.map(function (item, index) {
        return (index ? '<div class="jlink" aria-hidden="true"></div>' : "") + '<div class="jnode' + item.cls
          + '"><span class="jico" aria-hidden="true">' + J[item.ico] + '</span><span class="jlabel">' + item.label
          + '</span><span class="jdate">' + (item.date.getMonth() + 1) + "/" + item.date.getDate() + '</span></div>';
      }).join("");

      var checklist = docsFor(age);
      a("docs").innerHTML = checklist.docs.map(function (item) {
        var links = item.links.length ? '<div class="doc-links">' + item.links.map(linkMarkup).join("") + '</div>' : "";
        return '<article class="doc"><div class="icon">' + H[item.icon] + '</div><h3>' + item.title
          + '<span class="tag ' + item.cls + '">' + item.tag + '</span></h3><p>' + item.desc + '</p>' + links + '</article>';
      }).join("");
      a("docsTitle").textContent = "챙길 서류";
      a("docsSub").textContent = checklist.summary;

      var agenda = [
        { date: s(entry, -7), label: "D-7", title: "서류 미리 확인", desc: "여권과 공식 준비물 목록을 다시 확인하세요." },
        { date: dMinusThree, label: "D-3 참고", title: "eTravel 등록 시작일 (참고)", desc: "이날 자정부터 등록되는 것이 아니에요. 필리핀 현지 도착 시각 기준 72시간 전부터 등록하고 탑승 전에 QR을 준비하세요.", link: href(eTravelFaq, "공식 등록 시간 확인 →") },
        { date: entry, label: "D-Day", title: "필리핀 입국", desc: "여권, eTravel QR과 출국 항공권을 준비하고 실제 체류 허가 기한을 확인하세요." },
        { date: exit, label: "출국", title: "출국 일정", desc: "확인한 체류 허가 기한 내에 출국하도록 일정을 맞추세요." }
      ];
      if (days > e) agenda.push({ date: last, label: "30일째 참고", title: "체류 허가 기한 확인", desc: "입국일을 1일째로 센 날짜예요. 연장이 필요하다면 실제 허가 기한 전에 이민국에 문의하세요.", over: true });
      agenda.sort(function (first, second) { return first.date - second.date; });
      a("steps").innerHTML = agenda.map(function (item) {
        return '<li' + (item.over ? ' class="is-over"' : '') + '><div class="when"><div class="d">' + v(item.date) + '</div><div class="dd">' + item.label + '</div></div><div class="what"><div class="t">'
          + item.title + '</div><div class="p">' + item.desc + (item.link ? " " + linkMarkup(item.link) : "") + '</div></div></li>';
      }).join("");
    }

    a("copyBtn").addEventListener("click", function () {
      // Deliberately never derive this value from the address bar or any input.
      var cleanLink = "https://wingsh.github.io/mangocheck/";
      function done() { f("입력값 없이 망고체크 링크만 복사했어요."); }
      function fallback() {
        var field = document.createElement("textarea");
        field.value = cleanLink;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        try {
          if (document.execCommand("copy")) done();
          else f("링크를 복사하지 못했어요.");
        } catch (error) { f("링크를 복사하지 못했어요."); }
        document.body.removeChild(field);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cleanLink).then(done, fallback);
      else fallback();
    });
    [n, r, i].forEach(function (field) {
      field.addEventListener("change", G);
      field.addEventListener("input", G);
    });
    G();
}();
