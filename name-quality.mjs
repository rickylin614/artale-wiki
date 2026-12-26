// Source names remain intact for joins, image URLs and provenance.
export function nameQuality(name){
 const value=String(name??'');
 if(!value.trim()||/[\u0000-\u001f\u007f\uFFFD\u200b-\u200f\u202a-\u202e\u2060-\u206f\uFEFF]|Ã[\u0080-\u00bf]|Â[\u0080-\u00bf]|â€|ðŸ|锟斤拷|嚙踝蕭/.test(value))return 'encoding';
 if(/^(?:a{3,4}|abc\]|gasangmob)$/i.test(value))return 'placeholder';
 if(/^[?？]+$/.test(value))return 'symbolic';
 if(/Test|檢測用透明怪物/i.test(value))return 'test';
 const words=value.replace(/\b(?:[IVX]+|CD|GL|PvP|AI)\b/gi,'');
 if(/[가-힣]|[A-Za-z]{2,}/.test(words))return 'untranslated';
 return 'reviewed';
}
export const nameQualityLabel=status=>({encoding:'名稱字元異常',placeholder:'來源名稱待確認',test:'來源測試名稱',untranslated:'中文名稱待核對',symbolic:'來源為問號名稱'})[status]||'';
export function displayName(record){return ['encoding','placeholder'].includes(nameQuality(record.name))?'名稱待確認 · '+(record.id||record.sourceId):record.name;}
