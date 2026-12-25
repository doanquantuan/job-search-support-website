export const calculateReportWeight = ({
  reason,
  description = '',
  resolvedReports = 0,
  rejectedReports = 0,
  totalViews = 0,
}) => {
  let weight = 1.0;

  switch (reason) {
    case 'FRAUD':
      weight += 0.5;
      break;
    case 'FAKE_INFORMATION':
      weight += 0.3;
      break;
    case 'INAPPROPRIATE_CONTENT':
      weight += 0.3;
      break;
    case 'DUPLICATE':
      weight += 0.1;
      break;
    case 'OTHER':
    default:
      break;
  }

  const descLength = description ? description.trim().length : 0;
  if (descLength >= 100) {
    weight += 0.4;
  } else if (descLength >= 30) {
    weight += 0.2;
  } else if (descLength === 0) {
    weight -= 0.2;
  }

  if (resolvedReports > 0) {
    weight += Math.min(resolvedReports * 0.2, 0.8);
  }
  if (rejectedReports > 0) {
    weight -= Math.min(rejectedReports * 0.3, 0.9);
  }

  if (totalViews >= 10) {
    weight += 0.2;
  }

  const finalWeight = Math.max(0.2, Math.min(3.0, weight));
  return Math.round(finalWeight * 10) / 10;
};

export default {
  calculateReportWeight,
};
