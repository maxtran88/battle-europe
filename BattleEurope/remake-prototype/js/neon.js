'use strict';

const BE_NEON = (() => {
  const sprites = {};
  const classic = window.BE_DATA.manifest;
  const headings = ['se', 'sw', 'nw', 'ne']; // BE heading indices
  const factions = { allies: 'azure', german: 'crimson' };
  const names = { allies: 'AZURE ALLIANCE', german: 'CRIMSON SYNDICATE' };

  function art(name, w, h, anchor = 1, left = 0.5, flip = false) {
    return { file: 'neon/' + name + '.png', w, h, anchor: h * anchor, left: w * left, flip };
  }

  function tiles(ids, sprite) {
    for (const id of ids) sprites[id] = sprite;
  }

  // Keys are original PAT sprite IDs, so damage transitions and all 20 maps reuse the same art.
  tiles([93], art('cactus', 18, 33, .96, .524));
  tiles([94], art('cactus', 14, 26, .96, .524));
  tiles([142,143], art('lamp-modern', 12, 35, .98, .2));
  tiles([145,148,399], art('antenna-modern', 22, 40, .97, .488));
  tiles([567,568,571,572,573], art('house-two-story', 36, 33, .99));
  tiles([569], art('house-warehouse', 36, 34, .98));
  tiles([570], art('house-small-cottage', 36, 32, .99));
  tiles([575,576], art('house-warehouse', 36, 43, .98));
  tiles([579,580,581,582], art('house-apartment', 36, 48, .99));
  tiles([718,719,720,721,722,723,724,726,727,730,731,732,733,806,807,810,811,812,813],
    art('house-ruined', 36, 32, .99));
  sprites[336] = art('muse-tile-28', 36, 42);
  sprites[337] = art('muse-tile-29', 36, 41);
  sprites[338] = art('muse-tile-30', 36, 42);
  sprites[339] = art('muse-tile-31', 36, 38);
  sprites[340] = art('muse-tile-32', 36, 39);
  sprites[342] = art('muse-tile-33', 36, 36);
  sprites[344] = art('muse-tile-34', 30, 39, .97);
  sprites[346] = art('muse-tile-35', 30, 39, .97);
  sprites[752] = art('muse-tile-s752', 30, 39, .97);
  sprites[753] = art('muse-tile-s753', 30, 39, .97);
  sprites[754] = art('muse-tile-s754', 32, 44, .98, .475);
  sprites[755] = art('muse-tile-s755', 32, 44, .98, .475);
  sprites[756] = art('muse-tile-s756', 36, 41);
  sprites[757] = art('muse-tile-s757', 36, 33);
  // Supplementary sheets share source crops but keep each Classic slot's draw rectangle.
  const terrainSlots = new Map(window.BE_DATA.levels.flatMap(level =>
    Object.values(level.tiles).map(tile => [tile.sprite, tile])));
  // Material variants preserve the original terrain silhouettes and tile anchors.
  for (const [prefix, ids] of [
    ['gatz2-', [
      24,25,33,34,35,36,37,38,39,40,41,42,48,49,50,51,52,53,54,55,
      56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,
      76,77,78,79,80,81,98,123,124,125,126,127,128,129,130,159,161,162,165,166,
      167,168,169,181,182,183,188,190,239,240,241,243,246,247,248,249,260,262,818,819,
      820,821,822,824,827,828,867,868,869,893,894,895,896,897,899,
    ]],
    ['gatz3-', [
      28,83,171,172,173,174,177,178,179,180,184,185,186,187,189,191,193,199,200,201,
      202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,242,244,245,
      250,251,252,253,254,255,256,257,258,596,597,598,599,600,601,603,604,605,749,750,
      751,
    ]],
    ['muse-', [147,149,152,153,154,587,602,608,609,748]],
  ]) for (const id of ids) {
    const { file, w, h, anchor } = terrainSlots.get(id);
    sprites[id] = art(prefix + file.slice(0, -4), w, h, anchor / h);
  }
  for (const [name, flip, ids] of [
    ['cactus', false, [95]],
    ['gatz-apartment', false, [578]],
    ['gatz-asphalt', false, [131,132,133,134,135,136,137,138,139]],
    ['gatz-barrels', false, [361,392,394,395,424,425,426,429,430]],
    ['gatz-boulder', false, [195,196,197]],
    ['gatz-cobble', false, [111,113,115,117,118,119,120,121,122,155,156]],
    ['gatz-crater', false, [21,22,23,108,109,825,826,837,845,862,886,887,888,889]],
    ['gatz-damaged-house', false, [577,584,586,728,729,738,742,808,809,814,815,816,817]],
    ['gatz-damaged-pine', false, [347,348,349,350,351,354,615]],
    ['gatz-pine-cluster', false, [343,345]],
    ['gatz-rock', false, [26,27,90,91,96]],
    ['gatz-rubble', false, [829,830,831,832,833,834,835,836,838,839,840,842,843,846,847,848,853,854,855,860,861,863,864,865,866,870,871,872,873,874,875,876,877,878,879,880,881,882,883,884,885,890,891,892,898,900,901]],
    ['gatz-ruined-house', false, [725,734,735,736,737]],
    ['gatz-sand', false, [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,82,97]],
    ['gatz-shore', true, [170,261]],
    ['gatz-shrub', false, [29,30,31,32,46,47,84,85,87]],
    ['gatz-small-house', false, [574,591,593,594,595]],
    ['gatz-snow', false, [43,44,45]],
    ['gatz-snow-pine', false, [352,353]],
    ['gatz-stump', false, [612,613,614]],
    ['gatz-watchtower', false, [440,524]],
    ['gatz-water', false, [259]],
    ['gatz2-snow-burnt', false, [744,746]],
    ['gatz2-snow-burnt', true, [745,747]],
    ['gatz2-snow-watchtower', false, [611]],
    ['house-two-story', false, [583,585]],
    ['lamp-modern', false, [144]],
  ]) for (const id of ids) {
    const { w, h, anchor } = terrainSlots.get(id);
    sprites[id] = art(name, w, h, anchor / h, 0.5, flip);
  }
  // BEGIN NEON WALL ATLAS — generated by tools/make_neon_barriers.py
  [
    263, 264, 265, 266, 267, 268, 278, 279, 280, 281, 282, 283, 287, 288, 289, 290,
    291, 292, 293, 294, 295, 296, 302, 306, 307, 308, 309, 310, 311, 314, 315, 316,
    317, 318, 355, 356, 357, 358, 359, 360, 362, 363, 364, 365, 366, 368, 371, 372,
    373, 374, 375, 376, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386, 387, 388,
    389, 390, 391, 396, 397, 398, 400, 401, 402, 403, 404, 405, 408, 409, 412, 413,
    414, 415, 416, 417, 432, 433, 442, 443, 444, 445, 446, 447, 448, 449, 450, 451,
    452, 454, 473, 474, 475, 476, 477, 478, 480, 481, 482, 487, 488, 489, 490, 491,
    492, 494, 496, 514, 515, 516, 517, 519, 521, 522, 523, 525, 526, 527, 528, 529,
    530, 531, 532, 533, 534, 535, 536, 537, 538, 539, 540, 541, 542, 543, 544, 551,
    552, 553, 554, 555, 556, 557, 558, 559, 560, 561, 562, 564, 566, 606, 607, 608,
    609, 610, 616, 617, 618, 619, 620, 621, 622, 623, 624, 625, 626, 627, 628, 629,
    630, 631, 634, 637, 638, 639, 640, 641, 649, 650, 651, 652, 653, 654, 655, 656,
    657, 659, 665, 666, 670, 671, 672, 673, 674, 675, 677, 679, 686, 687, 688, 689,
    690, 691, 692, 693, 694, 695, 696, 697, 704, 705, 706, 707, 708, 709, 710, 711,
    712, 713, 715, 717, 764, 765, 766, 767, 768, 769, 777, 782, 783, 785, 787, 794,
    795, 800, 801, 803, 805,
  ].forEach((id, index) => {
    const { w, h, anchor } = terrainSlots.get(id);
    sprites[id] = { file: 'neon/wall-atlas.png', w, h, anchor,
      source: [(index % 12) * 108, Math.floor(index / 12) * 99, w * 3, h * 3] };
  });
  // END NEON WALL ATLAS
  sprites['item-score5.png'] = art('muse-item-score5', 28, 14);
  sprites['item-score10.png'] = art('muse-item-score10', 34, 14);
  for (const [kind, icon] of Object.entries({
    '1up': 'extra_mech', bomb: 'emp_nova', fire: 'orbital_strike', time: 'chrono_freeze',
    pow: 'overcharge', shield: 'energy_shield', shield2: 'barrier_wall',
    speed: 'boost', upgrade: 'mech_upgrade',
  })) sprites['item-' + kind + '.png'] = art('icon_' + icon, 25, 25);
  [15,20,35,32].forEach((size, i) => {
    sprites['fx-explosion' + i + '.png'] = art('explosion_plasma_f' + (i + 1), size, size, .78);
  });

  // Visible tread baseline and the supplied muzzle tip, in source pixels.
  // Left-facing art is mirrored in the supplied files.
  function vehicle(name, w, base, heading, muzzle) {
    const sprite = art(name + '_' + headings[heading], w, w, base / 256);
    if (muzzle) sprite.muzzle = [(heading === 1 || heading === 2 ? 256 - muzzle[0] : muzzle[0]) * w / 256,
      muzzle[1] * w / 256];
    return sprite;
  }

  // Muzzles are measured on the trimmed sheets at the Classic draw size.
  // Corrected NW sprites mirror their aligned NE counterparts, with the muzzle mirrored too.
  const musePlayerMuzzles = {
    azure: [
      [null,null,[2,3],[81,3]],
      [null,null,[8,5],[93,5]],
      [null,null,[8,5],[93,5]],
      [[101,54],[3,53],[11,5],[93,5]],
    ],
    crimson: [
      [null,null,[4,4],[76,5]],
      [null,null,[2,4],[90,4]],
      [null,null,[7,6],[85,6]],
      [[96,67],[3,74],[6,7],[92,7]],
    ],
  };
  const museEnemyMuzzles = {
    azure: [
      [[98,63],[3,60],[3,4],[98,3]],
      [[76,47],[2,47],[3,3],[74,3]],
      [[78,53],[3,51],[3,3],[77,4]],
    ],
    crimson: [
      [[100,60],[3,61],[3,4],[98,4]],
      [[76,48],[2,47],[2,3],[75,3]],
      [[77,54],[3,51],[0,4],[77,4]],
    ],
  };
  function museVehicle(name, slot, heading, muzzle) {
    const sprite = art(name + '-' + headings[heading], slot.w, slot.h);
    sprite.muzzle = muzzle.map(pixel => pixel / 3);
    return sprite;
  }

  const players = {};
  const enemies = {};
  const cores = {};
  const shells = {};
  for (const [side, color] of Object.entries(factions)) {
    const playerMuzzles = color === 'azure'
      ? [[208,149],[217,164],[221,136],[231,114]]
      : [[209,151],[219,164],[222,139],[232,117]];
    const baseRear = color === 'azure' ? [191,40] : [137,48];
    players[side] = classic.playerTiers[side].map((slots, tier) => slots.map((slot, heading) => {
      const suppliedMuzzle = musePlayerMuzzles[color][tier - 1]?.[heading];
      if (suppliedMuzzle) return museVehicle('muse-' + color + '-tier' + (tier + 1), slot, heading, suppliedMuzzle);
      const muzzle = heading < 2 ? playerMuzzles[tier] : tier === 0 ? baseRear : null;
      return muzzle ? vehicle(color + '_tier' + (tier + 1), [40,39,42,41][tier], 174 + tier, heading, muzzle) : null;
    }));
    enemies[side] = [44,42,44,42,42,45].map((width, cls) => headings.map((_, heading) => {
      const suppliedMuzzle = museEnemyMuzzles[color][cls - 2]?.[heading];
      if (suppliedMuzzle)
        return museVehicle('muse-' + color + '-enemy' + cls, classic.tanks['enemy' + cls][heading], heading, suppliedMuzzle);
      const muzzle = cls === 5 ? null : heading < 2
        ? (cls === 0 ? [227,169] : [232,142])
        : (cls === 0 ? [227,20] : [220,16]);
      return vehicle(color + '_enemy' + (cls === 5 ? 3 : cls + 1), width, 176, heading, muzzle);
    }));

    // The two original HQ tiles share a depth and meet at the center of the HQ footprint.
    cores[side] = {
      334: { ...art('core_' + color, 36, 52, 227 / 256), source: [0,0,128,256] },
      335: { ...art('core_' + color, 36, 52, 227 / 256), source: [128,0,128,256] },
    };
    shells[side] = {};
    for (const [damage, width, visibleWidth] of [[1,26,76],[2,38,101],[4,54,120]]) {
      const size = width / visibleWidth;
      const tier = damage === 4 ? 3 : damage;
      shells[side][damage] = { file: 'neon/bullet_' + color + '_plasma' + tier + '_se.png',
        w: 224 * size, h: 144 * size, headX: 112 * size, headY: 72 * size, axisAngle: Math.atan(.5) };
    }
  }

  return { names, sprites, players, enemies, cores, shells };
})();
