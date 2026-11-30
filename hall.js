'use strict';

// All dimensions use the map's percentage coordinates, including the player's visible body.
const PLAYER_WIDTH = 4.2;
const PLAYER_HEIGHT = 8.2;
const WALL_MARGIN = .55;
const DOOR_WIDTH = 7.2;
const [, HALL_TOP, , HALL_HEIGHT] = FLOOR_PLAN.corridor;
const HALL_BOTTOM = HALL_TOP + HALL_HEIGHT;
const HALL_LANE = (HALL_TOP + PLAYER_HEIGHT + HALL_BOTTOM) / 2;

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

function canStand(x, y) {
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
  return {
    x: clamp(x, left + padding + PLAYER_WIDTH / 2, left + width - padding - PLAYER_WIDTH / 2),
    y: clamp(y, top + padding + PLAYER_HEIGHT, top + height - padding)
  };
}

function walkingRoute(destination, room) {
  const { x, y } = state.player;
  const origin = walkRegion(x, y) || state.currentRoom;
  const current = [x, y];
  const target = [destination.x, destination.y];
  if (origin === room && origin !== 'corridor') {
    const interior = safeRoomPoint(x, y, origin);
    return [current, [x, interior.y], target];
  }
  const fromDoor = origin === 'corridor' ? x : ROOM_POSITIONS[origin].x;
  const toDoor = room === 'corridor' ? destination.x : ROOM_POSITIONS[room].x;
  return [current, [fromDoor, y], [fromDoor, HALL_LANE], [toDoor, HALL_LANE], [toDoor, destination.y], target];
}

const STAFF_LINES = [
  ['劳驾，主会场怎么走？', '早安，特使先生。主会场在通廊北侧，正中间那道门。'],
  ['多谢。宴会厅也在这一层吗？', '就在通廊西端南侧。穿过那道门，您会看见两张圆桌。'],
  ['早安。请问新闻发布厅在哪一边？', '沿通廊向东走，尽头右手边就是。']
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

function speakWithHallStaff() {
  const [question, answer] = STAFF_LINES[hallStaff.exchange % STAFF_LINES.length];
  hallStaff.exchange += 1;
  $('#staffQuestion').textContent = question;
  $('#staffAnswer').textContent = answer;
  $('#staffExchange').hidden = false;
  clearTimeout(staffMessageTimer);
  staffMessageTimer = setTimeout(clearStaffExchange, 7500);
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
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastFrame;
  function patrol(now) {
    const elapsed = Math.min(40, now - (lastFrame ?? now));
    lastFrame = now;
    if (canExplore()) {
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
    } else {
      hallStaff.near = false;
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
