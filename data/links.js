const LINKS = [
  {
    title: "매물 보기",
    items: [
      {
        name: "다방",
        note: a => `${a.name} 주변 원룸·투룸 지도가 열립니다.`,
        url: a => `https://www.dabangapp.com/map/onetwo?m_lat=${a.at[0]}&m_lng=${a.at[1]}&m_zoom=15`,
      },
      {
        name: "직방",
        note: a => `원룸 지도에서 ‘${a.name}’을 검색하세요.`,
        url: () => "https://www.zigbang.com/home/oneroom/map",
      },
      { name: "당근부동산", note: a => `지도에서 ‘${a.name}’을 검색하세요.`, url: () => "https://realty.daangn.com/" },
      { name: "네이버 부동산", note: a => `첫 화면에서 ‘${a.name}’을 검색하세요.`, url: () => "https://land.naver.com/" },
    ],
  },
  {
    title: "공인중개사 찾기",
    items: [
      {
        name: "카카오맵",
        note: a => `${a.gu} ${a.name} 공인중개사 검색 결과가 열립니다.`,
        url: a => `https://map.kakao.com/link/search/${encodeURIComponent(`${a.gu} ${a.name} 공인중개사`)}`,
      },
      {
        name: "서울부동산정보광장",
        note: a => `등록된 중개사무소인지 확인합니다. ${a.gu}를 고르고 상호를 찾으세요.`,
        url: () => "https://land.seoul.go.kr/land/broker/brokerInfo.do",
      },
    ],
  },
  {
    title: "안전 정보 확인",
    items: [
      {
        name: "성범죄자 알림e",
        note: () => "공식 사이트에서 직접 확인하세요. 열람한 정보를 인터넷에 올리는 것은 법으로 금지되어 있습니다.",
        url: () => "https://www.sexoffender.go.kr/",
      },
    ],
  },
];
