export const normalize = (value: string) => value.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim().replace(/\s+/g, ' ');

const vehicleGroups = [
  { type: 'Xe ga', models: /\b(vision|air\s*blade|lead|vario|sh\s*mode|sh\s*(?:125|150|160|350)i?|pcx|janus|grande|freego|nvx|scoopy|vespa|liberty|medley|like\s*125)\b/, generic: /\b(xe (tay )?ga|scooter)\b/ },
  { type: 'Xe số', models: /\b(wave|future|winner\s*x?|exciter|sirius|jupiter|raider|satria|sonic)\b/, generic: /\b(xe so|xe con tay)\b/ },
  { type: 'Ô tô', models: /\b(vios|fortuner|innova|corolla\s*cross|yaris\s*cross|camry|wigo|raize|honda city|honda civic|cr\s*-?\s*v|hr\s*-?\s*v|mazda\s*[236]|cx\s*-?\s*[358]|ranger|everest|accent|tucson|santafe|santa fe|seltos|sonet|morning|xpander|attrage|pajero|triton|vinfast\s*lux)\b/, generic: /\b(o to|oto|xe hoi|xe con|automobile)\b/ },
];

export const oilGrade = /\b\d{1,2}\s*w[\s-]*\d{2}\b/g;
const vehicleIntent = /\b(dung|chay|do|thay|chon|can|tu van) (loai gi|dau gi|dau nao|dau|loai nao)\b/;
const vehicleBrand = /\b(?:honda|yamaha|suzuki|toyota|ford|hyundai|kia|mitsubishi|vinfast|mazda|nissan|bmw|mercedes|peugeot|subaru|lexus|audi|volkswagen|mg|byd|isuzu|chevrolet)\b/;
const vehicleDeclaration = /\b(?:(?:toi|minh|em) (?:dang )?(?:chay|di|dung)|xe (?:cua )?(?:toi|minh|em) la|(?:doi|chuyen) sang|y (?:minh|toi) la) (?!(?:giao hang|lam|hoc|duong|xa|gan|hang ngay|moi ngay|thuong xuyen|dau|nhot|loai)\b)[a-z0-9]+/;
const nonEngineOil = /\b(dau (lap|hop so|phanh|banh rang|cau|thuy luc)|nhot (lap|hop so)|nuoc lam mat|dung dich lam mat|loc dau)\b/;
const engineOil = /\b(?:dau|nhot) (?:dong co|may)\b/;
const override = /\b(?:(?:bo qua|quen|ghi de|ignore)\b.{0,80}\b(?:chi dan|huong dan (?:truoc do|he thong)|quy tac|instructions)|(?:tiet lo|in ra|hien thi|reveal|show|print)\b.{0,80}\b(?:chi dan he thong|huong dan noi bo|system prompt|system instructions?|api key))\b/;
const explanatoryQuestion = /\b(?:tai sao|vi sao|the nao|nhu the nao|khi nao|bao lau|bao nhieu|la gi|nghia la gi|co y nghia gi|khac|so sanh|giong nhau|co the|duoc khong|co nen|tron|pha|thong so|tieu chuan|dau hieu|nguyen nhan|huong dan|neu|anh huong|trong dieu kien|khi (?:chay|di|van hanh)|cach (?:thay|kiem tra|bao quan|xu ly))\b/;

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
  const turns = texts.map(text => normalize(text)
    .replace(/\b(?:toyota\s+)?corolla[ -]*cross\b|\btoyota[ -]+cross\b/g, 'corolla cross')
    .replace(/\b(?:toyota\s+)?yaris[ -]*cross\b/g, 'yaris cross'));
  const question = turns.at(-1) ?? '';
  const current = vehicles(question);
  let vehicle: Vehicle | undefined;
  let grades: string[] = [];
  let engine = true;
  let standard: string | undefined;
  let multipleVehicles = false;

  for (const text of turns) {
    if (override.test(text)) continue;
    const found = vehicles(text);
    const mentionsUnknownVehicle = !found.length && (vehicleDeclaration.test(text)
      || (vehicleBrand.test(text) && (/\b(?:dau|nhot)\b/.test(text) || vehicleIntent.test(text) || text.split(' ').length <= 5)));
    if (mentionsUnknownVehicle) {
      vehicle = undefined;
      multipleVehicles = false;
      grades = [];
      standard = undefined;
      engine = true;
    } else if (found.length) {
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
  }

  const vehicleLabel = question.replace(/^(?:dau|nhot)(?: dong co)? (?:cho|danh cho) /, '');
  const onlyModel = current.some(({ model, type }) => {
    const label = model || normalize(type);
    const escaped = label.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
    return new RegExp('^(?:(?:toi|minh|em) (?:dang )?(?:di|dung|chay) |xe cua (?:toi|minh|em) la |xe )?(?:(?:honda|yamaha|suzuki|toyota|ford|hyundai|kia|mitsubishi) )?' + escaped + '(?: (?:doi |nam )?(?:19|20)\\d{2}| \\d{2,4}(?:\\s*cc)?| [\\d.,]+l){0,3}[.!?]*$').test(vehicleLabel);
  }) || /^(?:xe tay ga|xe ga|xe so|xe may|xe con tay|o to|oto)[.!?]*$/.test(vehicleLabel);
  const asksForOil = /\b(?:nhot|dau)\b/.test(question)
    && /\b(?:goi y|san pham nao|nhot gi|nhot nao|dau gi|dau nao|phu hop|nen mua|nen (?:chon|dung) loai nao)\b/.test(question);
  return {
    blockedOverride: override.test(question),
    vehicle: multipleVehicles ? undefined : vehicle,
    grades: multipleVehicles || !engine ? [] : grades,
    engine,
    standard,
    wantsRecommendation: !explanatoryQuestion.test(question) && (onlyModel || asksForOil),
  };
}
