/**
 * Nội dung tám phòng của bảo tàng ẩm thực Việt Nam.
 *
 * Nguồn: `research/museum-history.md` trên nhánh `research/museum-history`
 * (wayfinder #68). Mọi câu ở đây đều bám vào bảng claim → source → certainty
 * trong báo cáo đó; không thêm chi tiết lịch sử nào ngoài phạm vi bằng chứng.
 *
 * Quy ước bắt buộc:
 *  - `certainty` là nhãn hiển thị cho người đọc, không phải chú thích nội bộ.
 *  - `sources` chỉ chứa URL đã được tải thật trong báo cáo (mục "Successfully
 *    retrieved sources"), không thêm nguồn mới.
 *  - `unknown` là câu "điều chúng ta chưa biết" — bắt buộc với mọi phòng.
 *  - VI là bản gốc; EN là bản dịch giữ nguyên mức độ không chắc chắn
 *    ("được cho là", "truyền thuyết", "chưa xác minh").
 */

export type Certainty =
  | 'verified'
  | 'qualified'
  | 'legend'
  | 'disputed'
  | 'unverified';

export type Exhibit = {
  /** Mã hiện vật, chỉ dùng nội bộ để đối chiếu báo cáo */
  id: string;
  title: { vi: string; en: string };
  /** Mô tả hiện vật: hình thức, niên đại, nơi lưu giữ */
  tombstone: { vi: string; en: string };
  /** Ảnh đã clear quyền, nếu có; null = phòng chỉ dùng chữ */
  image?: {
    src: string;
    credit: { vi: string; en: string };
    alt: { vi: string; en: string };
  };
  certainty: Certainty;
  sources: string[];
};

export type Chapter = {
  slug: string;
  index: number;
  title: { vi: string; en: string };
  subtitle: { vi: string; en: string };
  lead: { vi: string; en: string };
  /** Hiện vật mở đầu phòng — luôn có, kể cả khi không có ảnh */
  exhibit: Exhibit;
  /** 2–4 đoạn dẫn có nguồn */
  body: BodyParagraph[];
  /** Câu bắt buộc: điều bằng chứng hiện có KHÔNG cho biết */
  unknown: { vi: string; en: string };
  cta?: { label: { vi: string; en: string }; href: string };
};

const CMA = 'https://www.clevelandart.org/art/';
const CMA_API = 'https://openaccess-api.clevelandart.org/api/artworks/';

export const chapters: Chapter[] = [
  {
    slug: 'origin',
    index: 1,
    title: { vi: 'Nguồn cội', en: 'Origin' },
    subtitle: { vi: 'Vật kể chuyện gì', en: 'What objects can tell us' },
    lead: {
      vi: 'Phòng này không kể một bữa ăn cổ. Nó cho thấy các nhà khảo cổ học đọc được gì — và không đọc được gì — từ một chiếc trống đồng.',
      en: 'This room does not narrate an ancient meal. It shows what archaeologists can and cannot read from a bronze drum.',
    },
    exhibit: {
      id: 'ngoc-lu-ii-drum',
      title: { vi: 'Trống đồng Ngọc Lũ II', en: 'Ngọc Lũ II bronze drum' },
      tombstone: {
        vi: 'Trống đồng Đông Sơn, cao 39 cm, đường kính mặt 49,5 cm, tìm thấy ở Bình Lục, Hà Nam. Biển hiện vật tại Bảo tàng Lịch sử Quốc gia Việt Nam ghi đúng các số đo này.',
        en: 'Đông Sơn bronze drum, height 39 cm, face diameter 49.5 cm, found at Bình Lục, Hà Nam. The exhibit label at the Vietnam National Museum of History records exactly these measurements.',
      },
      image: {
        src: '/museum/ngoc-lu-ii-drum-gary-todd.jpg',
        credit: {
          vi: 'Ảnh: Gary Todd, CC0, Bảo tàng Lịch sử Quốc gia Việt Nam, 2012.',
          en: 'Photo: Gary Todd, CC0, Vietnam National Museum of History, 2012.',
        },
        alt: {
          vi: 'Trống đồng Ngọc Lũ II trong tủ kính, có biển ghi tên và số đo hiện vật',
          en: 'The Ngọc Lũ II bronze drum in a museum case, with its name and measurements on the label',
        },
      },
      certainty: 'verified',
      sources: [
        'https://commons.wikimedia.org/wiki/File:Dong_Son_Bronze_Drum_09.jpg',
        'https://baotanglichsu.vn/en/Articles/1004/69564/national-treasure-hoang-ha-bronze-drum.html',
      ],
    },
    body: [
      {
        vi: 'Hình giã gạo và nhà sàn trên trống Đông Sơn là hình khắc, không phải thực đơn. Không có nghiên cứu mẫu cặn nấu ăn hay hạt thực vật nào trong phạm vi bằng chứng của bảo tàng chứng minh người Đông Sơn ăn gì.',
        en: 'The milling scenes and stilt houses on Đông Sơn drums are carved motifs, not a menu. No cooking-residue or archaeobotanical study in this museum’s evidence base establishes what Đông Sơn people ate.',
      },
      {
        vi: 'Trống Hoàng Hạ — một hiện vật khác, cao 61,5 cm, mặt 78,5 cm — được bảo tàng mô tả có sao 16 cánh và 14 chim. Có giả thuyết cho rằng trống dùng như lịch mặt trời; chính bài của bảo tàng ghi giả thuyết này “đã gây nhiều tranh luận” và “chúng ta không biết chính xác”, nên ở đây nó được xếp vào mục tranh luận.',
        en: 'The Hoàng Hạ drum — a different object, 61.5 cm tall with a 78.5 cm face — is described by the museum as carrying a sixteen-point star and fourteen birds. One hypothesis treats such drums as solar calendars; the museum’s own article records that it “caused many discussions” and that “we don’t exactly know”, so it is filed here as a dispute.',
        claim: 'disputed',
      },
    ],
    unknown: {
      vi: 'Chưa xác minh: người Đông Sơn ăn gì hằng ngày.',
      en: 'Unverified: what Đông Sơn people ate day to day.',
    },
  },
  {
    slug: 'founding',
    index: 2,
    title: { vi: 'Thuở lập quốc', en: 'Founding' },
    subtitle: { vi: 'Câu chuyện người ta kể', en: 'Stories people tell' },
    lead: {
      vi: 'Một truyền thuyết và một nghi lễ đương đại được đặt cạnh nhau nhưng không mượn uy tín của nhau.',
      en: 'A legend and a living ritual sit side by side without borrowing each other’s authority.',
    },
    exhibit: {
      id: 'hung-kings-offering',
      title: {
        vi: 'Lễ vật bánh chưng, bánh dày',
        en: 'Bánh chưng and bánh dày offerings',
      },
      tombstone: {
        vi: 'UNESCO ghi danh tín ngưỡng thờ Hùng Vương năm 2012 (quyết định 7.COM 11.36). Mô tả chính thức nêu cộng đồng dâng lễ vật làm từ gạo, trong đó có bánh vuông và bánh nếp.',
        en: 'UNESCO inscribed the Hùng Kings worship practice in 2012 (decision 7.COM 11.36). The official description records communities making offerings of rice-based delicacies including square cakes and glutinous cakes.',
      },
      certainty: 'verified',
      sources: [
        'https://ich.unesco.org/en/RL/worship-of-hung-kings-in-phu-tho-00735',
        'https://baotanglichsu.vn/en/Articles/3181/19185/hung-kings-death-anniversary-traces-the-nations-origin.html',
      ],
    },
    body: [
      {
        vi: 'Truyền thuyết Lạc Long Quân và Âu Cơ kể họ là cha mẹ người Việt. Đây là truyền thuyết, được chính nguồn Việt Nam gọi bằng từ “truyền thuyết”, không phải phả hệ có niên đại.',
        en: 'The legend of Lạc Long Quân and Âu Cơ names them as the ancestors of the Vietnamese. It is a legend — the Vietnamese source itself calls it one — not a dated genealogy.',
        claim: 'legend',
      },
      {
        vi: 'Dâng bánh chưng, bánh dày trong lễ giỗ Tổ là thực hành được ghi nhận trong thế kỷ 21, không phải bằng chứng về thời Hùng Vương. UNESCO mô tả năm 2012; báo VOV dẫn một người tham dự năm 2016.',
        en: 'Offering bánh chưng and bánh dày at the Hùng Kings commemoration is a practice recorded in the twenty-first century, not evidence about the Hùng Kings era. UNESCO describes 2012; a VOV report quotes a 2016 participant.',
        claim: 'supported',
      },
    ],
    unknown: {
      vi: 'Chưa xác minh: bánh chưng có từ bao giờ, và công thức thời Hùng Vương ra sao.',
      en: 'Unverified: when bánh chưng originated, and what a Hùng Kings-era recipe looked like.',
    },
  },
  {
    slug: 'dynasties',
    index: 3,
    title: { vi: 'Các triều đại', en: 'Dynasties' },
    subtitle: { vi: 'Đồ gốm qua thời gian', en: 'Vessels through time' },
    lead: {
      vi: 'Một dãy gốm có niên đại do bảo tàng xác định — và một mốc lịch sử cần hai đồng hồ.',
      en: 'A sequence of ceramics dated by the museum — and one historical marker that needs two clocks.',
    },
    exhibit: {
      id: 'covered-jar-1998.285',
      title: { vi: 'Hũ có nắp, 1500–1600', en: 'Covered jar, 1500s–1600s' },
      tombstone: {
        vi: 'Gốm sứ hoa lam, đường kính 21,8 cm. Bảo tàng Nghệ thuật Cleveland, di tặng Gordon K. Mott, số 1998.285. Giấy phép CC0.',
        en: 'Stoneware with blue-and-white decoration, diameter 21.8 cm. The Cleveland Museum of Art, Bequest of Gordon K. Mott, 1998.285. CC0 licence.',
      },
      image: {
        src: '/museum/covered-jar-1998.285.jpg',
        credit: {
          vi: 'Ảnh: Bảo tàng Nghệ thuật Cleveland, CC0.',
          en: 'Image: The Cleveland Museum of Art, CC0.',
        },
        alt: {
          vi: 'Hũ gốm hoa lam có nắp, trang trí phượng giữa mây',
          en: 'A blue-and-white covered ceramic jar decorated with a phoenix among clouds',
        },
      },
      certainty: 'verified',
      sources: [
        'https://openaccess-api.clevelandart.org/api/artworks/1998.285',
        'https://vietnam.travel/places-to-go/central-vietnam/hue',
        'https://en.wikipedia.org/api/rest_v1/page/summary/Nguy%E1%BB%85n_dynasty',
      ],
    },
    body: [
      {
        vi: 'Bảo tàng định niên đại bộ gốm Việt Nam theo thế kỷ: chén chân cao thời Trần thế kỷ 14, bình hình rồng thế kỷ 15, và hũ này 1500–1600. Đây là cách phân loại của bảo tàng, không phải năm chính xác.',
        en: 'The museum dates its Vietnamese ceramics by century: a fourteenth-century stem cup, a fifteenth-century dragon-shaped ewer, and this jar as 1500s–1600s. These are the museum’s attributions, not exact years.',
      },
      {
        vi: 'Huế là kinh đô từ 1802 đến 1945 dưới triều Nguyễn. Nhưng quyền cai trị độc lập chấm dứt khi Pháp lập chế độ bảo hộ năm 1883. Bảo tàng hiển thị cả hai mốc, không gộp thành một.',
        en: 'Huế was the imperial capital from 1802 to 1945 under the Nguyễn dynasty. But independent rule ended with the French protectorate in 1883. The museum shows both markers rather than flattening them into one.',
      },
    ],
    unknown: {
      vi: 'Chưa xác minh: hũ này từng thuộc về ai và đựng gì; hồ sơ chỉ ghi chuỗi nhà buôn — người sưu tầm — bảo tàng.',
      en: 'Unverified: who owned this jar and what it held; the record gives only a dealer-to-collector-to-museum chain.',
    },
  },
  {
    slug: 'regions',
    index: 4,
    title: { vi: 'Vùng miền', en: 'Regions' },
    subtitle: {
      vi: 'Nhiều nơi, nhiều cộng đồng',
      en: 'Many places, many communities',
    },
    lead: {
      vi: 'Bản đồ những món được gắn với một vùng — gắn kết, không phải biên giới ẩm thực.',
      en: 'A map of dishes attributed to a region — associations, not culinary borders.',
    },
    exhibit: {
      id: 'elephant-1982.10',
      title: {
        vi: 'Tượng voi, 900–950, Trà Kiệu',
        en: 'Elephant, 900–950, Trà Kiệu',
      },
      tombstone: {
        vi: 'Đá sa thạch, văn hóa Champa. Bảo tàng Nghệ thuật Cleveland, mua từ quỹ J. H. Wade, số 1982.10. Giấy phép CC0.',
        en: 'Sandstone, Champa. The Cleveland Museum of Art, Purchase from the J. H. Wade Fund, 1982.10. CC0 licence.',
      },
      image: {
        src: '/museum/elephant-1982.10.jpg',
        credit: {
          vi: 'Ảnh: Bảo tàng Nghệ thuật Cleveland, CC0.',
          en: 'Image: The Cleveland Museum of Art, CC0.',
        },
        alt: {
          vi: 'Tượng voi bằng đá sa thạch',
          en: 'A sandstone sculpture of an elephant',
        },
      },
      certainty: 'verified',
      sources: [
        `${CMA}1982.10`,
        `${CMA_API}150549`,
        'https://vietnam.travel/things-to-do/21-must-try-vietnamese-dishes',
      ],
    },
    body: [
      {
        vi: 'Tượng voi Trà Kiệu thuộc văn hóa Champa ở miền Trung, khác với các triều đại Việt. Nó là bối cảnh văn hóa khu vực, không phải bằng chứng về ẩm thực.',
        en: 'The Trà Kiệu elephant belongs to Champa culture in central Vietnam, distinct from the Vietnamese dynasties. It is regional cultural context, not dietary evidence.',
      },
      {
        vi: 'Cơ quan du lịch Việt Nam hiện gắn mì Quảng với Quảng Nam, bánh bèo và bún bò với Huế, bánh xèo với đồng bằng sông Cửu Long. Đây là cách phân loại hiện hành của một cơ quan, không phải quy tắc cố định.',
        en: 'Vietnam’s tourism authority currently associates mì Quảng with Quảng Nam, bánh bèo and bún bò with Huế, and bánh xèo with the Mekong Delta. These are one agency’s present-day associations, not fixed rules.',
      },
    ],
    unknown: {
      vi: 'Thiếu bằng chứng: chưa có tư liệu gốc từ một cộng đồng dân tộc thiểu số cụ thể nào trong phạm vi bảo tàng.',
      en: 'Evidence gap: no first-party material from any specific ethnic-minority community is in this museum’s evidence base.',
    },
  },
  {
    slug: 'streets',
    index: 5,
    title: { vi: 'Phố phường', en: 'Streets' },
    subtitle: { vi: 'Căn bếp đang sống', en: 'A living kitchen' },
    lead: {
      vi: 'Phở Hà Nội hôm nay được bán buổi sáng, ngay trên vỉa hè, chan nước dùng tại chỗ. Đó là mô tả hiện tại, không phải cảnh dựng lịch sử.',
      en: 'Hanoi phở today is sold in the morning, on the pavement, with the broth assembled to order. That is a present-day description, not a historical set piece.',
    },
    exhibit: {
      id: 'pho-street-present',
      title: { vi: 'Một hàng phở buổi sáng', en: 'A morning phở stall' },
      tombstone: {
        vi: 'Mô tả hiện hành của cơ quan du lịch Việt Nam: quán dựng dọc vỉa hè, người nấu chan nước dùng cho từng bát.',
        en: 'Current description by Vietnam’s tourism authority: stalls set up along the pavements, with the cook assembling each bowl to order.',
      },
      certainty: 'qualified',
      sources: [
        'https://vietnam.travel/things-to-do/history-pho',
        'https://commons.wikimedia.org/wiki/File:Activities_of_Tonkin.png',
      ],
    },
    body: [
      {
        vi: 'Chưa có bằng chứng xác định một bức ảnh phở thời kỳ đầu. Nếu dựng lại cảnh phố 1908–1930, bảo tàng phải ghi rõ đó là tái dựng, và chỉ dựa trên bản khắc đã xác định của Henri Oger (1908, hết thời hạn bảo hộ).',
        en: 'No period photograph of early phở has been identified. If a 1908–1930 street scene is reconstructed, the museum must label it a reconstruction and ground it in an identified Henri Oger plate (1908, public domain).',
        claim: 'disputed',
      },
      {
        vi: 'Việc xương bò được gom và ninh ở Ô Quan Chưởng là một trong nhiều dị bản, không phải sự kiện đã xác minh. Phòng sau trình bày các dị bản đó cạnh nhau.',
        en: 'The account of beef bones being collected and boiled at Ô Quan Chưởng is one variant among several, not a verified event. The next room sets those variants side by side.',
      },
    ],
    unknown: {
      vi: 'Chưa xác minh: bát phở đầu tiên được bán ở đâu và năm nào.',
      en: 'Unverified: where and when the first bowl of phở was sold.',
    },
  },
  {
    slug: 'taste-evolution',
    index: 6,
    title: { vi: 'Khẩu vị biến đổi', en: 'Taste Evolution' },
    subtitle: {
      vi: 'Cách ta tranh luận về nguồn gốc',
      en: 'How we argue about origin',
    },
    lead: {
      vi: 'Phòng giàu bằng chứng nhất: nguồn gốc phở được trình bày như một cuộc tranh luận, với bốn giả thuyết và người phản biện từng giả thuyết.',
      en: 'The best-evidenced room: the origin of phở is presented as an argument, with four competing theories and the critics of each.',
    },
    exhibit: {
      id: 'khai-tri-1930',
      title: {
        vi: 'Mốc 1930: từ điển Khai Trí',
        en: 'The 1930 anchor: the Khai Trí dictionary',
      },
      tombstone: {
        vi: 'Từ điển Việt Nam của Hội Khai trí Tiến Đức (1930) có mục "phở", định nghĩa là bánh làm từ bột gạo thái nhỏ, nấu với thịt bò. Đây là mốc có thể kiểm tra, không phải năm ra đời của món.',
        en: 'The 1930 Việt Nam dictionary of the Khai trí Tiến Đức association contains an entry for “phở”, defined as rice batter cut small and cooked with beef. It is a checkable anchor, not the dish’s birth year.',
      },
      certainty: 'qualified',
      sources: [
        'https://tuoitre.vn/pho-viet-ky-1-khoi-nguon-cua-pho-20171208100925196.htm',
        'https://vietnam.travel/things-to-do/21-must-try-vietnamese-dishes',
        'https://baotanglichsu.vn/en/Articles/1005/28490/coupons-for-food-purchases-in-the-subsidy-period.html',
      ],
    },
    body: [
      {
        vi: 'Bốn giả thuyết được nêu và phản biện trong một bài của Tuổi Trẻ (2017): nguồn gốc Quảng Đông, món pot-au-feu Pháp, món xáo trâu chuyển thành xáo bò, và cách giải thích chữ Nôm từ tiếng rao "phớ ơi".',
        en: 'Four theories are stated and critiqued in a 2017 Tuổi Trẻ feature: a Cantonese origin, the French pot-au-feu, buffalo soup becoming beef soup, and a Nôm reading of the vendor cry “phớ ơi”.',
      },
      {
        vi: 'Bánh mì là một trường hợp chuyển hóa được ghi nhận: ổ bánh mì Pháp được người Việt làm lại. Đó là một câu chuyện, không phải bằng chứng rằng ẩm thực Việt vay mượn từ bên ngoài.',
        en: 'Bánh mì is one documented adaptation: the French baguette reworked locally. It is one story, not proof that Vietnamese food is externally derived.',
      },
      {
        vi: 'Bảo tàng trưng bày phiếu mua lương thực thời bao cấp như một hiện vật hẹp: trang của bảo tàng chỉ ghi có phiếu, không có ngày, mệnh giá hay số liệu phân phối.',
        en: 'The museum shows Subsidy Period food-purchase coupons as a narrow object: the museum page records only that coupon booklets exist, with no dates, values or distribution figures.',
      },
    ],
    unknown: {
      vi: 'Chưa xác minh: phở gà ra đời năm 1939 — chỉ một nguồn khẳng định, không có dẫn chứng, nên không trưng bày.',
      en: 'Unverified: chicken phở appearing in 1939 — asserted by one source without citation, so it is not shown.',
    },
  },
  {
    slug: 'present',
    index: 7,
    title: { vi: 'Hiện tại', en: 'Present' },
    subtitle: {
      vi: 'Một nền ẩm thực đang tiếp diễn',
      en: 'An ongoing cuisine',
    },
    lead: {
      vi: 'Đây là những món cơ quan du lịch hiện chọn giới thiệu, không phải danh sách chuẩn mực của mọi gia đình Việt.',
      en: 'These are dishes the tourism authority currently chooses to feature, not a canon for every Vietnamese household.',
    },
    exhibit: {
      id: 'twenty-one-dishes',
      title: { vi: '21 món được giới thiệu', en: 'Twenty-one featured dishes' },
      tombstone: {
        vi: 'Trang ẩm thực của cơ quan du lịch Việt Nam giới thiệu 21 món kèm gắn kết vùng miền, và mở đầu bằng câu "Chúc ngon miệng!".',
        en: 'The tourism authority’s food page features twenty-one dishes with regional associations and opens with “Chúc ngon miệng!” (“enjoy your meal”).',
      },
      certainty: 'qualified',
      sources: [
        'https://vietnam.travel/things-to-do/21-must-try-vietnamese-dishes',
      ],
    },
    body: [
      {
        vi: 'Cùng một món có thể được gắn với nhiều vùng. Bảo tàng ghi cách gắn kết của nguồn, không tuyên bố một bản gốc duy nhất.',
        en: 'One dish can be associated with several regions. The museum records the source’s association and makes no claim of a single original version.',
      },
      {
        vi: 'Nước chấm xuất hiện trong mô tả về bánh bèo. Đó là một ví dụ được nêu, không phải quy tắc bắt buộc cho mọi bữa ăn.',
        en: 'Dipping sauce appears in the description of bánh bèo. That is one cited example, not a mandatory rule for every meal.',
      },
    ],
    unknown: {
      vi: 'Chưa xác minh: một nghi thức ăn uống chung cho mọi cộng đồng người Việt.',
      en: 'Unverified: a single shared table etiquette across all Vietnamese communities.',
    },
  },
  {
    slug: 'table',
    index: 8,
    title: { vi: 'Bàn ăn', en: 'Table' },
    subtitle: { vi: 'Bàn của chúng ta, hôm nay', en: 'Our table, today' },
    lead: {
      vi: 'Nhà hàng B’Restaurant là người tham gia đương đại, không phải người thừa kế một dòng dõi ẩm thực đã được chứng minh.',
      en: 'B’Restaurant is a contemporary participant, not the inheritor of a proven culinary lineage.',
    },
    exhibit: {
      id: 'restaurant-own-evidence',
      title: {
        vi: 'Tư liệu của chính B’Restaurant',
        en: 'B’Restaurant’s own material',
      },
      tombstone: {
        vi: 'Phòng này cần ảnh do B’Restaurant tự chụp, thực đơn có ngày, và sự đồng ý của nhân viên. Hiện chưa có tư liệu nào như vậy trong kho bằng chứng.',
        en: 'This room needs photography commissioned by B’Restaurant, dated menus, and staff consent. None of that material exists in the evidence base yet.',
      },
      certainty: 'unverified',
      sources: [],
    },
    body: [
      {
        vi: 'Không có tư liệu nào, trong phạm vi đã kiểm tra, chứng minh một chuỗi truyền thừa từ thời Đông Sơn đến bàn ăn hôm nay. Vì vậy phòng cuối là phần trình bày hiện đại của một nhà hàng, tách hẳn khỏi phần bảo tàng.',
        en: 'Nothing in the evidence base establishes an unbroken transmission from Đông Sơn times to today’s table. The final room is therefore a restaurant’s present-day presentation, kept separate from the museum content.',
      },
    ],
    unknown: {
      vi: 'Chưa có: ảnh, thực đơn và quyền sử dụng tư liệu của B’Restaurant.',
      en: 'Not yet available: B’Restaurant photography, menus and media rights.',
    },
    cta: {
      label: { vi: 'Xem thực đơn', en: 'View the menu' },
      href: '/guest/menu',
    },
  },
];

export const certaintyLabels: Record<Certainty, { vi: string; en: string }> = {
  verified: { vi: 'Đã xác minh', en: 'Verified' },
  qualified: { vi: 'Có nguồn, cần lưu ý', en: 'Qualified' },
  legend: { vi: 'Truyền thuyết', en: 'Legend' },
  disputed: { vi: 'Đang tranh luận', en: 'Disputed' },
  unverified: { vi: 'Chưa xác minh', en: 'Unverified' },
};

/**
 * Nhãn cho từng luận điểm trong thân phòng, khi thân phòng trộn truyền thuyết với
 * bằng chứng. Bảo tàng hiển thị nhãn này ngay cạnh đoạn văn, không chỉ ở hiện vật.
 */
export const claimLabels: Record<
  'legend' | 'disputed' | 'supported',
  { vi: string; en: string }
> = {
  legend: { vi: 'Truyền thuyết', en: 'Legend' },
  disputed: { vi: 'Đang tranh luận', en: 'Disputed' },
  supported: { vi: 'Có nguồn', en: 'Sourced' },
};

export type BodyParagraph = {
  vi: string;
  en: string;
  /** Bắt buộc với phòng trộn truyền thuyết/tranh luận vào thân bài */
  claim?: 'legend' | 'disputed' | 'supported';
};

export function getChapter(slug: string): Chapter | undefined {
  return chapters.find((chapter) => chapter.slug === slug);
}

export function chapterHref(slug: string): string {
  return `/museum/${slug}`;
}
