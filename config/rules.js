// Effective periods and official references are documented in docs/rules.md.
const rules = {
  minimum: {2026: 10320, 2027: 10700},
  pensionBounds: [[400000, 6370000], [410000, 6590000]],
  employerTraining: [25, 45, 65, 85],
  benefitDays: [[120, 150, 180, 210, 240], [120, 180, 210, 240, 270]],
  benefitCap: 68100
};
if (typeof module !== 'undefined') module.exports = rules;
