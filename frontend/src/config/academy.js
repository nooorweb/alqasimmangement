import academyConfig from './academy.json' with { type: 'json' };

export const getAcademyById = (academyId = academyConfig.activeAcademyId) => {
  const academy = academyConfig.academies[academyId];

  if (!academy) {
    return academyConfig.academies[academyConfig.activeAcademyId];
  }

  return academy;
};

export const activeAcademy = getAcademyById();

export default academyConfig;
