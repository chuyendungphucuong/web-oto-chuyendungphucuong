import { FINANCIAL_CONFIG } from '../data/config.js';
import financialSettings from '../data/financial-settings.json';

const dkdkRegionsList = Array.isArray(financialSettings?.dkdkRegions)
  ? financialSettings.dkdkRegions
  : [];

export function calcHcmMandatoryFees(v) {
  const metrics = FINANCIAL_CONFIG.extractVehicleMetrics(v || {});
  const roadTax = Number(
    FINANCIAL_CONFIG.getRoadTax(metrics.totalWeightKg, metrics.isBus, metrics.seats) || 0
  );
  const insuranceTNDS = Number(
    FINANCIAL_CONFIG.getInsuranceTNDS(metrics.payloadKg, metrics.seats, metrics.isBus) || 0
  );

  const hcmCfg =
    dkdkRegionsList.find((r) => r?.key === 'hcm_2') ||
    dkdkRegionsList.find((r) => String(r?.key || '').toLowerCase().includes('hcm')) ||
    dkdkRegionsList[0] ||
    null;

  let plateAndService = 0;
  if (hcmCfg) {
    let tierIdx = 0;
    if (metrics.isBus) {
      if (metrics.seats <= 16) tierIdx = 1;
      else if (metrics.seats <= 34) tierIdx = 2;
      else tierIdx = 3;
    } else {
      if (metrics.payloadKg <= 2500) tierIdx = 0;
      else if (metrics.payloadKg <= 5000) tierIdx = 1;
      else if (metrics.payloadKg <= 10000) tierIdx = 2;
      else tierIdx = 3;
    }
    const plate = Number(hcmCfg.plate || 100000);
    const inspect = Number(hcmCfg.inspect || 78860);
    const dkdk = Number(hcmCfg.tiers?.[tierIdx] || 0);
    plateAndService = plate + inspect + dkdk;
  } else {
    plateAndService =
      Number(FINANCIAL_CONFIG.serviceAndInspectionFee || 0) +
      Number(FINANCIAL_CONFIG.plateFeeProvince || 0);
  }

  return {
    roadTax,
    insuranceTNDS,
    plateAndService,
    totalFixedFees: roadTax + insuranceTNDS + plateAndService
  };
}

export function calcStartingCapitalTrieu(v) {
  const basePrice = Number(v?.price || 0);
  if (basePrice <= 0) return 0;
  const regFee = basePrice * 0.02;
  const { totalFixedFees } = calcHcmMandatoryFees(v);
  const rawTotal = basePrice * 0.2 + regFee + totalFixedFees;
  return Math.max(10, Math.floor(rawTotal / 10000000) * 10);
}

export function calcUpgradeTierShift(extraPrice) {
  const extra = Number(extraPrice || 0);
  if (extra <= 0) return 0;
  return Math.max(0, Math.round((extra * 0.22) / 10000000) * 10);
}

export function buildRoundedCapitalRange(v, downRatio = 0.2) {
  const basePrice = Number(v?.price || 0);
  if (basePrice <= 0) return { minTrieu: 0, maxTrieu: 0 };
  const regFee = basePrice * 0.02;
  const { totalFixedFees } = calcHcmMandatoryFees(v);
  const rawMin = (basePrice * downRatio + regFee + totalFixedFees) / 1000000;
  const minTrieu = Math.max(10, Math.floor(rawMin / 10) * 10);
  const maxTrieu = Math.max(minTrieu + 30, Math.ceil((rawMin * 1.06 + 15) / 10) * 10);
  return { minTrieu, maxTrieu };
}

export function buildPublicCapitalRanges(v) {
  const ratios = ['0.5', '0.6', '0.65', '0.7', '0.75', '0.8', '0.85', '0.9'];
  const out = {};
  for (const loanKey of ratios) {
    const downRatio = Math.max(0.1, 1 - parseFloat(loanKey));
    out[loanKey] = buildRoundedCapitalRange(v, downRatio);
  }
  return out;
}

export function isUsedVehicle(v) {
  if (!v) return false;
  const norm = (str) =>
    String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .trim();
  const slug = norm(v.slug);
  const subKey = norm(v.subKey);
  const subCat = norm(v.subCategory);
  const cat = norm(v.category);
  const name = norm(v.name);
  return (
    cat === 'xe-cu' ||
    slug.startsWith('xe-cu-') ||
    (subKey.includes('cu') && !subKey.includes('cuu-ho')) ||
    subCat.includes('xe cu') ||
    name.startsWith('xe cu ')
  );
}
