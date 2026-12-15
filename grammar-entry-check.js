/* Course input guard: not a Japanese-language detector or automatic grader. */
(function(root){
 'use strict';
 const key=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\p{White_Space}\p{Punctuation}\p{Symbol}]/gu,'');
 const kana=/[ぁ-ゖァ-ヺ]/u, han=/[\p{Script=Han}]/u;
 const clearlyChinese=/(?:吗|嗎|么|麼|们|們|这|這|还|還|贵|学过|學過|应该|應該|时间|時間里|因为|因為|如果|而且|但是|没有|沒有|这[里兒]|那[个個]|是[个個]|一个|兩個|并不|並不|为了|為了|我的|我们|我們|我想去|我是|你是|他是|她是|我去|到家了|下雨了|吃过|吃過|睡觉|睡覺)/u;
 function message(value,chinese){
  const v=key(value);
  if(!v)return '请先写下你的答案。';
  if(v===key(chinese)||(!kana.test(v)&&clearlyChinese.test(v)))return '这里请写日语，不要提交中文题干或译文。';
  if(!kana.test(v)&&!han.test(v))return '请用日语写一句完整的话，再对照参考。';
  return '';
 }
 root.BiyoriGrammarEntry=Object.freeze({message});
})(globalThis);
