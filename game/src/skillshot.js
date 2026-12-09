// skillshot.js — the skill-shot ladder on the plunger: three tiers by launch
// power, each lighting a different lane lamp in the plunger lane. The player
// controls the power by timing the release — the tiers are visible on the
// power meter before the launch, and the lamp shows which tier was hit after.
// The top tier also lights a booth on the tour directly, seeding the tour.
// Launch is control, never random. One job: the tiers and their lamps.
export const SKILL_TIERS = [
  { id: 'soft', name: 'SOFT', min: 0.10, max: 0.40, value: 5000, color: '#80ed99' },
  { id: 'med', name: 'MEDIUM', min: 0.40, max: 0.70, value: 15000, color: '#ffc93c' },
  { id: 'full', name: 'FULL', min: 0.70, max: 1.00, value: 25000, color: '#ff6fa5', booth: true },
];

export function tierForPower(power) {
  if (power < 0.10) return null;
  for (const t of SKILL_TIERS) {
    if (power >= t.min && (power < t.max || (t.id === 'full' && power <= 1.0))) return t;
  }
  return null;
}

export function makeSkillShot() {
  return {
    tiersLit: { soft: false, med: false, full: false }, // this ball's tiers
    earned: 0, // total skill-shot prizes paid this game, for the proof panel
  };
}

// A new ball starts with no tier lit; the earned total survives.
export function resetSkillTiers(skill) {
  skill.tiersLit = { soft: false, med: false, full: false };
}

// The three skill lanes: lamps stacked in the plunger lane above the power
// meter, one per tier, lit when that tier was hit on this ball. Lit vs unlit
// differ in BOTH colour and brightness. The lamp colours match the tier bands
// on the power meter below, so the tier a launch will pay is visible before
// the release, and the lamp shows which tier was hit after.
export function drawSkillLanes(ctx, skill) {
  ctx.save();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SKILL LANES', 880, 348);
  for (let i = 0; i < SKILL_TIERS.length; i++) {
    const t = SKILL_TIERS[i];
    const y = 378 + i * 34;
    const lit = skill.tiersLit[t.id];
    ctx.save();
    ctx.fillStyle = lit ? t.color : '#3a2430';
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2;
    if (lit) {
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.arc(880, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = lit ? '#6d1a2d' : '#8a7a8a';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.name[0], 880, y + 1);
    ctx.fillStyle = lit ? '#fff3d6' : '#8a7a8a';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText(t.name, 880, y + 21);
    ctx.restore();
  }
  ctx.restore();
}
