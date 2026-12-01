'use strict';

// All dimensions use the map's percentage coordinates, including the player's visible body.
const PLAYER_WIDTH = 4.2;
const PLAYER_HEIGHT = 8.2;
const WALL_MARGIN = .55;
const DOOR_WIDTH = 7.2;
const [, HALL_TOP, , HALL_HEIGHT] = FLOOR_PLAN.corridor;
const HALL_BOTTOM = HALL_TOP + HALL_HEIGHT;
const HALL_LANE = (HALL_TOP + PLAYER_HEIGHT + HALL_BOTTOM) / 2;

const DINING_AISLE = FLOOR_PLAN.dining[0] + FLOOR_PLAN.dining[2] / 2;
// These bounds include the chairs in the banquet floor art.
const DINING_TABLES = [
  { left: 2.7, right: 9.5, top: 71.4, bottom: 84.6 },
  { left: 15.5, right: 22.3, top: 71.4, bottom: 84.6 }
];
const DINING_NORTH = 71.15;
const DINING_SOUTH = 93.05;

const DOORWAYS = Object.entries(FLOOR_PLAN)
  .filter(([id]) => id !== 'corridor')
  .map(([id, [left, top, width, height]]) => {
    const center = left + width / 2;
    const northOfHall = top < HALL_TOP;
    return {
      id, center,
      top: northOfHall ? top + height : HALL_BOTTOM,
      bottom: northOfHall ? HALL_TOP : top
    };
  });

const WALKABLE_FLOORS = [
  ...Object.values(FLOOR_PLAN).map(([left, top, width, height]) => ({
    left: left + WALL_MARGIN, right: left + width - WALL_MARGIN,
    top: top + WALL_MARGIN, bottom: top + height - WALL_MARGIN
  })),
  ...DOORWAYS.map(door => ({
    left: door.center - DOOR_WIDTH / 2 + .3, right: door.center + DOOR_WIDTH / 2 - .3,
    top: door.top - WALL_MARGIN, bottom: door.bottom + WALL_MARGIN
  }))
].sort((a, b) => a.top - b.top);

function crossesDiningFurniture([x1, y1], [x2, y2]) {
  const left = Math.min(x1, x2) - PLAYER_WIDTH / 2;
  const right = Math.max(x1, x2) + PLAYER_WIDTH / 2;
  const top = Math.min(y1, y2) - PLAYER_HEIGHT;
  const bottom = Math.max(y1, y2);
  return DINING_TABLES.some(table =>
    right > table.left && left < table.right && bottom > table.top && top < table.bottom);
}

function canStand(x, y) {
  const point = [x, y];
  if (crossesDiningFurniture(point, point)) return false;
  const left = x - PLAYER_WIDTH / 2;
  const right = x + PLAYER_WIDTH / 2;
  let covered = y - PLAYER_HEIGHT;
  for (const floor of WALKABLE_FLOORS) {
    if (floor.top > covered) break;
    if (left < floor.left || right > floor.right || floor.bottom < covered) continue;
    covered = floor.bottom;
    if (covered >= y) return true;
  }
  return false;
}

function walkRegion(x, y) {
  for (const [id, [left, top, width, height]] of Object.entries(FLOOR_PLAN)) {
    if (x >= left && x <= left + width && y >= top && y <= top + height) return id;
  }
  return DOORWAYS.some(door => Math.abs(door.center - x) <= DOOR_WIDTH / 2 &&
    y >= door.top && y <= door.bottom) ? 'corridor' : null;
}

function safeRoomPoint(x, y, room) {
  const [left, top, width, height] = FLOOR_PLAN[room];
  const padding = WALL_MARGIN + .05;
  x = clamp(x, left + padding + PLAYER_WIDTH / 2, left + width - padding - PLAYER_WIDTH / 2);
  y = clamp(y, top + padding + PLAYER_HEIGHT, top + height - padding);
  if (room === 'dining' && crossesDiningFurniture([x, y], [x, y])) {
    const clearFloor = [[x, DINING_NORTH], [x, DINING_SOUTH], [DINING_AISLE, y]];
    [x, y] = clearFloor.reduce((nearest, point) =>
      Math.hypot(point[0] - x, point[1] - y) < Math.hypot(nearest[0] - x, nearest[1] - y) ? point : nearest);
  }
  return { x, y };
}

function diningRoute(start, target) {
  const [x, y] = start;
  const [targetX, targetY] = target;
  const paths = [
    [start, [targetX, y], target],
    [start, [x, targetY], target],
    [start, [DINING_AISLE, y], [DINING_AISLE, targetY], target]
  ];
  return paths.find(path => path.slice(1).every((point, i) => !crossesDiningFurniture(path[i], point)));
}

function walkingRoute(destination, room) {
  const { x, y } = state.player;
  const origin = walkRegion(x, y) || state.currentRoom;
  const current = [x, y];
  const target = [destination.x, destination.y];
  const diningEntrance = [DINING_AISLE, DINING_NORTH];
  const hallEnd = [DINING_AISLE, HALL_LANE];
  if (origin === 'dining' && room === 'dining') {
    const entry = [x, safeRoomPoint(x, y, origin).y];
    return [current, ...diningRoute(entry, target)];
  }
  if (origin === room && origin !== 'corridor') {
    const interior = safeRoomPoint(x, y, origin);
    return [current, [x, interior.y], target];
  }
  const fromDoor = origin === 'corridor' ? x : ROOM_POSITIONS[origin].x;
  const toDoor = room === 'corridor' ? destination.x : ROOM_POSITIONS[room].x;
  const departure = origin === 'dining'
    ? [...diningRoute(current, diningEntrance), hallEnd]
    : [current, [fromDoor, y], [fromDoor, HALL_LANE]];
  const arrival = room === 'dining'
    ? [hallEnd, ...diningRoute(diningEntrance, target)]
    : [[toDoor, HALL_LANE], [toDoor, destination.y], target];
  return [...departure, ...arrival];
}

const STAFF_LINES = [
  ['劳驾，主会场怎么走？', '早安，特使先生。主会场在通廊北侧，正中间那道门。'],
  ['多谢。宴会厅也在这一层吗？', '就在通廊西端南侧。穿过那道门，您会看见两张圆桌。'],
  ['早安。请问新闻发布厅在哪一边？', '沿通廊向东走，尽头右手边就是。']
];

// Fictional guests, speaking from their June 1919 perspectives.
const DINING_GUESTS = [
  {
    id: 'nurse', x: 7.3, y: DINING_NORTH, name: '卡米耶·莫罗 · 法国战地护士',
    lines: ['停战以后，您还在照料那些伤员吗？',
      '还在。昨晚一辆手推车在病房外压过石板，有个小伙子一下子钻到了床底。公报上说战争已经结束，他大概还得再等些日子。']
  },
  {
    id: 'aide', x: 6.1, y: DINING_SOUTH, name: '扬·杰林斯基 · 波兰代表团随员',
    lines: ['您怎么看威尔逊总统在但泽问题上的态度？',
      '他支持波兰有通海的路，但但泽按草案要成自由市。我把地图带来，是想问一句：将来我们的煤到了码头，通行出了纠纷，该找谁？']
  },
  {
    id: 'engineer', x: 18.9, y: DINING_SOUTH, name: '埃米尔·朗贝尔 · 比利时铁路工程师',
    lines: ['您希望和会先解决哪件事？',
      '先把车皮还齐吧。停战后我们接收了一批，够用的还是太少。赔款归谁、什么时候付，代表们可以慢慢谈。列日的货站每天都得发车。']
  }
];

const hallStaff = { x: 50, direction: 1, near: false, exchange: 0, waitUntil: 0 };
let staffMessageTimer;

function clearStaffExchange() {
  clearTimeout(staffMessageTimer);
  $('#staffExchange').hidden = true;
}

function staffNearby() {
  return state.currentRoom === 'corridor' &&
    Math.abs(state.player.x - hallStaff.x) <= 4.6 &&
    Math.abs(state.player.y - HALL_LANE) <= 2.5;
}

function showFloorExchange(name, [question, answer]) {
  $('#staffQuestion').textContent = question;
  $('#staffSpeaker').textContent = name;
  $('#staffAnswer').textContent = answer;
  $('#staffExchange').hidden = false;
  clearTimeout(staffMessageTimer);
  staffMessageTimer = setTimeout(clearStaffExchange, 7500);
}

function speakWithHallStaff() {
  showFloorExchange('通廊侍者', STAFF_LINES[hallStaff.exchange % STAFF_LINES.length]);
  hallStaff.exchange += 1;
}

function diningGuestNearby() {
  if (state.currentRoom !== 'dining') return;
  return DINING_GUESTS.find(guest =>
    Math.abs(state.player.x - guest.x) <= 4 && Math.abs(state.player.y - guest.y) <= 2);
}

function speakWithNearbyFloorNpc() {
  if (staffNearby()) {
    speakWithHallStaff();
    return true;
  }
  const guest = diningGuestNearby();
  if (!guest) return false;
  showFloorExchange(guest.name, guest.lines);
  return true;
}

function setupHall() {
  dom.map.style.setProperty('--figure-width', PLAYER_WIDTH + '%');
  dom.map.style.setProperty('--figure-height', PLAYER_HEIGHT + '%');
  const doors = $('.map-connectors path');
  doors.style.strokeWidth = DOOR_WIDTH;
  doors.setAttribute('d', DOORWAYS.map(door =>
    `M ${door.center} ${door.top - WALL_MARGIN} V ${door.bottom + WALL_MARGIN}`).join(' '));

  const usher = $('#hallUsher');
  const exchange = $('#staffExchange');
  usher.style.top = HALL_LANE + '%';
  for (const guest of DINING_GUESTS) {
    const button = $(`[data-dining-guest="${guest.id}"]`);
    button.style.left = guest.x + '%';
    button.style.top = guest.y + '%';
    button.setAttribute('aria-label', `与${guest.name}交谈`);
    button.title = guest.name;
    button.addEventListener('click', () => {
      if (!canExplore() || movementFrame !== null) return;
      if (diningGuestNearby() === guest) {
        showFloorExchange(guest.name, guest.lines);
        return;
      }
      const offset = guest.x < DINING_AISLE ? 3.5 : -3.5;
      movePlayerTo(guest.x + offset, guest.y, 'dining');
    });
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastFrame;
  let lastGuest;
  let lastRoom;
  function patrol(now) {
    const elapsed = Math.min(40, now - (lastFrame ?? now));
    lastFrame = now;
    if (canExplore()) {
      if (lastRoom && lastRoom !== state.currentRoom && !exchange.hidden) clearStaffExchange();
      lastRoom = state.currentRoom;
      if (!reducedMotion.matches && !staffNearby() &&
        now >= hallStaff.waitUntil && !usher.matches(':hover, :focus-visible')) {
        hallStaff.x = clamp(hallStaff.x + hallStaff.direction * elapsed * .005, 20, 80);
        if (hallStaff.x === 20 || hallStaff.x === 80) {
          hallStaff.direction *= -1;
          hallStaff.waitUntil = now + 1200;
        }
      }
      usher.style.left = hallStaff.x + '%';
      const near = staffNearby();
      if (near && !hallStaff.near && exchange.hidden) speakWithHallStaff();
      hallStaff.near = near;
      const guest = diningGuestNearby();
      if (guest && guest !== lastGuest) showFloorExchange(guest.name, guest.lines);
      lastGuest = guest;
    } else {
      hallStaff.near = false;
      lastGuest = null;
      lastRoom = null;
      if (!exchange.hidden) clearStaffExchange();
    }
    requestAnimationFrame(patrol);
  }

  usher.addEventListener('click', () => {
    if (!canExplore() || movementFrame !== null) return;
    if (staffNearby()) {
      speakWithHallStaff();
      return;
    }
    hallStaff.waitUntil = performance.now() + 1800;
    movePlayerTo(hallStaff.x, HALL_LANE, 'corridor', () => {
      if (exchange.hidden) speakWithHallStaff();
    });
  });
  requestAnimationFrame(patrol);
}
