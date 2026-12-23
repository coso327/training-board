// The training plan. Lifting routines can also be edited inside the app.
const x = (n, sets, lo, hi, rest = 120) => ({ n, sets, lo, hi, rest });
const ROUTINES = [
  { id: 'push', name: 'Push', ex: [x('Bench press', 3, 5, 8, 180), x('Incline dumbbell press', 3, 8, 10), x('Landmine press', 2, 8, 12), x('Cable fly', 2, 10, 15, 90), x('Cable lateral raise', 3, 12, 15, 75), x('Triceps pushdown', 3, 10, 12, 75)] },
  { id: 'pull', name: 'Pull', ex: [x('Pull-up', 3, 5, 8, 180), x('Chest-supported row', 3, 8, 10), x('Lat pulldown', 2, 8, 12), x('Face pull', 3, 12, 15, 75), x('Cable curl', 2, 10, 12, 75), x('Reverse wrist curl', 2, 15, 20, 60)] },
  { id: 'legs', name: 'Legs', ex: [x('Back squat', 3, 5, 8, 180), x('Romanian deadlift', 3, 8, 10, 150), x('Leg press', 2, 10, 12), x('Leg curl', 2, 10, 15, 90), x('Calf raise', 3, 10, 15, 60), x('Hanging knee raise', 3, 8, 12, 60)] },
  { id: 'upper', name: 'Upper', ex: [x('Incline dumbbell press', 3, 8, 10), x('Machine row', 2, 10, 12), x('Dumbbell shoulder press', 2, 8, 12), x('Lat pulldown', 2, 10, 12), x('Cable external rotation', 3, 12, 15, 60), x('Overhead triceps extension', 2, 10, 12, 75)] },
  { id: 'lower', name: 'Lower', ex: [x('Hip thrust', 3, 8, 10), x('Bulgarian split squat', 3, 8, 10), x('Leg extension', 2, 10, 15, 90), x('Leg curl', 2, 10, 15, 90), x('Calf raise', 3, 10, 15, 60), x('Pallof press', 3, 10, 12, 60)] },
];
// 0 = Sunday. opt = optional climb, which never breaks a streak.
const WEEK = {
  0: {}, 1: { lift: 'push', climb: 'limit' }, 2: { lift: 'pull', run: true }, 3: { lift: 'legs', climb: 'tech', opt: true },
  4: { lift: 'upper', run: true }, 5: { lift: 'lower', climb: 'easy', opt: true }, 6: { climb: 'power' },
};
const SWAPS = {
  'lateral raise': ['Light cable Y-raise', 'Machine lateral raise', 'Face pull'],
  'hammer curl': ['Cable curl', 'Preacher curl machine', 'Incline dumbbell curl'],
  'shoulder press': ['Landmine press', 'Incline dumbbell press', 'Machine chest press'],
  'bench press': ['Dumbbell bench press', 'Machine chest press', 'Push-up'],
  'incline dumbbell press': ['Machine incline press', 'Push-up', 'Cable fly'],
  'pull-up': ['Assisted pull-up', 'Lat pulldown', 'Neutral-grip pulldown'],
  'row': ['Chest-supported row', 'Machine row', 'One-arm cable row'],
  'pulldown': ['Neutral-grip pulldown', 'Assisted pull-up', 'Straight-arm pulldown'],
  'squat': ['Leg press', 'Hack squat', 'Goblet squat'],
  'deadlift': ['Leg curl', 'Back extension', 'Hip thrust'],
  'curl': ['Cable curl', 'Preacher curl machine', 'Incline dumbbell curl'],
  'triceps': ['Triceps pushdown', 'Machine dip', 'Close-grip push-up'],
};
const CLIMBS = {
  limit: { name: 'Hard bouldering', aim: 'Finger strength on small holds', fingers: true, steps: [
    ['Warm up, 15 min', 'Easy pulse-raiser, shoulder circles and scapular pull-ups, then 6 to 8 problems from V0 up to V3.'],
    ['Finger hangs', 'Do them after the warm-up and before anything hard.'],
    ['Limit problems, 45 min', 'Pick 3 problems at V5 or harder with small holds. Give each 4 to 6 real tries and rest 3 to 5 minutes between tries.'],
    ['Stop while you are still snapping', 'End the session when your best tries get worse. Push day comes after this.']] },
  tech: { name: 'Technique and mobility', aim: 'Footwork, body position, hips', steps: [
    ['Warm up, 10 min', 'Easy traversing and leg swings.'],
    ['Silent feet, 6 problems', 'V1 to V3. Place each foot once, without a sound and without adjusting it.'],
    ['Hover hands, 6 problems', 'Hold your hand just above each hold for 2 seconds before you take it.'],
    ['Flag and turn, 6 problems', 'Repeat a V2 to V3 using a flag, a drop knee or a hip turn on every move you can.'],
    ['Mobility, 10 min', 'Deep squat hold, frog stretch, pigeon and hamstring reach, 2 rounds of 45 seconds each.']] },
  easy: { name: 'Easy volume', aim: 'Fun and movement, no hard pulling', steps: [
    ['Warm up, 10 min', 'Easy traversing and shoulder circles.'],
    ['Easy problems, 40 min', '10 to 15 problems at V0 to V3. Try new styles and climb down where you can.'],
    ['Finish fresh', 'Skip small crimps and hard tries, so that Saturday is good.']] },
  power: { name: 'Power and projects', aim: 'Pulling power and big moves', fingers: true, steps: [
    ['Warm up, 15 min', 'Pulse-raiser, scapular pull-ups, then problems from V0 up to V3, with a few long moves.'],
    ['Finger hangs', 'Keep them easy. Skip them if your fingers feel tired or sore.'],
    ['Big-move problems, 25 min', '5 dynamic problems at V3 to V5. 3 tries each, resting 3 minutes, feet on the wall as long as possible.'],
    ['Explosive pull-ups', '3 sets of 3, pulling as fast as you can. Rest 2 minutes.'],
    ['Project, 40 min', 'Work 1 or 2 problems above your grade. Break them into sections.'],
    ['Balance work', '2 sets of 12 push-ups and 2 sets of 15 band external rotations.']] },
};
const HANG_BLOCKS = [
  { sets: 5, on: 10, off: 50, how: 'Edge of 20 mm or more, open hand or half crimp, both feet on the floor taking weight. Effort 5 out of 10.' },
  { sets: 6, on: 10, off: 50, how: 'Same edge, with feet taking a little less weight. Effort 6 out of 10.' },
  { sets: 6, on: 10, off: 50, how: 'Same edge, toes barely helping. Effort 7 out of 10, never to failure.' },
];
