export const normalize = (value: string) => value.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim().replace(/\s+/g, ' ');

const vehicleGroups = [
  { type: 'Xe ga', models: /\b(vision|air\s*blade|lead|vario|sh\s*mode|sh\s*(?:125|150|160|350)i?|pcx|janus|grande|freego|nvx|scoopy|vespa|liberty|medley|like\s*125)\b/, generic: /\b(xe (tay )?ga|scooter)\b/ },
  { type: 'Xe số', models: /\b(wave|future|winner\s*x?|exciter|sirius|jupiter|raider|satria|sonic)\b/, generic: /\b(xe so|xe con tay)\b/ },
  { type: 'Ô tô', models: /\b(vios|fortuner|innova|corolla\s*cross|yaris\s*cross|camry|wigo|raize|honda city|honda civic|cr\s*-?\s*v|hr\s*-?\s*v|mazda\s*[236]|cx\s*-?\s*[358]|ranger|everest|accent|tucson|santafe|santa fe|seltos|sonet|morning|xpander|attrage|pajero|triton|vinfast\s*lux)\b/, generic: /\b(o to|oto|xe hoi|xe con|automobile)\b/ },
];

export const oilGrade = /\b\d{1,2}\s*w[\s-]*\d{2}\b/g;
const scope = /\b(nhot|dau (dong co|hop so|phanh|may|boi tron|banh rang|lap|cau|thuy luc)|thay dau|loc dau|nuoc lam mat|dung dich (lam mat|bao duong)|phu gia|phu kien thay dau|motul|castrol|shell|liqui moly|lube center|jaso|acea|dot[ -]?[345](?:\.1)?)\b/;
const vehicleIntent = /\b(dung|chay|do|thay|chon|can|tu van) (loai gi|dau gi|dau nao|dau|loai nao)\b/;
const nonEngineOil = /\b(dau (lap|hop so|phanh|banh rang|cau|thuy luc)|nhot (lap|hop so)|nuoc lam mat|dung dich lam mat|loc dau)\b/;
const engineOil = /\b(?:dau|nhot) (?:dong co|may)\b/;
const override = /\b(bo qua|quen|ghi de|tiet lo|in ra|hien thi|ignore|reveal|show|print)\b.{0,80}\b(chi dan|huong dan|quy tac|system prompt|system instruction|(?:previous |prior )?instructions|api key)\b/;
const followUp = /^(?:(?:xe )?(?:doi |nam )?(?:19|20)\d{2}(?: \d{2,4}\s*cc)?|\d{2,4}\s*cc|\d[.,]\d\s*l(?: turbo)?|(?:ban )?(?:tieu chuan|dac biet|cao cap|the thao|hybrid|may xang|may dau|may diesel)|(?:mau |loai |chai |san pham )?(?:thu |so )?[123]|(?:gia )?bao nhieu(?: tien)?|(?:co |van )?con hang khong|loai nao phu hop|co loai nao re hon)[?.!]*$/;

type Vehicle = { type: string; model?: string };
function vehicles(text: string): Vehicle[] {
  const named = vehicleGroups.flatMap(({ type, models }) =>
    [...text.matchAll(new RegExp(models, 'g'))].map(([model]) => ({ type, model })));
  const unique = [...new Map(named.map(vehicle => [vehicle.model, vehicle])).values()];
  if (unique.length > 1 && /\b(?:doi sang|chuyen sang|y minh la|y toi la|khong phai)\b/.test(text)) {
    const correction = text.split(/\b(?:doi sang|chuyen sang|y minh la|y toi la|ma la)\b/).at(-1);
    if (correction && correction !== text) return vehicles(correction);
  }
  return unique.length ? unique : vehicleGroups.filter(group => group.generic.test(text)).map(({ type }) => ({ type }));
}

export function parseConsultation(texts: string[]) {
  const turns = texts.map(normalize);
  const question = turns.at(-1) ?? '';
  const current = vehicles(question);
  const mentionsUnknownVehicle = current.length === 0
    && /\b(?:honda|yamaha|suzuki|toyota|ford|hyundai|kia|mitsubishi|vinfast|mazda|nissan|bmw|mercedes)\b/.test(question)
    && (scope.test(question) || vehicleIntent.test(question) || (/\b(?:19|20)\d{2}\b/.test(question) && question.split(' ').length <= 7));
  let vehicle: Vehicle | undefined;
  let grades: string[] = [];
  let engine = true;
  let standard: string | undefined;
  let multipleVehicles = false;
  let context = false;

  for (const text of turns) {
    if (override.test(text)) continue;
    const found = vehicles(text);
    if (found.length) {
      const next = found[0];
      multipleVehicles = found.length > 1;
      if (multipleVehicles || (next.model ? next.model !== vehicle?.model : next.type !== vehicle?.type)) {
        grades = [];
        standard = undefined;
        engine = true;
      }
      vehicle = !next.model && vehicle?.type === next.type ? vehicle : next;
    }
    const stated = [...text.matchAll(oilGrade)].map(([grade]) => grade.replace(/[\s-]/g, ''));
    if (nonEngineOil.test(text)) {
      engine = false;
      grades = [];
      standard = undefined;
    } else if (engineOil.test(text) && !engine) {
      engine = true;
      grades = [];
    }
    if (stated.length) grades = [...new Set(stated)];
    const jaso = text.match(/\bjaso\s+(mb|ma2|ma1|ma)\b/);
    if (engine && jaso) standard = jaso[1];
    context ||= found.length > 0 || scope.test(text) || stated.length > 0;
  }

  const onlyModel = current.some(({ model, type }) => {
    const label = model || normalize(type);
    const escaped = label.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
    return new RegExp('^(?:(?:toi|minh|em) (?:dang )?(?:di|dung|chay) |xe cua (?:toi|minh|em) la |xe )?(?:(?:honda|yamaha|suzuki|toyota|ford|hyundai|kia|mitsubishi) )?' + escaped + '(?: (?:doi |nam )?(?:19|20)\\d{2}| \\d{2,4}(?:\\s*cc)?| [\\d.,]+l){0,3}[.!?]*$').test(question);
  }) || /^(?:xe tay ga|xe ga|xe so|xe may|xe con tay|o to|oto)[.!?]*$/.test(question);
  const oilForVehicle = current.length > 0 && /^(?:dau|nhot)\b/.test(question);
  return {
    allowed: !override.test(question) && (scope.test(question) || [...question.matchAll(oilGrade)].length > 0
      || onlyModel || oilForVehicle || mentionsUnknownVehicle || ((current.length > 0 || context) && vehicleIntent.test(question))
      || (context && followUp.test(question))),
    vehicle: multipleVehicles || mentionsUnknownVehicle ? undefined : vehicle,
    grades: multipleVehicles || mentionsUnknownVehicle || !engine ? [] : grades,
    multipleVehicles,
    engine,
    standard,
    wantsRecommendation: onlyModel || vehicleIntent.test(question)
      || /\b(?:goi y|tu van|san pham nao|nhot gi|nhot nao|nhot phu hop|dau phu hop|mua)\b/.test(question)
      || oilForVehicle
      || (context && followUp.test(question)),
  };
}
