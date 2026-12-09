/* =========================================================================
 * data.js — 2026학위복_통합.xlsx 「통합리스트」 시트 M~Q열(케어수량)에서 추출한
 *            학부/학과별 보유수량 시드 데이터
 * -------------------------------------------------------------------------
 *  · 학생 개인정보(명단·학번·휴대폰·메일)는 이 파일에 전혀 포함되지 않습니다.
 *  · 16개 재고 블록 합계 = 보유 455벌 (S 34 / M 205 / L 190 / XL 26)
 *    → 엑셀 하단 '총 케어서비스 현황(기계공학부 제외)' 합계와 일치 확인.
 *  · 한 벌의 재고를 여러 학과가 함께 쓰는 경우(나노과학기술대학 5개 전공,
 *    원예생명과학과·원예생명과학과(재직자))는 pools 의 majors 배열로 묶었습니다.
 * ========================================================================= */
window.UG_SEED = {
  version: 1,
  source: '2026학위복_통합.xlsx · 통합리스트 · M~Q열 케어수량',
  pools: [
    {
      id: 'A',
      college: '자연과학대학',
      name: '통계학과',
      abbr: '통계',
      majors: ['통계학과'],
      stock: { S: 2, M: 9, L: 7, XL: 2 },
      note: ''
    },
    {
      id: 'C',
      college: '공과대학',
      name: '전기전자공학부 전기공학전공',
      abbr: '전기',
      majors: ['전기전자공학부 전기공학전공'],
      stock: { S: 3, M: 11, L: 11, XL: 1 },
      note: ''
    },
    {
      id: 'D',
      college: '공과대학',
      name: '전자공학전공',
      abbr: '전자',
      majors: ['전자공학전공'],
      stock: { S: 3, M: 27, L: 24, XL: 1 },
      note: ''
    },
    {
      id: 'E',
      college: '공과대학',
      name: '재료공학부',
      abbr: '재료',
      majors: ['재료공학부'],
      stock: { S: 1, M: 44, L: 41, XL: 2 },
      note: ''
    },
    {
      id: 'F',
      college: '예술대학',
      name: '예술문화영상학과',
      abbr: '영상',
      majors: ['예술문화영상학과'],
      stock: { S: 2, M: 10, L: 10, XL: 3 },
      note: ''
    },
    {
      id: 'G',
      college: '예술대학',
      name: '디자인학과',
      abbr: '디자인',
      majors: ['디자인학과'],
      stock: { S: 3, M: 13, L: 10, XL: 1 },
      note: ''
    },
    {
      id: 'H',
      college: '나노과학기술대학',
      name: '나노과학기술대학 (5개 전공 공용)',
      abbr: '나노',
      majors: [
        '나노메카트로닉스공학과',
        '나노에너지공학과',
        '광메카트로닉스공학과',
        '나노융합기술학과',
        '인지메카트로닉스공학과'
      ],
      stock: { S: 5, M: 29, L: 30, XL: 4 },
      note: '나노과학기술대학 5개 전공이 한 벌의 재고를 함께 사용합니다. (엑셀 원본 표기: 나도과학기술대학)',
      noteEn: 'The five majors of the College of Nanoscience and Nanotechnology share one stock of gowns.'
    },
    {
      id: 'I',
      college: '생명자원과학대학',
      name: '식물생명과학과',
      abbr: '식물',
      majors: ['식물생명과학과'],
      stock: { S: 1, M: 4, L: 4, XL: 1 },
      note: ''
    },
    {
      id: 'J',
      college: '생명자원과학대학',
      name: '식품공학과',
      abbr: '식품',
      majors: ['식품공학과'],
      stock: { S: 4, M: 8, L: 6, XL: 2 },
      note: ''
    },
    {
      id: 'K',
      college: '생명자원과학대학',
      name: 'IT 응용공학과',
      abbr: 'IT',
      majors: ['IT 응용공학과'],
      stock: { S: 1, M: 9, L: 10, XL: 1 },
      note: ''
    },
    {
      id: 'L',
      college: '생명자원과학대학',
      name: '바이오환경에너지학과',
      abbr: '바이오',
      majors: ['바이오환경에너지학과'],
      stock: { S: 3, M: 8, L: 7, XL: 2 },
      note: ''
    },
    {
      id: 'M',
      college: '생명자원과학대학',
      name: '식품자원경제학과',
      abbr: '식자',
      majors: ['식품자원경제학과'],
      stock: { S: 1, M: 4, L: 4, XL: 1 },
      note: ''
    },
    {
      id: 'N',
      college: '생명자원과학대학',
      name: '원예생명과학과 (재직자 포함)',
      abbr: '원예',
      majors: ['원예생명과학과', '원예생명과학과(재직자)'],
      stock: { S: 1, M: 4, L: 4, XL: 1 },
      note: '원예생명과학과와 원예생명과학과(재직자)가 한 벌의 재고를 함께 사용합니다.',
      noteEn: 'Horticultural Bioscience and Horticultural Bioscience (working students) share one stock of gowns.'
    },
    {
      id: 'O',
      college: '인문대학',
      name: '고고학과',
      abbr: '고고',
      majors: ['고고학과'],
      stock: { S: 1, M: 6, L: 5, XL: 1 },
      note: ''
    },
    {
      id: 'P',
      college: '인문대학',
      name: '불어불문학과',
      abbr: '불문',
      majors: ['불어불문학과'],
      stock: { S: 1, M: 7, L: 6, XL: 1 },
      note: ''
    },
    {
      id: 'Q',
      college: '인문대학',
      name: '국어국문학',
      abbr: '국문',
      majors: ['국어국문학'],
      stock: { S: 2, M: 12, L: 11, XL: 2 },
      note: ''
    }
  ]
};
