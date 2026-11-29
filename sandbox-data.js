'use strict';

const DIPLOMACY_FILES = [
  {
    id: 'rhine', record: 'FRUS_06_d42', volume: '06', document: 'd42',
    day: 2, room: 'france', date: '1919-06-13',
    title: '莱茵占领公约草案',
    summary: '四人会议审议莱茵占领公约草案，并讨论盟国民事委员会与军事当局的权限。',
    task: '划清监督权限', proposal: '明确民事监督与驻军的分工，给共同监督留出空间。',
    effects: { security: 5, allies: 4, domestic: -4 }
  },
  {
    id: 'reply', record: 'FRUS_13_d2', volume: '13', document: 'd2',
    day: 1, room: 'britain', date: '1919-06-16',
    title: '协约国答复的递交函',
    summary: '递交函随附协约国对和平条件异议的答复，并要求德国在限定时间内宣布是否准备签署。',
    task: '设置定期复核', proposal: '保留签字期限，但提议在执行期间定期复核有争议的条件。',
    effects: { acceptance: 7, security: -4, domestic: -2 }
  },
  {
    id: 'shandong', record: 'FRUS_06_d57', volume: '06', document: 'd57',
    day: 3, room: 'china', date: '1919-06-21',
    title: '四人会议纪要中的山东问题',
    summary: '四人会议在处理德国照会的同时，批准了关于山东问题的拟答复。此处是大国会议记录，不能代表中国代表团的立场。',
    task: '把异议纳入记录', proposal: '请秘书处单列山东问题上的异议，作为随草案递交的记录。',
    effects: { legitimacy: 8, allies: -4 }
  },
  {
    id: 'signature', record: 'FRUS_06_d85', volume: '06', document: 'd85',
    date: '1919-06-28', title: '签字后的会议记录',
    summary: '原文件记载凡尔赛签字后召开的会议，可用于对照真实程序与本局结果。'
  }
];

const BRIEF_LIMIT = 2;

const FLOOR_PLAN = {
  france: [1, 8, 18, 33, '法国会场'], britain: [21, 8, 18, 33, '英国会场'],
  main: [41, 8, 18, 33, '主会场'], america: [61, 8, 18, 33, '美国会场'],
  china: [81, 8, 18, 33, '中国会场'], corridor: [1, 45, 98, 12, '中央通廊'],
  dining: [1, 62, 23, 32, '宴会厅'], italy: [26, 62, 23, 32, '意大利会场'],
  garden: [51, 62, 23, 32, '花园'], press: [76, 62, 23, 32, '新闻发布厅']
};
