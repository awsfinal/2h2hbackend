// 경복궁 건물 폴리곤 데이터 (간단한 좌표 기반)
const buildings = [
  {
    name: '흠경각',
    coordinates: {
      lat: 37.5797,
      lng: 126.9765,
      radius: 0.0005 // 약 50m 반경
    }
  },
  {
    name: '근정전',
    coordinates: {
      lat: 37.5788,
      lng: 126.9770,
      radius: 0.0008
    }
  },
  {
    name: '경회루',
    coordinates: {
      lat: 37.5802,
      lng: 126.9768,
      radius: 0.0006
    }
  },
  {
    name: '강녕전',
    coordinates: {
      lat: 37.5792,
      lng: 126.9773,
      radius: 0.0005
    }
  },
  {
    name: '교태전',
    coordinates: {
      lat: 37.5795,
      lng: 126.9775,
      radius: 0.0005
    }
  }
];

function checkLocation(latitude, longitude) {
  console.log(`🏛️ 폴리곤 검색: 위치 ${latitude}, ${longitude}`);
  
  for (const building of buildings) {
    const distance = Math.sqrt(
      Math.pow(latitude - building.coordinates.lat, 2) + 
      Math.pow(longitude - building.coordinates.lng, 2)
    );
    
    console.log(`🔍 폴리곤 체크: ${building.name}`);
    console.log(`   GPS: ${latitude}, ${longitude}`);
    
    if (distance <= building.coordinates.radius) {
      console.log(`   결과: ✅ 내부`);
      console.log(`🎯 폴리곤 매칭 성공: ${building.name}`);
      return {
        name: building.name,
        isInside: true,
        distance: distance
      };
    } else {
      console.log(`   결과: ❌ 외부`);
    }
  }
  
  console.log('⚠️ 매칭되는 건물 없음');
  return null;
}

module.exports = {
  checkLocation
};
