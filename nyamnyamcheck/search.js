"use strict";

// Match only credited names, not internal IDs or all members of a group.
// en_star also records guest appearances on another person's place card.
const nyamSearch = (() => {
  const aliases = new Map(Object.entries({
    "bts": "방탄소년단", "jungkook": "정국", "jimin": "지민", "jin": "진",
    "rm": "알엠", "v": "뷔", "j-hope": "제이홉", "suga": "슈가",
    "blackpink": "블랙핑크", "lisa": "리사", "jennie": "제니", "jisoo": "지수",
    "bigbang": "빅뱅", "g-dragon": "지드래곤", "taeyang": "태양",
    "stray kids": "스트레이 키즈", "aespa": "에스파", "karina": "카리나", "giselle": "지젤",
    "seventeen": "세븐틴", "mingyu": "민규", "le sserafim": "르세라핌",
    "mamamoo": "마마무", "hwasa": "화사", "shinee": "샤이니", "key": "키", "minho": "민호",
    "exo": "엑소", "suju": "슈퍼주니어", "shindong": "신동",
    "cnblue": "씨엔블루", "jung yong-hwa": "정용화", "newjeans": "뉴진스", "ive": "아이브",
    "oh my girl": "오마이걸", "mimi": "미미", "lee hyori": "이효리", "lee sang-soon": "이상순"
  }));
  const names = new RegExp("\\b(" + [...aliases.keys()].join("|") + ")\\b", "gi");
  const normalize = (text) => (text || "").normalize("NFKC").toLowerCase();
  const key = (text) => normalize(text).replace(/[\s-]+/g, "");

  function matches(p, person, query) {
    const term = normalize(query);
    if ([p.name, p.name_en, p.menu, p.menu_en].some((field) => normalize(field).includes(term))) return true;
    const q = key(term);
    if (!q) return false;
    const star = p.en_star || "";
    const fields = [person?.name, person?.name_en,
      star, star.replace(names, (name) => aliases.get(name.toLowerCase()))];
    return fields.some((field) => key(field).includes(q));
  }

  function credit(p, person, query) {
    if (!query || !p.en_star || key(person?.name_en).includes(key(query)) || key(person?.name).includes(key(query))) return "";
    return matches({ en_star: p.en_star }, null, query) ? p.en_star : "";
  }

  return { matches, credit };
})();
