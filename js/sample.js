/* 예제 캐릭터 파츠를 코드로 그려서 생성 (32×32) */
(function (global) {
  'use strict';
  const S = 32;
  const C = {
    out: '#141828', skin: '#ffd6aa', skinD: '#e9b98a', hair: '#5a3824', hairL: '#7a4e32',
    shirt: '#2f6fed', shirtD: '#1f55c9', pants: '#283046', shoe: '#141828', eye: '#141828', white: '#ffffff'
  };

  function make(draw) {
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const g = c.getContext('2d');
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    draw(R);
    return c.toDataURL('image/png');
  }

  function body(dir, legPhase, breath) {
    return make(R => {
      // 다리
      const l = [0, 2, 0, -2][legPhase];
      if (dir === 'down' || dir === 'up') {
        R(12, 23, 3, 5 - Math.max(0, l), C.pants); R(17, 23, 3, 5 - Math.max(0, -l), C.pants);
        R(12, 28 - Math.max(0, l), 3, 1, C.shoe); R(17, 28 - Math.max(0, -l), 3, 1, C.shoe);
      } else {
        R(14 + l, 23, 3, 5, C.pants); R(15 - l, 23, 3, 5, C.pants);
        R(14 + l, 28, 3, 1, C.shoe); R(15 - l, 28, 3, 1, C.shoe);
      }
      // 몸통
      R(10, 15, 12, 9, C.out); R(11, 16, 10, 7, C.shirt); R(11, 21, 10, 2, C.shirtD);
      // 팔
      const a = breath ? 1 : 0;
      if (dir === 'down' || dir === 'up') {
        R(8, 16 + a, 2, 6, C.out); R(22, 16 + a, 2, 6, C.out);
        R(8, 21 + a, 2, 1, C.skin); R(22, 21 + a, 2, 1, C.skin);
      } else {
        const x = dir === 'left' ? 16 : 14;
        R(x, 17 + a, 2, 6, C.shirtD); R(x, 22 + a, 2, 1, C.skin);
      }
    });
  }

  function face(dir) {
    return make(R => {
      R(9, 4, 14, 12, C.out); R(10, 5, 12, 10, C.skin); R(10, 13, 12, 2, C.skinD);
      if (dir === 'left') R(8, 9, 1, 3, C.skin);
      if (dir === 'right') R(23, 9, 1, 3, C.skin);
    });
  }

  function eyes(dir, closed) {
    return make(R => {
      const h = closed ? 1 : 2, y = closed ? 11 : 10;
      if (dir === 'down') { R(13, y, 2, h, C.eye); R(18, y, 2, h, C.eye); }
      if (dir === 'left') { R(11, y, 2, h, C.eye); }
      if (dir === 'right') { R(19, y, 2, h, C.eye); }
    });
  }

  function hair(dir) {
    return make(R => {
      if (dir === 'up') { R(9, 4, 14, 11, C.out); R(10, 5, 12, 9, C.hair); R(12, 6, 6, 1, C.hairL); return; }
      R(9, 3, 14, 5, C.out); R(10, 4, 12, 4, C.hair); R(12, 5, 5, 1, C.hairL);
      if (dir === 'left') { R(17, 7, 5, 3, C.hair); }
      if (dir === 'right') { R(10, 7, 5, 3, C.hair); }
      if (dir === 'down') { R(10, 8, 3, 1, C.hair); }
    });
  }

  // 모양 2: 금발 긴 머리
  function hair2(dir) {
    const H = '#e8b64c', HL = '#f6d88a';
    return make(R => {
      if (dir === 'up') { R(8, 4, 16, 15, C.out); R(9, 5, 14, 13, H); R(12, 6, 6, 1, HL); return; }
      R(8, 3, 16, 5, C.out); R(9, 4, 14, 4, H); R(12, 5, 6, 1, HL);
      if (dir === 'down') { R(8, 7, 3, 11, H); R(21, 7, 3, 11, H); }
      if (dir === 'left') { R(16, 7, 8, 11, H); }
      if (dir === 'right') { R(8, 7, 8, 11, H); }
    });
  }

  function sideHair(dir) {
    return make(R => {
      if (dir === 'down') { R(9, 7, 2, 6, C.hair); R(21, 7, 2, 6, C.hair); }
      if (dir === 'up') { R(9, 13, 14, 2, C.hair); }
      if (dir === 'left') { R(19, 8, 3, 7, C.hair); R(18, 14, 2, 1, C.hairL); }
    });
  }

  /** 파츠 데이터 반환: [{name, frames:{state:{dir:[dataURL]}}, variants?:[추가 모양 frames]}] (앞쪽 레이어가 먼저) */
  function build() {
    const D = ['down', 'up', 'left', 'right'];
    const per = fn => Object.fromEntries(D.map(d => [d, fn(d)]).filter(([, v]) => v.length));
    return [
      { name: '눈', frames: { idle: per(d => d === 'up' ? [] : [eyes(d, false), eyes(d, false), eyes(d, false), eyes(d, true)]) } },
      { name: '머리', frames: { idle: per(d => [hair(d)]) }, variants: [{ idle: per(d => [hair2(d)]) }] },
      { name: '옆머리', frames: { idle: per(d => d === 'right' ? [] : [sideHair(d)]) } },
      { name: '얼굴', frames: { idle: per(d => [face(d)]) } },
      { name: '옷', frames: {
        idle: per(d => [body(d, 0, false), body(d, 0, true)]),
        walk: per(d => [0, 1, 2, 3].map(i => body(d, i, false)))
      } }
    ];
  }

  global.SampleCharacter = { build, size: S };
})(window);
