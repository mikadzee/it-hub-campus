export default defineEventHandler(event => {
  const viewer = currentAccount(event);
  if (!viewer) return [];
  return campusDb().prepare(`
    SELECT id, name, city, college, group_name, profile, joined_at FROM accounts
    WHERE role = 'student' AND blocked = 0 AND json_extract(profile, '$.directoryVisible') = 1 ORDER BY name
  `).all().map(row => {
    const profile = JSON.parse(String(row.profile));
    return {
      id: String(row.id), title: String(row.name), category: [row.city, profile.program].filter(Boolean).join(' · ') || 'Студент',
      city: String(row.city), campus: String(row.college),
      joinedAt: typeof row.joined_at === 'string' ? row.joined_at : null,
      interests: typeof profile.interests === 'string' ? profile.interests : '',
      lookingForTeam: profile.lookingForTeam === true,
      sameGroup: profile.shareStudyGroup === true && !!viewer.group_name &&
        viewer.city === row.city && viewer.college === row.college && viewer.group_name === row.group_name, program: typeof profile.program === 'string' ? profile.program : '',
      course: /^[1-5]$/.test(String(profile.course)) ? Number(profile.course) : null,
      description: profile.about || '', tags: String(profile.skills || '').split(',').map(tag => tag.trim()).filter(Boolean), demo: false,
    };
  });
});
