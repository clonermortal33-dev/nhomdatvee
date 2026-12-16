import { useSyncExternalStore } from 'react';

export const CITIES = [
  { name: 'Hà Nội', code: 'HAN', airport: 'Sân bay Nội Bài', region: 'Miền Bắc', type: 'Nội địa', emoji: '🏛️' },
  { name: 'TP. Hồ Chí Minh', code: 'SGN', airport: 'Sân bay Tân Sơn Nhất', region: 'Miền Nam', type: 'Nội địa', emoji: '🌆' },
  { name: 'Đà Nẵng', code: 'DAD', airport: 'Sân bay Đà Nẵng', region: 'Miền Trung', type: 'Nội địa', emoji: '🌊' },
  { name: 'Phú Quốc', code: 'PQC', airport: 'Sân bay Phú Quốc', region: 'Miền Nam', type: 'Nội địa', emoji: '🏝️' },
  { name: 'Nha Trang', code: 'CXR', airport: 'Sân bay Cam Ranh', region: 'Miền Trung', type: 'Nội địa', emoji: '⛱️' },
  { name: 'Cần Thơ', code: 'VCA', airport: 'Sân bay Cần Thơ', region: 'Miền Nam', type: 'Nội địa', emoji: '🌿' },
  { name: 'Đà Lạt', code: 'DLI', airport: 'Sân bay Liên Khương', region: 'Tây Nguyên', type: 'Nội địa', emoji: '🌲' },
  { name: 'Huế', code: 'HUI', airport: 'Sân bay Phú Bài', region: 'Miền Trung', type: 'Nội địa', emoji: '🏯' },
  { name: 'Vinh', code: 'VII', airport: 'Sân bay Vinh', region: 'Miền Trung', type: 'Nội địa', emoji: '🌤️' },
  { name: 'Đồng Hới', code: 'VDH', airport: 'Sân bay Đồng Hới', region: 'Miền Trung', type: 'Nội địa', emoji: '🪨' },
  { name: 'Thanh Hóa', code: 'THD', airport: 'Sân bay Thọ Xuân', region: 'Miền Bắc', type: 'Nội địa', emoji: '🌾' },
  { name: 'Hải Phòng', code: 'HPH', airport: 'Sân bay Cát Bi', region: 'Miền Bắc', type: 'Nội địa', emoji: '⚓' },
  { name: 'Hạ Long', code: 'VDO', airport: 'Sân bay Vân Đồn', region: 'Miền Bắc', type: 'Nội địa', emoji: '⛰️' },
  { name: 'Pleiku', code: 'PXU', airport: 'Sân bay Pleiku', region: 'Tây Nguyên', type: 'Nội địa', emoji: '🌳' },
  { name: 'Buôn Ma Thuột', code: 'BMV', airport: 'Sân bay Buôn Ma Thuột', region: 'Tây Nguyên', type: 'Nội địa', emoji: '☕' },
  { name: 'Quy Nhơn', code: 'UIH', airport: 'Sân bay Phù Cát', region: 'Miền Trung', type: 'Nội địa', emoji: '🏖️' },
  { name: 'Tuy Hòa', code: 'TBB', airport: 'Sân bay Tuy Hòa', region: 'Miền Trung', type: 'Nội địa', emoji: '🌅' },
  { name: 'Chu Lai', code: 'VCL', airport: 'Sân bay Chu Lai', region: 'Miền Trung', type: 'Nội địa', emoji: '🌴' },
  { name: 'Điện Biên', code: 'DIN', airport: 'Sân bay Điện Biên Phủ', region: 'Miền Bắc', type: 'Nội địa', emoji: '🏞️' },
  { name: 'Côn Đảo', code: 'VCS', airport: 'Sân bay Côn Đảo', region: 'Miền Nam', type: 'Nội địa', emoji: '🐚' },

  { name: 'Bangkok', code: 'BKK', airport: 'Sân bay Suvarnabhumi', region: 'Thái Lan', type: 'Quốc tế', emoji: '🇹🇭' },
  { name: 'Phuket', code: 'HKT', airport: 'Sân bay Phuket', region: 'Thái Lan', type: 'Quốc tế', emoji: '🇹🇭' },
  { name: 'Chiang Mai', code: 'CNX', airport: 'Sân bay Chiang Mai', region: 'Thái Lan', type: 'Quốc tế', emoji: '🇹🇭' },
  { name: 'Singapore', code: 'SIN', airport: 'Sân bay Changi', region: 'Singapore', type: 'Quốc tế', emoji: '🇸🇬' },
  { name: 'Kuala Lumpur', code: 'KUL', airport: 'Sân bay Kuala Lumpur', region: 'Malaysia', type: 'Quốc tế', emoji: '🇲🇾' },
  { name: 'Jakarta', code: 'CGK', airport: 'Sân bay Soekarno–Hatta', region: 'Indonesia', type: 'Quốc tế', emoji: '🇮🇩' },
  { name: 'Bali', code: 'DPS', airport: 'Sân bay Ngurah Rai', region: 'Indonesia', type: 'Quốc tế', emoji: '🇮🇩' },
  { name: 'Manila', code: 'MNL', airport: 'Sân bay Ninoy Aquino', region: 'Philippines', type: 'Quốc tế', emoji: '🇵🇭' },
  { name: 'Cebu', code: 'CEB', airport: 'Sân bay Mactan–Cebu', region: 'Philippines', type: 'Quốc tế', emoji: '🇵🇭' },
  { name: 'Phnom Penh', code: 'KTI', airport: 'Sân bay Techo', region: 'Campuchia', type: 'Quốc tế', emoji: '🇰🇭' },
  { name: 'Siem Reap', code: 'SAI', airport: 'Sân bay Siem Reap–Angkor', region: 'Campuchia', type: 'Quốc tế', emoji: '🇰🇭' },
  { name: 'Viêng Chăn', code: 'VTE', airport: 'Sân bay Wattay', region: 'Lào', type: 'Quốc tế', emoji: '🇱🇦' },
  { name: 'Yangon', code: 'RGN', airport: 'Sân bay Yangon', region: 'Myanmar', type: 'Quốc tế', emoji: '🇲🇲' },
  { name: 'Hồng Kông', code: 'HKG', airport: 'Sân bay quốc tế Hồng Kông', region: 'Hồng Kông', type: 'Quốc tế', emoji: '🇭🇰' },
  { name: 'Ma Cao', code: 'MFM', airport: 'Sân bay quốc tế Ma Cao', region: 'Ma Cao', type: 'Quốc tế', emoji: '🇲🇴' },
  { name: 'Đài Bắc', code: 'TPE', airport: 'Sân bay Đào Viên', region: 'Đài Loan', type: 'Quốc tế', emoji: '🇹🇼' },
  { name: 'Cao Hùng', code: 'KHH', airport: 'Sân bay Cao Hùng', region: 'Đài Loan', type: 'Quốc tế', emoji: '🇹🇼' },
  { name: 'Đài Trung', code: 'RMQ', airport: 'Sân bay Đài Trung', region: 'Đài Loan', type: 'Quốc tế', emoji: '🇹🇼' },
  { name: 'Seoul', code: 'ICN', airport: 'Sân bay Incheon', region: 'Hàn Quốc', type: 'Quốc tế', emoji: '🇰🇷' },
  { name: 'Busan', code: 'PUS', airport: 'Sân bay Gimhae', region: 'Hàn Quốc', type: 'Quốc tế', emoji: '🇰🇷' },
  { name: 'Jeju', code: 'CJU', airport: 'Sân bay Jeju', region: 'Hàn Quốc', type: 'Quốc tế', emoji: '🇰🇷' },
  { name: 'Tokyo (Narita)', code: 'NRT', airport: 'Sân bay Narita', region: 'Nhật Bản', type: 'Quốc tế', emoji: '🇯🇵' },
  { name: 'Tokyo (Haneda)', code: 'HND', airport: 'Sân bay Haneda', region: 'Nhật Bản', type: 'Quốc tế', emoji: '🇯🇵' },
  { name: 'Osaka', code: 'KIX', airport: 'Sân bay Kansai', region: 'Nhật Bản', type: 'Quốc tế', emoji: '🇯🇵' },
  { name: 'Nagoya', code: 'NGO', airport: 'Sân bay Chubu Centrair', region: 'Nhật Bản', type: 'Quốc tế', emoji: '🇯🇵' },
  { name: 'Fukuoka', code: 'FUK', airport: 'Sân bay Fukuoka', region: 'Nhật Bản', type: 'Quốc tế', emoji: '🇯🇵' },
  { name: 'Hiroshima', code: 'HIJ', airport: 'Sân bay Hiroshima', region: 'Nhật Bản', type: 'Quốc tế', emoji: '🇯🇵' },
  { name: 'Sapporo', code: 'CTS', airport: 'Sân bay New Chitose', region: 'Nhật Bản', type: 'Quốc tế', emoji: '🇯🇵' },
  { name: 'Bắc Kinh', code: 'PEK', airport: 'Sân bay Thủ đô Bắc Kinh', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Thượng Hải', code: 'PVG', airport: 'Sân bay Phố Đông', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Quảng Châu', code: 'CAN', airport: 'Sân bay Bạch Vân', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Thâm Quyến', code: 'SZX', airport: 'Sân bay Bảo An', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Thành Đô', code: 'TFU', airport: 'Sân bay Thiên Phủ', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Trùng Khánh', code: 'CKG', airport: 'Sân bay Giang Bắc', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Hàng Châu', code: 'HGH', airport: 'Sân bay Tiêu Sơn', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Hạ Môn', code: 'XMN', airport: 'Sân bay Cao Khi', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Côn Minh', code: 'KMG', airport: 'Sân bay Trường Thủy', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Nam Ninh', code: 'NNG', airport: 'Sân bay Ngô Vu', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Tây An', code: 'XIY', airport: 'Sân bay Hàm Dương', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'Trường Sa', code: 'CSX', airport: 'Sân bay Hoàng Hoa', region: 'Trung Quốc', type: 'Quốc tế', emoji: '🇨🇳' },
  { name: 'New Delhi', code: 'DEL', airport: 'Sân bay Indira Gandhi', region: 'Ấn Độ', type: 'Quốc tế', emoji: '🇮🇳' },
  { name: 'Mumbai', code: 'BOM', airport: 'Sân bay Chhatrapati Shivaji', region: 'Ấn Độ', type: 'Quốc tế', emoji: '🇮🇳' },
  { name: 'Bengaluru', code: 'BLR', airport: 'Sân bay Kempegowda', region: 'Ấn Độ', type: 'Quốc tế', emoji: '🇮🇳' },
  { name: 'Hyderabad', code: 'HYD', airport: 'Sân bay Rajiv Gandhi', region: 'Ấn Độ', type: 'Quốc tế', emoji: '🇮🇳' },
  { name: 'Sydney', code: 'SYD', airport: 'Sân bay Sydney', region: 'Úc', type: 'Quốc tế', emoji: '🇦🇺' },
  { name: 'Melbourne', code: 'MEL', airport: 'Sân bay Melbourne', region: 'Úc', type: 'Quốc tế', emoji: '🇦🇺' },
  { name: 'Brisbane', code: 'BNE', airport: 'Sân bay Brisbane', region: 'Úc', type: 'Quốc tế', emoji: '🇦🇺' },
  { name: 'Perth', code: 'PER', airport: 'Sân bay Perth', region: 'Úc', type: 'Quốc tế', emoji: '🇦🇺' },
  { name: 'Adelaide', code: 'ADL', airport: 'Sân bay Adelaide', region: 'Úc', type: 'Quốc tế', emoji: '🇦🇺' },
  { name: 'Almaty', code: 'ALA', airport: 'Sân bay Almaty', region: 'Kazakhstan', type: 'Quốc tế', emoji: '🇰🇿' },
  { name: 'Astana', code: 'NQZ', airport: 'Sân bay Nursultan Nazarbayev', region: 'Kazakhstan', type: 'Quốc tế', emoji: '🇰🇿' },
  { name: 'Moscow', code: 'SVO', airport: 'Sân bay Sheremetyevo', region: 'Nga', type: 'Quốc tế', emoji: '🇷🇺' },
  { name: 'London', code: 'LHR', airport: 'Sân bay Heathrow', region: 'Vương quốc Anh', type: 'Quốc tế', emoji: '🇬🇧' },
  { name: 'Paris', code: 'CDG', airport: 'Sân bay Charles de Gaulle', region: 'Pháp', type: 'Quốc tế', emoji: '🇫🇷' },
  { name: 'Frankfurt', code: 'FRA', airport: 'Sân bay Frankfurt', region: 'Đức', type: 'Quốc tế', emoji: '🇩🇪' },
  { name: 'Amsterdam', code: 'AMS', airport: 'Sân bay Schiphol', region: 'Hà Lan', type: 'Quốc tế', emoji: '🇳🇱' },
  { name: 'San Francisco', code: 'SFO', airport: 'Sân bay San Francisco', region: 'Hoa Kỳ', type: 'Quốc tế', emoji: '🇺🇸' },
  { name: 'Los Angeles', code: 'LAX', airport: 'Sân bay Los Angeles', region: 'Hoa Kỳ', type: 'Quốc tế', emoji: '🇺🇸' },
  { name: 'New York', code: 'JFK', airport: 'Sân bay John F. Kennedy', region: 'Hoa Kỳ', type: 'Quốc tế', emoji: '🇺🇸' },
  { name: 'Dubai', code: 'DXB', airport: 'Sân bay quốc tế Dubai', region: 'UAE', type: 'Quốc tế', emoji: '🇦🇪' },
  { name: 'Doha', code: 'DOH', airport: 'Sân bay Hamad', region: 'Qatar', type: 'Quốc tế', emoji: '🇶🇦' },
] as const;

export type City = (typeof CITIES)[number];
export type CabinClass = 'Phổ thông' | 'Thương gia';

export type Flight = {
  id: string;
  airline: string;
  airlineCode: string;
  from: string;
  fromCode: string;
  to: string;
  toCode: string;
  departure: string;
  arrival: string;
  duration: string;
  stops: string;
  priceVnd: number;
  seatsLeft: number;
  baggage: string;
  fare: string;
  color: string;
  highlighted?: string;
};

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours ? `${hours} giờ ${remainder} phút` : `${remainder} phút`;
}

function addMinutesToTime(time: string, minutes: number) {
  const [hour, minute] = time.split(':').map(Number);
  const totalMinutes = (hour * 60 + minute + minutes) % (24 * 60);
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`;
}

function makeSampleFlights(fromCity: City, toCity: City): Flight[] {
  const seed = [...`${fromCity.code}${toCity.code}`].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const domestic = fromCity.type === 'Nội địa' && toCity.type === 'Nội địa';
  const durationMinutes = domestic ? 65 + seed % 105 : 115 + seed % 605;
  const baseFare = domestic ? 790_000 + (seed % 14) * 90_000 : 2_800_000 + (seed % 25) * 390_000;
  const options = [
    { airline: 'Vietnam Airlines', airlineCode: 'VN', departure: '07:20', price: baseFare + 240_000, color: '#1673B8' },
    { airline: 'Vietjet Air', airlineCode: 'VJ', departure: '15:40', price: baseFare, color: '#E34343' },
  ];

  return options.map((option, index) => ({
    ...flight(
      `sample-${fromCity.code}-${toCity.code}-${option.airlineCode}-${101 + index}`,
      option.airline,
      option.airlineCode,
      fromCity.code,
      toCity.code,
      option.departure,
      addMinutesToTime(option.departure, durationMinutes),
      formatDuration(durationMinutes),
      option.price,
      option.color,
    ),
    stops: 'Chuyến bay mô phỏng',
  }));
}

export function flightForId(id: string): Flight | undefined {
  const savedFlight = FLIGHTS.find((item) => item.id === id);
  if (savedFlight) return savedFlight;
  const match = /^sample-([A-Z]{3})-([A-Z]{3})-(VN|VJ)-(10[12])$/i.exec(id);
  if (!match) return undefined;
  const from = cityFor(match[1]);
  const to = cityFor(match[2]);
  return from && to && from.code !== to.code
    ? makeSampleFlights(from, to).find((item) => item.id.toLowerCase() === id.toLowerCase())
    : undefined;
}

export type TicketBooking = {
  id: string;
  bookingCode: string;
  flight: Flight;
  returnFlight?: Flight;
  travelDate: string;
  returnDate?: string;
  passengerCount: number;
  cabin: CabinClass;
  passengerNames: string[];
  passengerEmail: string;
  passengerPhone: string;
  baseTotalVnd?: number;
  discountVnd?: number;
  voucherCode?: string;
  totalVnd: number;
  paymentMethod?: 'card' | 'transfer';
  status?: 'pending_approval' | 'approved' | 'demo_only' | 'cancelled';
  createdAt: string;
};

const flight = (id: string, airline: string, airlineCode: string, fromCode: string, toCode: string, departure: string, arrival: string, duration: string, priceVnd: number, color: string, highlighted?: string): Flight => {
  const fromCity = CITIES.find((city) => city.code === fromCode)!;
  const toCity = CITIES.find((city) => city.code === toCode)!;
  return {
    id, airline, airlineCode, from: fromCity.name, fromCode, to: toCity.name, toCode,
    departure, arrival, duration, stops: 'Bay thẳng', priceVnd, seatsLeft: 8 + (id.charCodeAt(id.length - 1) % 16),
    baggage: airlineCode === 'VN' ? '23 kg' : '7 kg', fare: 'Phổ thông', color, highlighted,
  };
};

export const FLIGHTS: Flight[] = [
  flight('vn201', 'Vietnam Airlines', 'VN', 'HAN', 'SGN', '06:00', '08:10', '2 giờ 10 phút', 1_689_000, '#1673B8', 'Giá tốt'),
  flight('vj135', 'Vietjet Air', 'VJ', 'HAN', 'SGN', '07:35', '09:45', '2 giờ 10 phút', 1_249_000, '#E34343'),
  flight('qv301', 'Vietravel Airlines', 'VU', 'HAN', 'SGN', '10:20', '12:30', '2 giờ 10 phút', 1_399_000, '#E9A927'),
  flight('vn213', 'Vietnam Airlines', 'VN', 'HAN', 'SGN', '13:40', '15:50', '2 giờ 10 phút', 1_729_000, '#1673B8'),
  flight('vj157', 'Vietjet Air', 'VJ', 'HAN', 'SGN', '17:15', '19:25', '2 giờ 10 phút', 1_459_000, '#E34343', 'Còn 4 vé'),
  flight('vj136', 'Vietjet Air', 'VJ', 'SGN', 'HAN', '06:20', '08:30', '2 giờ 10 phút', 1_219_000, '#E34343', 'Giá tốt'),
  flight('vn202', 'Vietnam Airlines', 'VN', 'SGN', 'HAN', '09:15', '11:25', '2 giờ 10 phút', 1_659_000, '#1673B8'),
  flight('qv302', 'Vietravel Airlines', 'VU', 'SGN', 'HAN', '15:30', '17:40', '2 giờ 10 phút', 1_389_000, '#E9A927'),
  flight('vn161', 'Vietnam Airlines', 'VN', 'HAN', 'DAD', '07:10', '08:30', '1 giờ 20 phút', 1_159_000, '#1673B8', 'Giá tốt'),
  flight('vj503', 'Vietjet Air', 'VJ', 'HAN', 'DAD', '14:25', '15:45', '1 giờ 20 phút', 929_000, '#E34343'),
  flight('vj504', 'Vietjet Air', 'VJ', 'DAD', 'HAN', '10:10', '11:30', '1 giờ 20 phút', 899_000, '#E34343'),
  flight('vn162', 'Vietnam Airlines', 'VN', 'DAD', 'HAN', '18:40', '20:00', '1 giờ 20 phút', 1_109_000, '#1673B8'),
  flight('vj622', 'Vietjet Air', 'VJ', 'SGN', 'DAD', '08:05', '09:25', '1 giờ 20 phút', 849_000, '#E34343', 'Giá tốt'),
  flight('vn131', 'Vietnam Airlines', 'VN', 'SGN', 'DAD', '16:15', '17:35', '1 giờ 20 phút', 1_229_000, '#1673B8'),
  flight('vj623', 'Vietjet Air', 'VJ', 'DAD', 'SGN', '12:50', '14:10', '1 giờ 20 phút', 899_000, '#E34343'),
  flight('vn178', 'Vietnam Airlines', 'VN', 'SGN', 'PQC', '09:30', '10:30', '1 giờ', 1_019_000, '#1673B8', 'Giá tốt'),
  flight('vj487', 'Vietjet Air', 'VJ', 'PQC', 'SGN', '17:00', '18:00', '1 giờ', 979_000, '#E34343'),
  flight('vn191', 'Vietnam Airlines', 'VN', 'HAN', 'CXR', '08:20', '10:15', '1 giờ 55 phút', 1_529_000, '#1673B8'),
  flight('vj192', 'Vietjet Air', 'VJ', 'CXR', 'HAN', '13:35', '15:30', '1 giờ 55 phút', 1_319_000, '#E34343', 'Giá tốt'),
];

export function normalizeCity(value: string) {
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function cityFor(value: string): City | undefined {
  const normalized = normalizeCity(value);
  const aliases: Record<string, string[]> = {
    SGN: ['Sài Gòn', 'Saigon', 'Ho Chi Minh City', 'HCMC', 'TPHCM'],
    CXR: ['Cam Ranh'],
    UIH: ['Phù Cát'],
    VDO: ['Quảng Ninh'],
    HKG: ['Hong Kong'],
  };
  return CITIES.find((city) => normalizeCity(city.name) === normalized || city.code.toLowerCase() === normalized || normalizeCity(city.airport) === normalized || aliases[city.code]?.some((alias) => normalizeCity(alias) === normalized));
}

export function flightsFor(from: string, to: string, sort: 'recommended' | 'cheapest' | 'earliest' = 'recommended') {
  const origin = cityFor(from);
  const destination = cityFor(to);
  if (!origin || !destination || origin.code === destination.code) return [];
  const results = FLIGHTS.filter((item) => item.fromCode === origin.code && item.toCode === destination.code);
  if (!results.length) return makeSampleFlights(origin, destination);
  if (sort === 'cheapest') return [...results].sort((a, b) => a.priceVnd - b.priceVnd);
  if (sort === 'earliest') return [...results].sort((a, b) => a.departure.localeCompare(b.departure));
  return results;
}

export function formatVnd(value: number) {
  return `${new Intl.NumberFormat('vi-VN').format(value)} ₫`;
}

export function formatTravelDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: 'short' }).format(date);
}

let bookings: TicketBooking[] = [];
let bookingListeners = new Set<() => void>();

function notifyBookingsChanged() {
  bookingListeners.forEach((listener) => listener());
}

export function useBookings() {
  return useSyncExternalStore(
    (listener) => {
      bookingListeners.add(listener);
      return () => bookingListeners.delete(listener);
    },
    () => bookings,
    () => bookings,
  );
}

export async function restoreBookings() {
  try {
    const { readSavedBookings } = await import('./travel-storage');
    const saved = await readSavedBookings();
    if (saved) bookings = JSON.parse(saved) as TicketBooking[];
  } catch {
    bookings = [];
  }
  notifyBookingsChanged();
}

export async function createBooking(input: Omit<TicketBooking, 'id' | 'bookingCode' | 'createdAt'>) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const booking: TicketBooking = {
    ...input,
    id,
    bookingCode: `MT${Date.now().toString().slice(-8)}`,
    createdAt: new Date().toISOString(),
  };
  const nextBookings = [booking, ...bookings].slice(0, 20);
  const { writeSavedBookings } = await import('./travel-storage');
  await writeSavedBookings(JSON.stringify(nextBookings));
  bookings = nextBookings;
  notifyBookingsChanged();
  return booking;
}
